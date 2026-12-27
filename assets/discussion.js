(() => {
  const apiOrigin = 'https://home-api.hachile.org';
  const lang = document.documentElement.lang;
  const labels = JSON.parse(document.getElementById('ui-text').textContent);
  const form = document.getElementById('discussion-form');
  if (!form) return;
  const list = document.getElementById('discussion-threads');
  const detail = document.getElementById('discussion-detail');
  const boardStatus = document.getElementById('discussion-status');
  const formStatus = document.getElementById('discussion-form-status');
  const titleField = document.getElementById('topic-title-field');
  const replyTarget = document.getElementById('reply-target');
  const cancelReply = document.getElementById('cancel-reply');
  const submit = form.querySelector('[type="submit"]');
  const refresh = document.getElementById('discussion-refresh');
  const board = list.closest('.discussion-board');
  const composer = form.closest('.discussion-composer');

  // The Worker accepts only the production origin, including for CORS reads.
  if (location.origin !== 'https://home.hachile.org') {
    const visit = node('a', '', labels.visit);
    visit.href = 'https://home.hachile.org' + location.pathname.replace(/index\.html$/, '') + '#discussion';
    boardStatus.replaceChildren(labels.preview + ' ', visit);
    refresh.hidden = true;
    submit.disabled = true;
    submit.textContent = labels.previewButton;
    form.addEventListener('submit', event => event.preventDefault());
    return;
  }

  let selectedThread = null;
  const drafts = new Map();
  let boardRequest = null;
  let writing = false;
  let siteKey = '';
  let widgetId = null;
  let widgetLoading = false;
  let owned;
  try {
    owned = JSON.parse(localStorage.getItem('home-discussion-owned') || '{}') || {};
    form.elements.author.value = localStorage.getItem('home-discussion-name') || '';
  } catch { owned = {}; }

  async function request(path, options) {
    const response = await fetch(apiOrigin + path, options ?? { signal: AbortSignal.timeout?.(15000) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'server_error');
    return data;
  }
  function node(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }
  function time(timestamp) { return new Date(timestamp * 1000).toLocaleString(lang); }
  function errorText(error) { return labels[error.message] || labels.unavailable; }
  function saveOwned() {
    try { localStorage.setItem('home-discussion-owned', JSON.stringify(owned)); return true; }
    catch { return false; }
  }
  function newToken() { return [...crypto.getRandomValues(new Uint8Array(32))].map(byte => byte.toString(16).padStart(2, '0')).join(''); }

  function messageCard(message, type) {
    const inList = type === 'summary';
    const root = type !== 'reply';
    const card = node('article', root ? 'thread-card' : 'message-card');
    if (inList) {
      const open = node('button', 'thread-open', message.hidden ? labels.deleted : message.title);
      open.type = 'button';
      open.addEventListener('click', () => loadBoard(message.id, true));
      card.append(open);
    } else if (root) card.append(node('strong', '', message.hidden ? labels.deleted : message.title));
    if (!root) card.append(node('strong', '', message.hidden ? labels.deleted : message.author));
    const info = [message.hidden ? labels.deleted : message.author, time(message.createdAt)];
    if (inList) {
      const one = { en: 'reply', de: 'Antwort', fr: 'réponse', it: 'risposta' }[lang];
      info.push(message.replyCount + ' ' + (message.replyCount === 1 && one || labels.replies));
    }
    card.append(node('small', 'thread-meta', info.join(' / ')));
    card.append(node('p', '', message.hidden ? labels.deleted : message.body));
    if (!message.hidden && owned[message.id]) {
      const button = node('button', 'discussion-delete', labels.delete);
      button.type = 'button';
      button.addEventListener('click', () => removeMessage(message.id));
      card.append(button);
    }
    return card;
  }

  function showThread(thread) {
    const next = thread?.id ?? null;
    if (selectedThread !== next) {
      drafts.set(selectedThread, form.elements.body.value);
      form.elements.body.value = drafts.get(next) || '';
      selectedThread = next;
    }
    const replying = !!thread;
    const heading = replying ? (thread.hidden ? labels.deleted : thread.title) : labels.recent;
    list.hidden = replying;
    detail.hidden = !replying;
    document.getElementById('discussion-board-title').textContent = heading;
    titleField.hidden = replying;
    form.elements.title.disabled = replying;
    form.elements.title.required = !replying;
    form.elements.body.maxLength = replying ? 1000 : 2000;
    document.getElementById('discussion-form-title').textContent = replying ? labels.reply : labels.newTopic;
    replyTarget.textContent = replying ? heading : '';
    replyTarget.hidden = cancelReply.hidden = !replying;
  }

  function backToList() {
    if (writing) return;
    showThread(null);
    board.scrollIntoView({ block: 'start' });
    loadBoard(null);
  }

  async function loadBoard(id, navigate = false) {
    if (writing) return;
    const path = id ? '/api/threads/' + id : '/api/threads';
    const current = boardRequest = request(path);
    submit.disabled = true;
    boardStatus.textContent = labels.loading;
    try {
      const { thread, replies, threads } = await current;
      // A slow request must never change the destination of a newer draft.
      if (current !== boardRequest) return;
      if (id) {
        if (thread.id !== id) throw new Error('thread_not_found');
        const back = node('button', 'discussion-back', labels.back);
        const reply = node('button', 'discussion-back', labels.replyAction);
        back.type = reply.type = 'button';
        back.addEventListener('click', backToList);
        reply.addEventListener('click', () => {
          form.elements.body.focus({ preventScroll: true });
          composer.scrollIntoView({ block: 'start' });
        });
        detail.replaceChildren(back, reply, messageCard(thread, 'topic'), ...replies.map(item => messageCard(item, 'reply')));
        showThread(thread);
        boardStatus.textContent = '';
        if (navigate) board.scrollIntoView({ block: 'start' });
      } else {
        list.replaceChildren(...threads.map(item => messageCard(item, 'summary')));
        boardStatus.textContent = threads.length ? '' : labels.empty;
      }
    } catch {
      if (current === boardRequest) boardStatus.textContent = labels.unavailable;
    } finally {
      if (current === boardRequest) {
        boardRequest = null;
        submit.disabled = false;
      }
    }
  }

  function setWriting(value) {
    writing = value;
    submit.disabled = cancelReply.disabled = board.inert = value;
    form.elements.author.readOnly = form.elements.title.readOnly = form.elements.body.readOnly = value;
  }
  async function removeMessage(id) {
    if (writing || boardRequest || !confirm(labels.confirm)) return;
    setWriting(true);
    try {
      await request(`/api/messages/${id}`, { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ deleteToken: owned[id] }) });
      delete owned[id]; saveOwned();
      formStatus.textContent = labels.removed;
    } catch (error) { formStatus.textContent = errorText(error); return; }
    finally { setWriting(false); }
    loadBoard(selectedThread);
  }
  function widgetError() {
    const retry = node('button', 'discussion-back', labels.retry);
    retry.type = 'button';
    retry.addEventListener('click', () => {
      if (widgetId !== null) window.turnstile.remove(widgetId);
      widgetId = null;
      initWidget();
    });
    formStatus.replaceChildren(labels.widgetError + ' ', retry);
  }
  function loadTurnstile() {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      const timeout = setTimeout(() => script.onerror(), 15000);
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.onload = () => { clearTimeout(timeout); resolve(); };
      script.onerror = () => { clearTimeout(timeout); script.remove(); reject(); };
      document.head.append(script);
    });
  }
  async function initWidget() {
    if (widgetLoading || widgetId !== null) return;
    widgetLoading = true;
    formStatus.textContent = labels.verifying;
    try {
      if (!siteKey) siteKey = (await request('/api/config')).turnstileSiteKey;
      if (!siteKey) throw new Error('missing_site_key');
      if (!window.turnstile) await loadTurnstile();
      formStatus.textContent = '';
      widgetId = window.turnstile.render('#discussion-turnstile', {
        sitekey: siteKey, theme: document.documentElement.dataset.theme,
        size: form.clientWidth < 300 ? 'compact' : 'normal',
        'error-callback': widgetError,
        callback: () => {
          if (formStatus.querySelector('button') || formStatus.textContent === labels.verify) formStatus.textContent = '';
        }
      });
    } catch { widgetError(); }
    finally { widgetLoading = false; }
  }
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (boardRequest || writing) return;
    if (widgetId === null) { initWidget(); return; }
    const turnstileToken = window.turnstile.getResponse(widgetId);
    if (!turnstileToken) {
      if (!formStatus.querySelector('button')) formStatus.textContent = labels.verify;
      return;
    }
    const author = form.elements.author.value.trim();
    const title = selectedThread ? '' : form.elements.title.value.trim();
    const body = form.elements.body.value.trim();
    const deleteToken = newToken();
    const path = selectedThread ? `/api/threads/${selectedThread}/replies` : '/api/threads';
    setWriting(true);
    formStatus.textContent = '';
    try {
      const { id } = await request(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ author, title, body, deleteToken, turnstileToken }) });
      owned[id] = deleteToken;
      const saved = saveOwned();
      try { localStorage.setItem('home-discussion-name', author); } catch { /* Optional nickname cache. */ }
      form.elements.body.value = '';
      if (!selectedThread) form.elements.title.value = '';
      formStatus.textContent = saved ? labels.posted : labels.temporaryKey;
    } catch (error) {
      formStatus.textContent = errorText(error);
      return;
    } finally {
      setWriting(false);
      if (widgetId !== null) window.turnstile.reset(widgetId);
    }
    loadBoard(selectedThread);
  });
  form.addEventListener('focusin', event => {
    if (event.target.matches('input, textarea')) initWidget();
  });
  document.addEventListener('home-theme-change', () => {
    if (widgetId === null) return;
    window.turnstile.remove(widgetId);
    widgetId = null;
    initWidget();
  });
  cancelReply.addEventListener('click', backToList);
  refresh.addEventListener('click', () => loadBoard(selectedThread));
  const discussion = document.getElementById('discussion');
  if (location.hash === '#discussion' || !('IntersectionObserver' in window)) {
    loadBoard(null);
  } else {
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      loadBoard(null);
    }, { rootMargin: '400px 0px' });
    observer.observe(discussion);
  }
})();
