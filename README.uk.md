[English](README.md) · **Українська**

# Shockwave

Лендинг, на якому кожен клік пускає сторінкою ударну хвилю: вона викривлює вміст і розшаровує його кольори.

Чисті HTML, CSS і JavaScript без збирання, на основі [github-pages-starter](https://github.com/VAKHULA/github-pages-starter). Yarn потрібен лише для локального dev-сервера.

**Превʼю:** https://vakhula.github.io/shockwave/

<p align="center">
  <a href="https://vakhula.github.io/shockwave/">
    <img src="wave.webp" alt="Shockwave: кліки пускають лендингом хвилі, які викривлюють його й розшаровують кольори. Відкрити живу версію" width="100%">
  </a>
</p>

```
index.html        головна сторінка
404.html          сторінка «не знайдено»
css/default.css   тема (Bootstrap 4); інші кольори лежать поруч
css/custom.css    стилі поверх теми
js/shockwave.js   хвиля
js/scripts.js     вікно з відео і кнопка «вгору»
img/              картинки
wave.webp         зациклена анімація для цього README
preview.jpg       картинка для превʼю посилань
package.json      dev-сервер (five-server)
.nvmrc            версія Node.js (26)
.nojekyll         каже GitHub публікувати файли як є
```

## Як працює хвиля

1. Коли сторінка завантажилась, [html2canvas](https://html2canvas.hertzen.com/) малює її в текстуру WebGL.
2. Після кліку над цією точкою зʼявляється невеликий canvas.
3. Протягом секунди шейдер перемальовує кільце хвилі з текстури, зсуваючи червоний, зелений і синій на різну відстань. Поза кільцем canvas прозорий.

`DURATION`, `RADIUS` і `THICKNESS` задані на початку `js/shockwave.js`.

Текстура є знімком: вона оновлюється, коли змінюється ширина вікна, але не коли змінюється вміст. Наприклад, введеного у форму тексту всередині кільця не видно.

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

## Інший колір

В `index.html` замініть `css/default.css` на іншу тему: `black`, `cyan`, `green`, `indigo`, `orange`, `pink`, `purple`, `red` або `teal`. Те саме зробіть у `404.html`.

## Публікація

Один раз: на GitHub відкрийте Settings → Pages → *Deploy from a branch* → `main` → `/ (root)` → Save.

Далі кожен push у `main` оновлює сайт приблизно за хвилину.

Якщо перейменуєте репозиторій або додасте власний домен, замініть `/shockwave/` у `404.html` на `/<репозиторій>/` або `/`.
