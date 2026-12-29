(() => {
  const discussion = document.getElementById('discussion');
  if (!discussion) return;
  const lang = document.documentElement.lang;
  const labels = JSON.parse(document.getElementById('ui-text').textContent);
  const forum = 'https://forum.hachile.org/';
  const archiveOrigin = 'https://home-api.hachile.org';
  const archive = document.getElementById('discussion-archive');
  const hint = document.getElementById('discussion-hint');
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

  function forumLink(message, className) {
    const link = node('a', className);
    link.href = forum + '#/thread/' + encodeURIComponent(message.id);
    return link;
  }
  function preview(message) {
    const link = forumLink(message, 'forum-preview');
    const content = Array.from(message.body || '');
    const excerpt = content.length > 150 ? content.slice(0, 150).join('') + '…' : message.body;
    link.append(node('strong', '', message.title), node('p', '', excerpt), meta(message, true));
    return link;
  }

  let recentRequest = 0;
  async function loadRecent() {
    const requestId = ++recentRequest;
    retry.disabled = true;
    recentStatus.textContent = labels.loading;
    try {
      const data = await request('https://forum-api.hachile.org/api/threads?board=home&sort=new&limit=3&exclude=system');
      if (requestId !== recentRequest) return;
      const threads = data.threads.filter(thread => !thread.deleted && !thread.hidden && !thread.system && !thread.isSystem).slice(0, 3);
      recent.replaceChildren(...threads.map(preview));
      recentStatus.textContent = threads.length ? '' : labels.empty;
    } catch {
      if (requestId === recentRequest) recentStatus.textContent = labels.unavailable;
    } finally {
      if (requestId === recentRequest) retry.disabled = false;
    }
  }

  // Old deletion keys belong to the Home origin. Never share them with Forum.
  function ownership() {
    try {
      const saved = JSON.parse(localStorage.getItem('home-discussion-owned'));
      return Object.fromEntries(Object.entries(saved || {}).filter(([id, key]) =>
        /^[a-f0-9-]{36}$/.test(id) && typeof key === 'string' && /^[a-f0-9]{64}$/.test(key)));
    } catch { return {}; }
  }
  function ownMessage(message) {
    const card = node('article', 'message-card');
    if (!message.parentId) {
      const title = forumLink(message, 'thread-open');
      title.textContent = message.title;
      card.append(title);
    }
    const remove = node('button', 'discussion-delete', labels.delete);
    remove.type = 'button';
    remove.addEventListener('click', () => removeMessage(message.id));
    card.append(meta(message, false), node('p', '', message.body), remove);
    return card;
  }
  async function loadArchive() {
    if (refresh.disabled) return;
    const owned = ownership();
    const count = Object.keys(owned).length;
    if (!count) return updateAccess();
    refresh.disabled = board.inert = true;
    boardStatus.textContent = labels.loading;
    try {
      const { threads } = await request(archiveOrigin + '/api/threads');
      const mine = item => !item.hidden && Object.hasOwn(owned, item.id);
      const messages = threads.filter(mine);
      // The old browser stored message IDs without their parent thread IDs.
      for (const thread of threads) {
        if (messages.length === count) break;
        if (!thread.replyCount) continue;
        const { replies } = await request(archiveOrigin + '/api/threads/' + encodeURIComponent(thread.id));
        messages.push(...replies.filter(mine));
      }
      board.replaceChildren(...messages.map(ownMessage));
      boardStatus.textContent = messages.length ? '' : labels.archiveEmpty;
    } catch {
      boardStatus.textContent = labels.unavailable;
    } finally {
      refresh.disabled = board.inert = false;
    }
  }
  async function removeMessage(id) {
    if (refresh.disabled || !confirm(labels.confirm)) return;
    const deleteToken = ownership()[id];
    if (!deleteToken) return updateAccess();
    refresh.disabled = board.inert = true;
    try {
      await request(archiveOrigin + '/api/messages/' + encodeURIComponent(id), {
        method: 'DELETE', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deleteToken })
      });
      const owned = ownership();
      delete owned[id];
      try { localStorage.setItem('home-discussion-owned', JSON.stringify(owned)); } catch {}
      board.replaceChildren();
      recent.replaceChildren();
      loadRecent();
    } catch (error) {
      boardStatus.textContent = error.message === 'not_yours' ? labels.not_yours : labels.unavailable;
      return;
    } finally {
      refresh.disabled = board.inert = false;
    }
    if (Object.keys(ownership()).length) return loadArchive();
    archive.hidden = true;
    hint.hidden = false;
    hint.textContent = labels.removed;
  }

  function updateAccess() {
    const linked = location.hash === '#discussion-archive';
    archive.hidden = !Object.keys(ownership()).length;
    hint.hidden = !linked || !archive.hidden;
    if (archive.hidden) {
      archive.open = false;
      board.replaceChildren();
    }
    if (!linked) return;
    if (!archive.hidden) archive.open = true;
    (archive.hidden ? hint : archive).scrollIntoView({ block: 'center' });
  }

  if (location.origin !== 'https://home.hachile.org') {
    recentStatus.textContent = labels.preview;
    retry.hidden = true;
    return;
  }
  archive.addEventListener('toggle', () => {
    if (archive.open && !board.childElementCount) loadArchive();
  });
  window.addEventListener('hashchange', updateAccess);
  updateAccess();
  refresh.addEventListener('click', loadArchive);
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
