(() => {
  const discussion = document.getElementById('discussion');
  if (!discussion) return;
  const lang = document.documentElement.lang;
  const labels = JSON.parse(document.getElementById('ui-text').textContent);
  const forum = 'https://forum.hachile.org/';
  const archiveOrigin = 'https://home-api.hachile.org';
  const archive = document.getElementById('discussion-archive');
  const board = document.getElementById('discussion-threads');
  const boardStatus = document.getElementById('discussion-status');
  const refresh = document.getElementById('discussion-refresh');
  const recent = document.getElementById('forum-threads');
  const recentStatus = document.getElementById('forum-status');
  const retry = document.getElementById('forum-refresh');

  function node(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }
  function meta(message, summary) {
    const info = [message.hidden ? labels.deleted : message.author, new Date(message.createdAt * 1000).toLocaleString(lang)];
    if (summary) {
      const one = { en: 'reply', de: 'Antwort', fr: 'réponse', it: 'risposta' }[lang];
      info.push(message.replyCount + ' ' + (message.replyCount === 1 && one || labels.replies));
    }
    return node('small', 'thread-meta', info.join(' / '));
  }
  async function request(url, options) {
    const response = await fetch(url, { credentials: 'omit', signal: AbortSignal.timeout?.(12000), ...options });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'server_error');
    return data;
  }

  function preview(message) {
    const link = node('a', 'forum-preview');
    link.href = forum + '#/thread/' + encodeURIComponent(message.id);
    const content = Array.from(message.body || '');
    const excerpt = content.length > 150 ? content.slice(0, 150).join('') + '…' : message.body;
    link.append(node('strong', '', message.title), node('p', '', excerpt), meta(message, true));
    return link;
  }

  async function loadRecent() {
    if (retry.disabled) return;
    retry.disabled = true;
    recentStatus.textContent = labels.loading;
    try {
      const data = await request('https://forum-api.hachile.org/api/threads?board=home&sort=new&limit=3&exclude=system');
      const threads = data.threads.filter(thread => !thread.hidden && !thread.system && !thread.isSystem).slice(0, 3);
      recent.replaceChildren(...threads.map(preview));
      recentStatus.textContent = threads.length ? '' : labels.empty;
    } catch {
      recentStatus.textContent = labels.unavailable;
    } finally {
      retry.disabled = false;
    }
  }

  // Old deletion keys belong to the Home origin. Never share them with Forum.
  let selected = null;
  function ownership() {
    try { return JSON.parse(localStorage.getItem('home-discussion-owned')) || {}; }
    catch { return {}; }
  }
  function archivedMessage(message, summary, owned) {
    const card = node('article', message.parentId ? 'message-card' : 'thread-card');
    if (summary) {
      const open = node('button', 'thread-open', message.hidden ? labels.deleted : message.title);
      open.type = 'button';
      open.addEventListener('click', () => loadArchive(message.id, true));
      card.append(open);
    } else if (!message.parentId) {
      card.append(node('strong', '', message.hidden ? labels.deleted : message.title));
    }
    card.append(meta(message, summary), node('p', '', message.hidden ? labels.deleted : message.body));
    if (!message.hidden && owned[message.id]) {
      const remove = node('button', 'discussion-delete', labels.delete);
      remove.type = 'button';
      remove.addEventListener('click', () => removeMessage(message.id));
      card.append(remove);
    }
    return card;
  }
  async function loadArchive(id, navigate = false) {
    if (refresh.disabled) return;
    refresh.disabled = board.inert = true;
    boardStatus.textContent = labels.loading;
    try {
      const path = '/api/threads' + (id ? '/' + encodeURIComponent(id) : '');
      const { thread, replies, threads } = await request(archiveOrigin + path);
      const owned = ownership();
      if (id) {
        if (thread.id !== id) throw new Error('thread_not_found');
        const back = node('button', 'discussion-back', labels.back);
        back.type = 'button';
        back.addEventListener('click', () => loadArchive(null, true));
        board.replaceChildren(back, archivedMessage(thread, false, owned),
          ...replies.map(item => archivedMessage(item, false, owned)));
      } else {
        board.replaceChildren(...threads.map(item => archivedMessage(item, true, owned)));
      }
      selected = id;
      boardStatus.textContent = !id && !threads.length ? labels.archiveEmpty : '';
      if (navigate) archive.scrollIntoView({ block: 'start' });
    } catch {
      boardStatus.textContent = labels.unavailable;
    } finally {
      refresh.disabled = board.inert = false;
    }
  }
  async function removeMessage(id) {
    if (refresh.disabled || !confirm(labels.confirm)) return;
    refresh.disabled = board.inert = true;
    try {
      await request(archiveOrigin + '/api/messages/' + encodeURIComponent(id), {
        method: 'DELETE', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deleteToken: ownership()[id] })
      });
      const owned = ownership();
      delete owned[id];
      try { localStorage.setItem('home-discussion-owned', JSON.stringify(owned)); } catch {}
      board.replaceChildren();
    } catch (error) {
      boardStatus.textContent = error.message === 'not_yours' ? labels.not_yours : labels.unavailable;
      return;
    } finally {
      refresh.disabled = board.inert = false;
    }
    loadArchive(selected);
  }

  if (location.origin !== 'https://home.hachile.org') {
    recentStatus.textContent = labels.preview;
    const visit = node('a', '', labels.visit);
    visit.href = 'https://home.hachile.org' + location.pathname.replace(/index\.html$/, '') + '#discussion';
    boardStatus.replaceChildren(visit);
    refresh.hidden = retry.hidden = true;
    return;
  }
  archive.addEventListener('toggle', () => {
    if (archive.open && !board.childElementCount) loadArchive(null);
  });
  refresh.addEventListener('click', () => loadArchive(selected));
  retry.addEventListener('click', loadRecent);
  if (location.hash === '#discussion' || !('IntersectionObserver' in window)) {
    loadRecent();
  } else {
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      loadRecent();
    }, { rootMargin: '400px 0px' });
    observer.observe(discussion);
  }
})();
