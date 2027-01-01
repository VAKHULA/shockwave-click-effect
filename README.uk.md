[English](README.md) · **Українська**

# Shockwave

Ефект кліку, який можна додати на будь-яку сторінку: кожен клік пускає хвилю, що викривлює вміст і розшаровує його кольори.

Лендинг у цьому репозиторії лише демо. Це готовий шаблон, і ефект від нього не залежить.

Чистий JavaScript і WebGL2 без збирання; єдина бібліотека — [html2canvas](https://html2canvas.hertzen.com/). Проєкт зроблено на основі [github-pages-starter](https://github.com/VAKHULA/github-pages-starter). Yarn потрібен лише для локального dev-сервера.

**Демо:** https://vakhula.github.io/shockwave-click-effect/

<p align="center">
  <a href="https://vakhula.github.io/shockwave-click-effect/">
    <img src="wave.webp" alt="Shockwave: кліки пускають демо-сторінкою хвилі, які викривлюють її й розшаровують кольори. Відкрити живе демо" width="100%">
  </a>
</p>

```
js/shockwave.js   ефект
index.html        демо-сторінка
404.html          сторінка «не знайдено»
css/default.css   тема демо (Bootstrap 4); інші кольори лежать поруч
css/custom.css    стилі ефекту й демо
js/scripts.js     демо: вікно з відео і кнопка «вгору»
img/              картинки для демо
wave.webp         зациклена анімація для цього README
preview.jpg       картинка для превʼю посилань
package.json      dev-сервер (five-server)
.nvmrc            версія Node.js (26)
.nojekyll         каже GitHub публікувати файли як є
```

## Як додати на свою сторінку

1. Скопіюйте `js/shockwave.js` у свій проєкт і підключіть його разом з html2canvas у `<head>`:

```html
<script defer src="https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js"></script>
<script type="module" src="js/shockwave.js"></script>
```

2. Додайте контейнер для хвилі перед самим `</body>`:

```html
<div id="canvas-wrapper" data-html2canvas-ignore></div>
```

3. Додайте стилі:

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

Варто знати:

- Додайте `data-html2canvas-ignore` усьому, що не має потрапляти у хвилю: наприклад, закріпленим кнопкам і діалогам.
- Картинкам з інших доменів потрібні CORS-заголовки, інакше всередині кільця їх не буде.
- html2canvas підтримує не всі властивості CSS, тому деякі стилі всередині кільця можуть виглядати інакше.
- Без WebGL2 сторінка просто працює без ефекту. Він також вимкнений, якщо в системі увімкнено зменшення руху.

## Як працює хвиля

1. Одразу після кліку html2canvas малює ділянку сторінки навколо цієї точки в текстуру WebGL. Усе, що введено у форму, там теж є.
2. Над цією ж ділянкою зʼявляється canvas.
3. Протягом секунди шейдер перемальовує кільце хвилі з текстури, зсуваючи червоний, зелений і синій на різну відстань. Поза кільцем canvas прозорий.

`DURATION`, `RADIUS` і `THICKNESS` задані на початку `js/shockwave.js`.

Знімок на демо-сторінці займає 0,1–0,2 секунди, і на стільки ж хвиля відстає від кліку; на великих сторінках і слабких пристроях довше.

Виділення тексту мишкою чи подвійним кліком хвилю не запускає. Клік, після якого фокус потрапляє в поле форми, теж.

## Dev-сервер

Потрібні Node.js 26 і Yarn. Якщо у вас nvm, перемкніться на потрібну версію Node.js у папці проєкту:

```sh
nvm use
```

Один раз встановіть залежності:

```sh
yarn install
```

Потім запускайте:

```sh
yarn dev
```

Відкриється `http://localhost:5500`, і сторінка перезавантажуватиметься щоразу, коли ви зберігаєте файл.

## Інший колір демо

В `index.html` замініть `css/default.css` на іншу тему: `black`, `cyan`, `green`, `indigo`, `orange`, `pink`, `purple`, `red` або `teal`. Те саме зробіть у `404.html`.

## Публікація

Один раз: на GitHub відкрийте Settings → Pages → *Deploy from a branch* → `main` → `/ (root)` → Save.

Далі кожен push у `main` оновлює сайт приблизно за хвилину.

Якщо перейменуєте репозиторій або додасте власний домен, замініть `/shockwave-click-effect/` у `404.html` на `/<репозиторій>/` або `/`.
