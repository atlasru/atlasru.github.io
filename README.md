# atlas.is-a.dev

Yan’s personal portfolio. Open `index.html` in a browser or serve this folder as a static site. No build step or external fonts are required.

- Edit projects, contact links and technology groups in `site.config.js`. Keep the initial SaverYou entry and contact links in `index.html` in sync for visitors without JavaScript.
- `projects.png` contains six pixel icons. The `art` field selects a sprite through `styles.css`.
- `lookout.png` is the landscape behind the introduction. The tower light and smooth scrolling respect reduced motion.
- `app.js` renders the project list, updates the Europe/Moscow clock and fetches recent public activity from GitHub. If the API is unavailable, the profile link remains visible.
- Refresh asset query strings in `index.html` after changing versioned files to avoid stale GitHub Pages caches.
