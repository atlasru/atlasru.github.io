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

  const site = window.ATLAS_SITE;
  if (!site) return;
  const { profile, projects, stackGroups } = site;
  const urls = {
    github: 'https://github.com/' + profile.github,
    telegram: profile.telegram,
    email: 'mailto:' + profile.email
  };
  document.querySelectorAll('[data-profile]').forEach(link => {
    link.href = urls[link.dataset.profile];
  });
  document.querySelector('.more').href = urls.github + '?tab=repositories';
  document.querySelector('.contacts [data-profile=email]').lastChild.textContent = profile.email;
  document.querySelector('.contacts [data-profile=telegram]').lastChild.textContent =
    profile.telegram.replace('https://t.me/', '@');

  function element(tag, text, className) {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    if (className) el.className = className;
    return el;
  }

  function projectRow(project) {
    const li = element('li');
    li.id = project.slug;
    const link = element('a', '', 'project');
    link.href = project.url;
    const arrow = element('span', '↗');
    arrow.setAttribute('aria-hidden', 'true');
    link.append(element('h3', project.name), element('p', project.description), arrow);
    li.append(link);
    return li;
  }

  const featured = projects.find(project => project.slug === 'saveryou');
  if (featured) {
    document.querySelector('.feature p').textContent = featured.description;
    document.querySelector('.feature a').href = featured.url;
  }
  byId('projectList').replaceChildren(...projects.filter(p => p !== featured).map(projectRow));
  for (const group of stackGroups) {
    byId('groups').append(element('dt', group.label), element('dd', group.items.join(', ')));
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
        'https://api.github.com/users/' + encodeURIComponent(profile.github) + '/events/public?per_page=25',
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
  loadActivity();
})();
