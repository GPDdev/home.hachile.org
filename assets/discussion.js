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
  let selected = null;
  function ownership() {
    try { return JSON.parse(localStorage.getItem('home-discussion-owned')) || {}; }
    catch { return {}; }
  }
  function archivedMessage(message, summary, owned) {
    const card = node('article', message.parentId ? 'message-card' : 'thread-card');
    if (!message.parentId && !message.hidden) {
      const title = forumLink(message, 'thread-open');
      title.textContent = message.title;
      card.append(title);
    }
    card.append(meta(message, false));
    if (message.parentId && !message.hidden) card.append(node('p', '', message.body));
    if (summary && message.replyCount) {
      const open = node('button', 'discussion-replies', labels.oldReplies + ' (' + message.replyCount + ')');
      open.type = 'button';
      open.addEventListener('click', () => loadArchive(message.id, true));
      card.append(open);
    }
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
        const visible = threads.filter(item => !item.hidden || item.replyCount);
        board.replaceChildren(...visible.map(item => archivedMessage(item, true, owned)));
      }
      selected = id;
      boardStatus.textContent = board.childElementCount ? '' : labels.archiveEmpty;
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
      recent.replaceChildren();
      loadRecent();
    } catch (error) {
      boardStatus.textContent = error.message === 'not_yours' ? labels.not_yours : labels.unavailable;
      return;
    } finally {
      refresh.disabled = board.inert = false;
    }
    loadArchive(selected);
  }

  function openArchive() {
    if (location.hash !== '#discussion-archive') return;
    archive.open = true;
    archive.scrollIntoView({ block: 'start' });
  }
  window.addEventListener('hashchange', openArchive);
  openArchive();

  if (location.origin !== 'https://home.hachile.org') {
    recentStatus.textContent = labels.preview;
    const visit = node('a', '', labels.visit);
    visit.href = 'https://home.hachile.org' + location.pathname.replace(/index\.html$/, '') + '#discussion-archive';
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
