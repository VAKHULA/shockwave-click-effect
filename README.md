**English** · [Українська](README.uk.md)

# Shockwave

A landing page where every click sends a shockwave through the page: a ripple that bends the content and splits its colours.

Plain HTML, CSS and JavaScript with no build step, based on [github-pages-starter](https://github.com/VAKHULA/github-pages-starter). Yarn is only used for the local dev server.

**Live preview:** https://vakhula.github.io/shockwave/

<p align="center">
  <a href="https://vakhula.github.io/shockwave/">
    <img src="wave.webp" alt="Shockwave: clicks send ripples across a landing page, bending it and splitting its colours. Open the live version" width="100%">
  </a>
</p>

```
index.html        home page
404.html          "page not found" page
css/default.css   theme (Bootstrap 4); the other colours are next to it
css/custom.css    styles on top of the theme
js/shockwave.js   the wave
js/scripts.js     video dialog and "scroll to top" button
img/              images
wave.webp         looped animation for this README
preview.jpg       picture for link previews
package.json      dev server (five-server)
.nvmrc            Node.js version (26)
.nojekyll         tells GitHub to publish the files as they are
```

## How the wave works

1. When the page has loaded, [html2canvas](https://html2canvas.hertzen.com/) draws it into a WebGL texture.
2. On a click, a small canvas is placed over that point.
3. For one second a shader redraws the ring of the wave from the texture, shifting red, green and blue by different amounts. Outside the ring the canvas is transparent.

`DURATION`, `RADIUS` and `THICKNESS` are at the top of `js/shockwave.js`.

The texture is a snapshot: it is taken again when the window width changes, but not when the content does. Text typed into a form, for example, is missing inside the ring.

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

## Change the colour

In `index.html`, replace `css/default.css` with another theme: `black`, `cyan`, `green`, `indigo`, `orange`, `pink`, `purple`, `red` or `teal`. Do the same in `404.html`.

## Publish

Once: on GitHub, open Settings → Pages → *Deploy from a branch* → `main` → `/ (root)` → Save.

After that, every push to `main` updates the site in about a minute.

If you rename the repository or add a custom domain, replace `/shockwave/` in `404.html` with `/<repository>/` or `/`.
