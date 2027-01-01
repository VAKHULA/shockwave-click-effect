**English** · [Українська](README.uk.md)

# Shockwave

A click effect you can add to any web page: every click sends out a ripple that bends the content and splits its colours.

The landing page in this repository is only a demo. It is a ready-made template, and the effect does not depend on it.

Plain JavaScript and WebGL2 with no build step; the only library is [html2canvas](https://html2canvas.hertzen.com/). The project is based on [github-pages-starter](https://github.com/VAKHULA/github-pages-starter). Yarn is only used for the local dev server.

**Live demo:** https://vakhula.github.io/shockwave-click-effect/

<p align="center">
  <a href="https://vakhula.github.io/shockwave-click-effect/">
    <img src="wave.webp" alt="Shockwave: clicks send ripples across a demo page, bending it and splitting its colours. Open the live demo" width="100%">
  </a>
</p>

```
js/shockwave.js   the effect
index.html        demo page
404.html          "page not found" page
css/default.css   demo theme (Bootstrap 4); the other colours are next to it
css/custom.css    styles for the effect and the demo
js/scripts.js     demo: video dialog and "scroll to top" button
img/              demo images
wave.webp         looped animation for this README
preview.jpg       picture for link previews
package.json      dev server (five-server)
.nvmrc            Node.js version (26)
.nojekyll         tells GitHub to publish the files as they are
```

## Add it to your page

1. Copy `js/shockwave.js` to your project and load it together with html2canvas in `<head>`:

```html
<script defer src="https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js"></script>
<script type="module" src="js/shockwave.js"></script>
```

2. Put a container for the wave right before `</body>`:

```html
<div id="canvas-wrapper" data-html2canvas-ignore></div>
```

3. Add the styles:

```css
body {
  position: relative;
}

#canvas-wrapper {
  position: absolute;
  inset: 0;
  z-index: 9999;
  overflow: hidden;
  pointer-events: none;
}

#canvas-wrapper canvas {
  position: absolute;
}
```

Good to know:

- Add `data-html2canvas-ignore` to anything that should stay out of the wave, such as fixed buttons and dialogs.
- Images from other domains need CORS headers, otherwise they are missing inside the ring.
- html2canvas does not support every CSS property, so some styles may look different inside the ring.
- Without WebGL2 the page simply works without the effect. It is also off when the system asks for reduced motion.

## How the wave works

1. Right after a click, html2canvas draws the piece of the page around that point into a WebGL texture. Anything typed into a form is there too.
2. A canvas is placed over the same piece.
3. For one second a shader redraws the ring of the wave from the texture, shifting red, green and blue by different amounts. Outside the ring the canvas is transparent.

`DURATION`, `RADIUS` and `THICKNESS` are at the top of `js/shockwave.js`.

The snapshot takes 0.1–0.2 seconds on the demo page, so the wave starts that much later than the click; big pages and slow devices take longer.

Selecting text, by dragging or with a double click, does not start a wave. Neither does a click that puts the focus into a form field.

## Dev server

Requires Node.js 26 and Yarn. With nvm, switch to the right Node.js version in the project folder:

```sh
nvm use
```

Install once:

```sh
yarn install
```

Then start it:

```sh
yarn dev
```

It opens `http://localhost:5500` and reloads the page every time you save a file.

## Change the demo colour

In `index.html`, replace `css/default.css` with another theme: `black`, `cyan`, `green`, `indigo`, `orange`, `pink`, `purple`, `red` or `teal`. Do the same in `404.html`.

## Publish

Once: on GitHub, open Settings → Pages → *Deploy from a branch* → `main` → `/ (root)` → Save.

After that, every push to `main` updates the site in about a minute.

If you rename the repository or add a custom domain, replace `/shockwave-click-effect/` in `404.html` with `/<repository>/` or `/`.
