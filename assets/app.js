(() => {
  const labels = JSON.parse(document.getElementById('ui-text')?.textContent || '{}');
  const toast = document.querySelector('.toast');
  let timer;

  function showToast(text) {
    if (!toast) return;
    toast.textContent = text;
    toast.classList.add('show');
    clearTimeout(timer);
    timer = setTimeout(() => toast.classList.remove('show'), 1700);
  }

  document.querySelectorAll('[data-copy]').forEach((el) => {
    el.addEventListener('click', async () => {
      const value = el.dataset.copy || '';
      try {
        await navigator.clipboard.writeText(value);
        el.classList.add('copied');
        setTimeout(() => el.classList.remove('copied'), 700);
        showToast((labels.copied || '已复制') + ' ' + value);
      } catch (_) {
        showToast(value);
      }
    });
  });

  // Home-only, progressive enhancement: content stays readable without animation.
  if (!document.querySelector('.hero')) return;
  // Keep the same selections when switching languages, then advance on reload.
  const catalog = JSON.parse(document.getElementById('featured-data')?.textContent || 'null');
  if (catalog) {
    const key = 'home-featured-v1';
    let state = history.state?.[key] || {};
    try { state = JSON.parse(sessionStorage.getItem(key)) || state; } catch {}
    if (!state || typeof state !== 'object' || Array.isArray(state)) state = {};
    const switching = state.path && state.path !== location.pathname &&
      performance.getEntriesByType('navigation')[0]?.type !== 'reload';
    function shuffle(list) {
      for (let i = list.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [list[i], list[j]] = [list[j], list[i]];
      }
      return list;
    }
    function rotate(name, render) {
      const cards = document.querySelectorAll('.' + name + ' > a');
      const items = catalog[name];
      const byURL = new Map(items.map(item => [item.href, item]));
      let { order, offset } = state[name] || {};
      if (!Array.isArray(order) || order.length !== items.length ||
          new Set(order).size !== items.length || order.some(url => !byURL.has(url)) ||
          !Number.isInteger(offset) || offset < 0 || offset >= items.length) {
        order = shuffle([...byURL.keys()]);
        offset = 0;
      } else if (!switching) {
        offset += cards.length;
        if (offset >= order.length) {
          // Exclude the last visible group when starting a new rotation.
          const previous = order.splice(offset - cards.length);
          previous.push(...order.splice(0, cards.length - previous.length));
          const next = shuffle(order).splice(0, cards.length);
          order = next.concat(shuffle(order.concat(previous)));
          offset = 0;
        }
      }
      state[name] = { order, offset };
      cards.forEach((card, index) => {
        const item = byURL.get(order[(offset + index) % order.length]);
        card.href = item.href;
        render(card, item);
      });
    }
    rotate('works', (card, {image, text: [kind, title, summary]}) => {
      const img = card.querySelector('img');
      img.alt = '';
      img.src = image;
      card.querySelector('.kind').textContent = kind;
      card.querySelector('h3').textContent = title;
      card.querySelector('p').textContent = summary;
    });
    rotate('stories', (card, {date, text: [kind, title]}) => {
      card.querySelector('span').textContent = kind;
      card.querySelector('strong').textContent = title;
      const time = card.querySelector('time');
      time.dateTime = date;
      time.textContent = date.replaceAll('-', ' / ');
    });
    state.path = location.pathname;
    try {
      sessionStorage.setItem(key, JSON.stringify(state));
    } catch {
      try { history.replaceState({ ...history.state, [key]: state }, ''); } catch {}
    }
  }

  const root = document.documentElement;
  const themeButton = document.querySelector('.theme-toggle');
  function applyTheme(theme) {
    const light = theme === 'light';
    const label = light ? labels.dark : labels.light;
    root.dataset.theme = theme;
    themeButton.querySelector('span').textContent = label;
    themeButton.setAttribute('aria-label', label);
    document.querySelector('meta[name="theme-color"]').content = light ? '#f7f9f9' : '#0b1016';
  }
  applyTheme(root.dataset.theme);
  themeButton.addEventListener('click', () => {
    applyTheme(root.dataset.theme === 'light' ? 'dark' : 'light');
    try { localStorage.setItem('home-theme', root.dataset.theme); } catch { /* storage disabled */ }
    document.dispatchEvent(new Event('home-theme-change'));
  });

  const navItems = [...document.querySelectorAll('.side-nav a')];
  const sections = navItems.map(item => document.querySelector(item.hash));
  function syncFragment() {
    if (location.hash === '#changelog') document.getElementById('changelog').open = true;
  }
  syncFragment();
  window.addEventListener('hashchange', syncFragment);

  let current;
  function updateNav() {
    let active = navItems[0];
    for (let i = 1; i < sections.length; i++) {
      if (sections[i].getBoundingClientRect().top > Math.min(innerHeight * .32, 245)) break;
      if (navItems[i].getClientRects().length) active = navItems[i];
    }
    if (innerHeight + scrollY >= root.scrollHeight - 2) active = navItems.at(-1);
    if (current === active) return;
    navItems.forEach(item => item.removeAttribute('aria-current'));
    active.setAttribute('aria-current', 'location');
    current = active;
  }
  updateNav();
  window.addEventListener('scroll', updateNav, { passive: true });
  window.addEventListener('resize', updateNav);

  // Collapse lists only after JS is ready. The full directory link always stays visible.
  const toggles = new Map();
  for (const toggle of document.querySelectorAll('.more')) {
    const list = document.getElementById(toggle.getAttribute('aria-controls'));
    const firstLabel = toggle.textContent;
    const count = list.id === 'group-list' ? 7 : 8;
    const extras = [...list.children].slice(count).filter(row => !row.classList.contains('featured'));
    function expand(open) {
      for (const item of extras) item.hidden = !open;
      toggle.textContent = open ? labels.collapse : firstLabel;
      toggle.setAttribute('aria-expanded', String(open));
    }
    toggle.hidden = !extras.length;
    expand(false);
    toggle.addEventListener('click', () => {
      const wasOpen = toggle.getAttribute('aria-expanded') === 'true';
      expand(!wasOpen);
      if (wasOpen) list.scrollIntoView({ block: 'start' });
      else extras[0]?.focus({ preventScroll: true });
    });
    toggles.set(list, expand);
  }

  const dialog = document.querySelector('.search');
  if (dialog.showModal) {
    const trigger = document.querySelector('.search-trigger');
    const input = dialog.querySelector('input');
    const results = dialog.querySelector('.results');
    const status = dialog.querySelector('p');
    const entries = [];
    // Index only the public items displayed on this page, never discussion text or drafts.
    const selector = 'section[id], .works a, .stories a, .site-recs a, .site-grid a, .resource-list a, .group-card, .contact-card, .social-grid > *, .identity-item, .terminal, .changelog';
    for (const target of document.querySelectorAll(selector)) {
      const heading = target.closest('section')?.querySelector('h2')?.textContent;
      const section = target.matches('section');
      const title = section ? heading : target.querySelector('h3, strong, .identity-item span')?.textContent;
      let label = target.id === 'changelog' ? labels.log : title || target.textContent.trim();
      if (target.matches('.contact-card')) label = target.querySelector('span').textContent + '  ' + label;
      const value = target.dataset.copy || '';
      const category = section ? labels.section : heading || 'Home';
      const text = [label, category, value, target.hostname];
      if (!section && target.id !== 'changelog') text.push(target.textContent);
      entries.push({ target, label, category, text: text.join(' ').toLowerCase() });
    }
    function renderResults() {
      results.replaceChildren();
      const q = input.value.trim().toLowerCase();
      const terms = q.split(/\s+/);
      const found = entries.filter(entry => q
        ? terms.every(part => entry.text.includes(part))
        : entry.target.matches('section'));
      if (q) found.sort((a, b) => Number(b.label.toLowerCase().includes(q)) - Number(a.label.toLowerCase().includes(q)));
      for (const { target, label, category } of found) {
        const item = document.createElement('button');
        const kind = document.createElement('small');
        item.type = 'button';
        kind.textContent = category;
        item.append(label, kind);
        item.addEventListener('click', () => {
          dialog.close();
          if (target.hidden) toggles.get(target.parentElement)?.(true);
          if (target.id === 'changelog') target.open = true;
          const anchor = target.id || target.closest('section')?.id || 'top';
          if (anchor && location.hash !== '#' + anchor) {
            history.replaceState(history.state, '', '#' + anchor);
            syncFragment();
          }
          if (target.tabIndex < 0) target.tabIndex = -1;
          target.focus({ preventScroll: true });
          target.scrollIntoView({ block: target.matches('section, details') ? 'start' : 'center' });
        });
        results.append(item);
      }
      results.scrollTop = 0;
      status.textContent = found.length
        ? labels.locate : labels.noResults;
    }
    function openSearch() {
      input.value = '';
      renderResults();
      dialog.showModal();
      input.focus();
    }
    trigger.hidden = false;
    trigger.addEventListener('click', openSearch);
    input.addEventListener('input', renderResults);
    dialog.querySelector('.search-bar button').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener('keydown', event => {
      if (event.isComposing) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        dialog.close();
        return;
      }
      if (event.key === 'Enter' && event.target === input) {
        event.preventDefault();
        results.firstElementChild?.click();
      }
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        const row = event.target.closest('.results button');
        const next = event.key === 'ArrowDown'
          ? (row?.nextElementSibling || results.firstElementChild)
          : (row?.previousElementSibling || input);
        next?.focus();
      }
    });
    document.addEventListener('keydown', event => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (dialog.open) dialog.close();
        else openSearch();
      }
    });
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reducedMotion.matches || !('IntersectionObserver' in window) || !Element.prototype.animate) return;

  const running = new Set();
  const observer = new IntersectionObserver((entries) => {
    const batches = new Map();
    entries.forEach(({ target, isIntersecting }) => {
      if (!isIntersecting) return;
      observer.unobserve(target);
      // Stagger only cards entering together; later rows never wait for earlier rows.
      const parent = target.parentElement;
      const order = batches.get(parent) || 0;
      batches.set(parent, order + 1);
      const animation = target.animate([
        { opacity: 0, translate: '0 18px' },
        { opacity: 1, translate: '0 0' }
      ], {
        duration: 520,
        delay: Math.min(order * 55, 165),
        easing: 'cubic-bezier(.22, 1, .36, 1)',
        fill: 'backwards'
      });
      running.add(animation);
      animation.finished.then(() => running.delete(animation), () => running.delete(animation));
    });
  }, { threshold: 0, rootMargin: '0px 0px -24px 0px' });

  document.querySelectorAll(
    '.head, .intro-panel, .stories a, .subsection > h3, ' +
    '.site-recs > a, .site-grid > a, .resource-list > a, .group-grid > *, .contact-grid > *, ' +
    '.social-grid > *, .identity-list > *, .discussion > .lead, ' +
    '.discussion-grid, .changelog'
  ).forEach((element) => observer.observe(element));

  // Keyboard and in-page navigation should never wait for a reveal.
  const finishReveals = () => running.forEach((animation) => animation.finish());
  document.addEventListener('focusin', finishReveals);
  window.addEventListener('hashchange', finishReveals);
  reducedMotion.addEventListener('change', ({ matches }) => {
    if (!matches) return;
    observer.disconnect();
    running.forEach((animation) => animation.cancel());
    running.clear();
  });
})();
