# atlas

Yan’s personal site, published as static files. Open `index.html` directly or serve this directory. No build step is required.

## Editing

Edit the projects, text and destination links directly in `index.html`. Each product figure opens a full screenshot with a caption from the adjacent `template`. The current page does not load the old `site.config.js`. Update asset version strings when publishing cached files.

`alpine.js` builds the floating landscape with WebGL 2. Drag horizontally to turn it, change elevation during a drag or focus the scene and use the arrow keys. Home and Reset view restore the opening angle. Vertical touch scrolling and pinch zoom remain native.

The renderer stores the terrain and its depth between camera changes. Only the lake, cascade and mist animate at rest. Rendering pauses offscreen and in hidden tabs. Reduced motion stops automatic animation and removes easing. `alpine.webp` is the initial frame and the fallback if WebGL 2 is unavailable.

The previous contour version is preserved on [design/contour-relief](https://github.com/atlasru/atlasru.github.io/tree/design/contour-relief).

`app.js` handles previews, the Moscow clock and optional public GitHub activity. The activity API is only called when the reader opens that section.

## Product material

- SaverYou uses a screenshot of `sample.html`, a Telegram Business HTML export with fictional messages.
- [dot.](https://github.com/atlasru/dot/tree/main/desktop/src) shows the original desktop React view rendered locally with sample connection and traffic values.
- [LinkScope](https://github.com/atlasru/linkscope/blob/main/ui/src/canvas.ts) uses its own graph renderer with an illustrative dataset about these six projects.
- [DeskMate](https://github.com/atlasru/deskmate) shows the desktop mascot and appearance settings rendered locally from the app’s interface without an AI provider.
- The experiments link to [SpectraScan’s pipeline](https://github.com/atlasru/SpectraScan#how-it-works) and [Prism’s theme schema](https://github.com/atlasru/prism/blob/main/src/engine/shared/prism_theme_variables.h).

## Devices

The thumbnails are optimized copies of manufacturer product images. Colors and model years in the pictures are illustrative.

- [Lenovo Legion Y7000X](https://item.lenovo.com.cn/product/1058144.html) · [image](https://p3.lefile.cn/product/adminweb/2026/05/14/FJaPekOzO35gxBubmom7z3BNd-3983.jpg)
- [Huawei MateBook D14](https://consumer.huawei.com/en/laptops/) · [image](https://consumer.huawei.com/dam/content/dam/huawei-cbg-site/common/mkt/plp-x/laptops-v5/product-shelf-and-pop-up/view-all/all-matebook-d-14-2024-13th-gen-core.jpeg)
- [Nothing Phone (3)](https://us.nothing.tech/products/phone-3) · [image](https://cdn.shopify.com/s/files/1/0579/8091/1768/files/0000s_0011_Phone-3-white.png)

Inter is bundled under the SIL Open Font License. See `Inter-LICENSE.txt`. The previous illustration-led version remains on the [pixel branch](https://github.com/atlasru/atlasru.github.io/tree/design/pixel-lookout).
