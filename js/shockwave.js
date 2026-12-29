// Shockwave: a ripple that spreads over the page from every click.
//
// On a click, html2canvas draws the piece of the page around that point into a texture.
// A WebGL canvas is then placed over the same piece and redraws it, distorted.

const DURATION = 1; // seconds
const RADIUS = 260; // how far the wave travels (px)
const MAX_RADIUS = 0.4; // the same, but as a share of the window width: the limit on narrow screens
const THICKNESS = 0.2; // half the width of the ring, as a share of the radius
const FIELDS = ":read-write, [readonly], select"; // where a click is made to type or choose, not to play
const DRAG = 5; // a mouse that moves further than this (px) while pressed is dragging, not clicking

const vertexShader = `#version 300 es
uniform vec2 uSize;
out vec2 vPosition;

void main() {
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  vPosition = corner * uSize;
  gl_Position = vec4(corner.x * 2.0 - 1.0, 1.0 - corner.y * 2.0, 0.0, 1.0);
}`;

// All distances are in CSS pixels, all positions are counted from the top left of the canvas
const fragmentShader = `#version 300 es
precision highp float;

uniform sampler2D uTexture; // the piece of the page under the canvas
uniform vec2 uSize;
uniform vec2 uMouse;
uniform float uTime;
uniform float uRadius;
in vec2 vPosition;
out vec4 fragColor;

float getOffsetStrength(float t, vec2 dir) {
  // SDF of a circle. For other shapes see https://iquilezles.org/articles/distfunctions2d/
  float d = length(dir) - t * uRadius;
  d *= 1.0 - smoothstep(0.0, uRadius * ${THICKNESS.toFixed(4)}, abs(d)); // Mask the ripple
  d *= smoothstep(0.0, 0.05, t); // Smooth intro
  d *= 1.0 - smoothstep(0.5, 1.0, t); // Smooth outro
  return d;
}

void main() {
  vec2 dir = uMouse - vPosition;
  float tOffset = 0.05 * sin(uTime * 3.14);
  float rD = getOffsetStrength(uTime + tOffset, dir);
  float gD = getOffsetStrength(uTime, dir);
  float bD = getOffsetStrength(uTime - tOffset, dir);

  // Outside the ring the page itself shows through. The canvas uses premultiplied
  // alpha, so "transparent" has to be all zeros: any colour would be added to the page.
  if (rD == 0.0 && gD == 0.0 && bD == 0.0) {
    fragColor = vec4(0.0);
    return;
  }

  dir /= max(length(dir), 1e-6);
  float r = texture(uTexture, (vPosition + dir * rD) / uSize).r;
  float g = texture(uTexture, (vPosition + dir * gD) / uSize).g;
  float b = texture(uTexture, (vPosition + dir * bD) / uSize).b;
  float shading = gD / uRadius * 0.4; // The same brightness for any radius
  fragColor = vec4(vec3(r, g, b) + shading, 1.0);
}`;

const canvas = document.createElement("canvas");
const gl = canvas.getContext("webgl2");

function createProgram() {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertexShader],
    [gl.FRAGMENT_SHADER, fragmentShader],
  ]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(shader));
    }
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  return program;
}

// html2canvas draws a copy of the page and gets some of it wrong. This remembers the originals
// while they still match the copy, and returns a function that corrects the copy.
function prepareFixes() {
  const find = (root, selector) =>
    [...root.querySelectorAll(selector)].filter((el) => !el.closest("[data-html2canvas-ignore]"));
  const fieldSelector = "input, select, textarea";
  const fields = find(document, fieldSelector);

  return (copy) => {
    find(copy, fieldSelector).forEach((field, i) => fixField(field, fields[i]));

    // An <svg> becomes a picture together with its style attribute, where all its styles are.
    // There the margin pushes the drawing out of the picture, and the opacity and the transform
    // are applied twice, so move them to a stylesheet. The size is final: do not shrink it again.
    const { sheet } = copy.head.appendChild(copy.createElement("style"));
    copy.querySelectorAll("svg:not(svg svg)").forEach((svg, i) => {
      const { margin, opacity, transform } = copy.defaultView.getComputedStyle(svg);
      sheet.insertRule(`[data-wave-svg="${i}"] {
        margin: ${margin} !important;
        opacity: ${opacity} !important;
        transform: ${transform} !important;
        flex: none !important;
      }`);
      svg.setAttribute("data-wave-svg", i);
      for (const name of ["margin", "margin-inline", "margin-block", "opacity", "transform"]) {
        svg.style.removeProperty(name);
      }
    });

    // The background of an inline-flex or inline-block element is drawn over its children,
    // unless it is positioned
    for (const el of copy.body.querySelectorAll(":not(svg *):has(> *)")) {
      const { display, position } = copy.defaultView.getComputedStyle(el);
      if (display.startsWith("inline-") && position === "static") {
        Object.assign(el.style, { position: "relative", inset: "auto" });
      }
    }
  };
}

// The copy does not know which field is in focus, and a <textarea> is drawn as a single line
function fixField(field, original) {
  const style = getComputedStyle(original);
  let target = field;
  if (field.matches("textarea")) {
    target = field.ownerDocument.createElement("div");
    for (const name of style) target.style.setProperty(name, style.getPropertyValue(name));
    target.style.whiteSpace = "pre-wrap";
    target.style.overflow = "hidden";
    target.textContent = original.value || original.placeholder;
    field.replaceWith(target);
    target.scrollTop = original.scrollTop;
  }
  const { borderColor, boxShadow, backgroundColor } = style;
  Object.assign(target.style, { transition: "none", borderColor, boxShadow, backgroundColor });
  if (original.placeholder && !original.value) {
    target.style.color = getComputedStyle(original, "::placeholder").color;
  }
}

function start() {
  const program = createProgram();
  gl.useProgram(program);
  const uniform = (name) => gl.getUniformLocation(program, name);
  const uSize = uniform("uSize");
  const uMouse = uniform("uMouse");
  const uTime = uniform("uTime");
  const uRadius = uniform("uRadius");

  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  canvas.hidden = true;
  document.getElementById("canvas-wrapper").append(canvas);

  let frame = 0;
  let capturing = false;
  let next = null; // the latest click made during a capture

  // x and y are counted from the top left of <body>, so scrolling does not change them
  async function ripple(x, y) {
    if (capturing) {
      next = [x, y];
      return;
    }

    // The square the wave can reach, without the parts outside the page
    const page = document.body.getBoundingClientRect();
    const radius = Math.min(RADIUS, window.innerWidth * MAX_RADIUS);
    const reach = Math.ceil(radius * (1 + THICKNESS));
    const left = Math.max(0, Math.round(x) - reach);
    const top = Math.max(0, Math.round(y) - reach);
    const width = Math.min(Math.floor(page.width), Math.round(x) + reach) - left;
    const height = Math.min(Math.floor(page.height), Math.round(y) + reach) - top;
    if (width <= 0 || height <= 0) return;

    capturing = true;
    try {
      const image = await html2canvas(document.body, {
        x: left + page.left + window.scrollX,
        y: top + page.top + window.scrollY,
        width,
        height,
        scale: window.devicePixelRatio,
        useCORS: true,
        logging: false,
        windowWidth: document.documentElement.clientWidth,
        scrollX: 0,
        scrollY: 0,
        onclone: prepareFixes(),
      });
      canvas.width = image.width;
      canvas.height = image.height;
      canvas.style.cssText = `left: ${left}px; top: ${top}px; width: ${width}px; height: ${height}px`;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      gl.uniform2f(uSize, width, height);
      gl.uniform2f(uMouse, x - left, y - top);
      gl.uniform1f(uRadius, radius);
      play();
    } finally {
      capturing = false;
    }

    if (next) {
      const click = next;
      next = null;
      ripple(...click);
    }
  }

  function play() {
    const startTime = performance.now();
    const draw = () => {
      const time = (performance.now() - startTime) / 1000;
      canvas.hidden = time >= DURATION;
      if (canvas.hidden) return;
      gl.uniform1f(uTime, time);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      frame = requestAnimationFrame(draw);
    };
    cancelAnimationFrame(frame);
    draw();
  }

  // The browser also sends a click after text is selected, by dragging or with a double click
  let press = null;
  window.addEventListener(
    "pointerdown",
    ({ clientX, clientY, pointerType }) => {
      press = { clientX, clientY, pointerType, selection: String(getSelection()) };
    },
    true,
  );

  function isSelecting(event) {
    if (!press) return false;
    const distance = Math.hypot(event.clientX - press.clientX, event.clientY - press.clientY);
    if (press.pointerType !== "touch" && distance > DRAG) return true;
    const selection = String(getSelection());
    return selection !== "" && selection !== press.selection;
  }

  // A click into a field, on its <label>, or on a button that moves the focus into a field
  let focusMoved = false; // since the last press of a mouse button, a finger or a key
  window.addEventListener("pointerdown", () => (focusMoved = false), true);
  window.addEventListener("keydown", () => (focusMoved = false), true);
  window.addEventListener("focusin", () => (focusMoved = true), true);

  function isEnteringField(target) {
    const field = document.activeElement;
    if (!field?.matches(FIELDS)) return false;
    return focusMoved || field.contains(target) || target.closest("label")?.control === field;
  }

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let timer = 0;

  window.addEventListener("click", (event) => {
    if (reducedMotion.matches) return;
    let { clientX, clientY } = event;
    if (event.detail === 0) {
      // A click from the keyboard has no coordinates: start from the middle of the element
      const { left, top, width, height } = event.target.getBoundingClientRect();
      clientX = left + width / 2;
      clientY = top + height / 2;
    } else if (isSelecting(event)) {
      return;
    }
    // A <label> moves the focus and sends a second click right after this one: wait for both
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (isEnteringField(event.target)) return;
      const page = document.body.getBoundingClientRect();
      ripple(clientX - page.left, clientY - page.top);
    });
  });
}

if (gl) window.addEventListener("load", start);
