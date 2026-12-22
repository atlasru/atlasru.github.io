(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const clock = byId('clock');
  const timeFormat = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Moscow', hour: '2-digit', minute: '2-digit', second: '2-digit'
  });
  const dateFormat = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Moscow', dateStyle: 'full'
  });

  function tick() {
    const now = new Date();
    clock.textContent = timeFormat.format(now);
    clock.dateTime = now.toISOString();
    clock.title = dateFormat.format(now) + ' (UTC+3)';
  }
  tick();
  setInterval(tick, 1000);


  const dialog = document.querySelector('dialog');
  const zoom = dialog.querySelector('.zoom');
  const image = zoom.querySelector('img');
  function toggleZoom() {
    const large = zoom.classList.toggle('large');
    image.setAttribute('aria-pressed', String(large));
    if (large) zoom.scrollLeft = (zoom.scrollWidth - zoom.clientWidth) / 2;
  }
  image.setAttribute('role', 'button');
  image.tabIndex = 0;
  image.addEventListener('click', toggleZoom);
  image.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      toggleZoom();
    }
  });
  let latestPreview = 0;
  document.querySelectorAll('.plate').forEach(button => {
    button.addEventListener('click', async () => {
      const request = ++latestPreview;
      const project = button.closest('article');
      const source = button.querySelector('img');
      const link = project.querySelector('h3 a');
      byId('detail-title').textContent = link.textContent;
      dialog.querySelector('p').textContent = project.querySelector('template').content.textContent;
      image.src = source.src;
      image.alt = source.alt;
      // Avoid opening an empty dialog for a frame on mobile.
      try { await image.decode(); } catch { /* The alt text remains available. */ }
      if (request !== latestPreview) return;
      image.setAttribute('aria-label', 'Toggle zoom. ' + source.alt);
      image.setAttribute('aria-pressed', 'false');
      zoom.classList.remove('large');
      const target = link.cloneNode(true);
      target.textContent = project.id === 'saveryou' ? 'Open in Telegram' : 'View on GitHub';
      const nav = dialog.querySelector('nav');
      nav.replaceChildren(target);
      const demo = project.querySelector('.demo');
      if (demo) nav.append(demo.cloneNode(true));
      dialog.showModal();
      dialog.scrollTop = 0;
    });
  });
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  function element(tag, text) {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    return el;
  }

  // Keep the static profile link if the API is offline, empty or rate-limited.
  async function loadActivity() {
    const actions = {
      PushEvent: 'Pushed to', CreateEvent: 'Created', ReleaseEvent: 'Released in',
      PullRequestEvent: 'Updated a pull request in', IssuesEvent: 'Updated an issue in'
    };
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5500);
    try {
      const response = await fetch(
        'https://api.github.com/users/atlasru/events/public?per_page=25',
        { signal: controller.signal }
      );
      if (!response.ok) return;
      const events = await response.json();
      const rows = [];
      const date = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' });
      for (const event of events) {
        const repo = event.repo?.name;
        const timestamp = new Date(event.created_at);
        if (!actions[event.type] || !/^[-\w.]+\/[-\w.]+$/.test(repo) || isNaN(timestamp)) continue;
        const row = element('a');
        row.href = 'https://github.com/' + repo;
        const refType = event.payload?.ref_type;
        const action = event.type === 'CreateEvent' && ['branch', 'tag'].includes(refType)
          ? 'Created a ' + refType + ' in' : actions[event.type];
        const caption = element('span', action + ' ');
        caption.append(element('strong', repo.split('/')[1]));
        const when = element('time', date.format(timestamp));
        when.dateTime = timestamp.toISOString();
        row.append(caption, when);
        rows.push(row);
        if (rows.length === 3) break;
      }
      if (rows.length) byId('feed').replaceChildren(...rows);
    } catch {
      // The fallback is already visible.
    } finally {
      clearTimeout(timeout);
    }
  }
  byId('activity').addEventListener('toggle', () => {
    if (byId('activity').open) loadActivity();
  });
  function openSection() {
    if (['#stack', '#activity'].includes(location.hash)) byId(location.hash.slice(1)).open = true;
  }
  window.addEventListener('hashchange', openSection);
  openSection();
})();
