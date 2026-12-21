# atlas.is-a.dev

A static personal site. Open `index.html` directly or serve the folder on GitHub Pages.

- `site.config.js` contains links, projects and the stack. The first feature uses the `saveryou` slug. Keep its HTML fallback and the contact links in sync when changing them.
- `lookout.png` and `portrait.png` are independent pixel compositions. The portrait illustration is selected up to 640 CSS pixels. Both work without scripts.
- `lake.js` draws a transparent overlay for reflections and window light. It stops outside the viewport, in background tabs and with reduced motion.
- `sample.html` uses the markup and styles of a SaverYou HTML export with a fictional conversation. `export.png` is a browser screenshot of the message area with the edit history expanded.
- `app.js` renders project rows and the Moscow clock. Public GitHub events are optional. If the API is unavailable, the activity section links to the profile.

Refresh asset query strings when changing cached files.
