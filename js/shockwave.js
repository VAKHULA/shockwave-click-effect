// Shockwave: a ripple that spreads over the page from every click.
//
// html2canvas draws the page into a texture once. On a click, a small WebGL canvas
// is placed over that point and redraws the piece of the page under it, distorted.

const DURATION = 1; // seconds
const RADIUS = 260; // how far the wave travels (px)
const MAX_RADIUS = 0.4; // the same, but as a share of the window width: the limit on narrow screens
const THICKNESS = 0.2; // half the width of the ring, as a share of the radius

const vertexShader = `#version 300 es
uniform vec4 uRect; // the canvas on the page: left, top, width, height (px)
uniform vec2 uPage; // page size (px)
out vec2 vUv; // position on the page, from 0,0 (top left) to 1,1

void main() {
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  vUv = (uRect.xy + corner * uRect.zw) / uPage;
  gl_Position = vec4(corner.x * 2.0 - 1.0, 1.0 - corner.y * 2.0, 0.0, 1.0);
}`;

const fragmentShader = `#version 300 es
precision highp float;

uniform sampler2D uTexture;
uniform vec2 uPage;
uniform vec2 uMouse;
uniform float uTime;
uniform float uRadius; // as a share of the page height, like all distances below
in vec2 vUv;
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
  vec2 aspect = vec2(uPage.x / uPage.y, 1.0);
  vec2 dir = (uMouse - vUv) * aspect;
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

  dir /= max(length(dir), 1e-6) * aspect; // Back to page coordinates: the same shift on every side
  float r = texture(uTexture, vUv + dir * rD).r;
  float g = texture(uTexture, vUv + dir * gD).g;
  float b = texture(uTexture, vUv + dir * bD).b;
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

function start() {
  const program = createProgram();
  gl.useProgram(program);
  const uniform = (name) => gl.getUniformLocation(program, name);
  const uRect = uniform("uRect");
  const uPage = uniform("uPage");
  const uMouse = uniform("uMouse");
  const uTime = uniform("uTime");
  const uRadius = uniform("uRadius");

  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  canvas.hidden = true;
  document.getElementById("canvas-wrapper").append(canvas);

  let page = null; // size of the captured page (px); null until the first capture
  let frame = 0;
  let captureId = 0;

  async function capture() {
    const id = ++captureId;
    const { offsetWidth, offsetHeight } = document.body;
    const maxSize = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    const scale = Math.min(devicePixelRatio, 2, maxSize / offsetWidth, maxSize / offsetHeight);
    const image = await html2canvas(document.body, {
      scale,
      useCORS: true,
      logging: false,
      windowWidth: document.documentElement.clientWidth,
      scrollX: 0,
      scrollY: 0,
    });
    if (id !== captureId) return; // The width has changed since: this is the old layout
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    page = { width: image.width / scale, height: image.height / scale };
  }

  function play(x, y) {
    const radius = Math.min(RADIUS, window.innerWidth * MAX_RADIUS);
    const half = Math.ceil(radius * (1 + THICKNESS)); // the canvas also fits the ring's outer edge
    const size = half * 2;
    const left = Math.round(x) - half;
    const top = Math.round(y) - half;

    canvas.width = canvas.height = Math.round(size * devicePixelRatio);
    canvas.style.cssText = `left: ${left}px; top: ${top}px; width: ${size}px; height: ${size}px`;
    canvas.hidden = false;

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform4f(uRect, left, top, size, size);
    gl.uniform2f(uPage, page.width, page.height);
    gl.uniform2f(uMouse, x / page.width, y / page.height);
    gl.uniform1f(uRadius, radius / page.height);

    const startTime = performance.now();
    const draw = () => {
      const time = (performance.now() - startTime) / 1000;
      if (time >= DURATION) {
        canvas.hidden = true;
        return;
      }
      gl.uniform1f(uTime, time);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      frame = requestAnimationFrame(draw);
    };
    cancelAnimationFrame(frame);
    draw();
  }

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  window.addEventListener("click", (event) => {
    if (!page || reducedMotion.matches) return;
    if (event.detail > 0) {
      play(event.pageX, event.pageY);
    } else {
      // A click from the keyboard has no coordinates: start from the middle of the element
      const { left, top, width, height } = event.target.getBoundingClientRect();
      play(left + width / 2 + window.scrollX, top + height / 2 + window.scrollY);
    }
  });

  // The layout depends on the width only: on phones the height changes on every scroll
  let width = window.innerWidth;
  let timer = 0;
  window.addEventListener("resize", () => {
    if (window.innerWidth === width) return;
    width = window.innerWidth;
    page = null;
    captureId++; // Drop the capture that is still running, if any
    clearTimeout(timer);
    timer = setTimeout(capture, 300);
  });

  document.fonts.ready.then(capture);
}

if (gl) window.addEventListener("load", start);
