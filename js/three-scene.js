import * as THREE from "three";

setTimeout(async () => {
  const W = window.innerWidth;
  const H = document.body.offsetHeight;
  // 5311px 5235px
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const renderer = new THREE.WebGLRenderer({ antialias: true });

  renderer.setSize(W, H);
  renderer.setPixelRatio(window.devicePixelRatio);

  const canvas = renderer.domElement;
  canvas.style.display = "block";
  canvas.style.position = "absolute";
  canvas.style.top = "0";
  canvas.style.left = "0";
  canvas.style.width = `${W}px`;
  canvas.style.height = `${H}px`;
  canvas.style.pointerEvents = "none";
  canvas.style.zIndex = "9999";
  canvas.style.opacity = "1";
  document.getElementById("canvas-wrapper").appendChild(canvas);

  const vertexShader = `
    varying vec2 vUv;

    void main() {
      vUv = uv;
      gl_Position = vec4(position.xy, 0.0, 1.0);
    }
  `;

  const fragmentShader = `
    varying vec2 vUv;
    uniform sampler2D uTexture;
    uniform float uTime;
    uniform float uAspect;
    uniform vec2 uMouse;

    const float maxRadius = 0.05;

    // SDF from https://iquilezles.org/articles/distfunctions2d/
    float sdBox(vec2 p, vec2 b) {
        vec2 d = abs(p)-b;
        return length(max(d,0.0)) + min(max(d.x,d.y),0.0);
    }

    float getOffsetStrength(float t, vec2 dir) {
      float d = length(dir * vec2(uAspect, 1.0)) - t * maxRadius; // SDF of circle
      // Doesn't have to be a circle!!
      // float d = sdBox(dir * vec2(uAspect, 1.0), vec2(t * maxRadius));
      d *= 1. - smoothstep(0., 0.01, abs(d)); // Mask the ripple
      d *= smoothstep(0., 0.05, t); // Smooth intro
      d *= 1. - smoothstep(0.5, 1., t); // Smooth outro
      return d;
    }

    void main() {

vec2 dir = uMouse - vUv;
  float tOffset = 0.05 * sin(uTime * 3.14);
  float rD = getOffsetStrength(uTime + tOffset, dir);
  float gD = getOffsetStrength(uTime, dir);
  float bD = getOffsetStrength(uTime - tOffset, dir);
  
  dir = normalize(dir);
  
  float r = texture(uTexture, vUv + dir * rD).r;
  float g = texture(uTexture, vUv + dir * gD).g;
  float b = texture(uTexture, vUv + dir * bD).b;
  
  float shading = gD * 8.;
  vec3 originalColour = texture(uTexture, vUv).rgb;
  vec3 colour = vec3(r, g, b);
  colour.rgb += shading;

  if (colour.x == originalColour.x) {
    gl_FragColor = vec4(originalColour, 0.0);
  } else {
    gl_FragColor = vec4(colour, 1.0);
  }
    }
  `;

  const texture = new THREE.Texture();
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;

  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      uTexture: { value: texture },
      uTime: { value: 0 },
      uAspect: { value: W / H },
      uMouse: { value: new THREE.Vector2(0.5, 0.5) },
    },
  });

  const geometry = new THREE.PlaneGeometry(2, 2);
  const plane = new THREE.Mesh(geometry, material);
  scene.add(plane);

  let startTime = performance.now();

  function animate() {
    requestAnimationFrame(animate);
    material.uniforms.uTime.value = (performance.now() - startTime) / 1000;
    renderer.render(scene, camera);
  }

  const pageCanvas = await html2canvas(document.querySelector("body"), {
    useCORS: true,
    scale: window.devicePixelRatio,
  });
  texture.image = pageCanvas;
  texture.needsUpdate = true;

  animate();

  window.addEventListener("click", (e) => {
    console.log(window.innerWidth);
    material.uniforms.uMouse.value.set(
      e.clientX / window.innerWidth,
      1.0 - (e.clientY + window.scrollY) / H,
    );
    startTime = performance.now();
  });

  window.addEventListener("resize", () => {
    const w = window.innerWidth;
    const h = document.body.offsetHeight;
    renderer.setSize(w, h);
    canvas.style.height = `${h}px`;
    renderer.render(scene, camera);
  });
}, 1000);
