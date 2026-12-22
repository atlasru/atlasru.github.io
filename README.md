# atlas

Yan’s personal site, published as static files. Open `index.html` directly or serve this directory. No build step is required.

## Editing

Edit the projects, text and destination links directly in `index.html`. Each product figure opens a full screenshot with a caption from the adjacent `template`. The current page does not load the old `site.config.js`. Update asset version strings when publishing cached files.

`relief.js` projects a height field as contour lines. Drag horizontally to turn it, move vertically during a drag to change the tilt, or focus the illustration and use the arrow keys. Home and Reset view restore the opening angle. Vertical touch scrolling and pinch zoom remain native.

`app.js` handles previews, the Moscow clock and optional public GitHub activity. The activity API is only called when the reader opens that section.

## Product material

- SaverYou uses a screenshot of `sample.html`, a Telegram Business HTML export with fictional messages.
- [dot.](https://github.com/atlasru/dot/tree/main/desktop/src) shows the original desktop React view rendered locally with sample connection and traffic values.
- [LinkScope](https://github.com/atlasru/linkscope/blob/main/ui/src/canvas.ts) uses its own graph renderer with an illustrative dataset about these six projects.
- [DeskMate](https://github.com/atlasru/deskmate) shows the desktop mascot and appearance settings rendered locally from the app’s interface without an AI provider.
- The experiments link to [SpectraScan’s pipeline](https://github.com/atlasru/SpectraScan#how-it-works) and [Prism’s theme schema](https://github.com/atlasru/prism/blob/main/src/engine/shared/prism_theme_variables.h).

Inter is bundled under the SIL Open Font License. See `Inter-LICENSE.txt`. The previous illustration-led version remains on the [pixel branch](https://github.com/atlasru/atlasru.github.io/tree/design/pixel-lookout).
