const fabricImage = new URL('./assets/collection-satin.webp', import.meta.url);

const lights = {
  expenses: { x: .27, core: [.72, .38, .15], edge: [.35, .24, .16] },
  aura: { x: .50, core: [.95, .64, .23], edge: [.47, .28, .60] },
  lumen: { x: .73, core: [.79, .26, .46], edge: [.29, .31, .65] },
};

const vertexSource = `
  attribute vec2 position;
  varying vec2 screenUv;
  void main() {
    screenUv = vec2(position.x * 0.5 + 0.5, 0.5 - position.y * 0.5);
    gl_Position = vec4(position, 0.0, 1.0);
  }
`;

const fragmentSource = `
  #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
  #else
    precision mediump float;
  #endif
  varying vec2 screenUv;
  uniform sampler2D cloth;
  uniform vec2 crop;
  uniform vec2 aspect;
  uniform vec2 tilt;
  uniform vec2 origin;
  uniform vec3 core;
  uniform vec3 edge;
  uniform float strength;

  float luminance(vec3 value) {
    return dot(value, vec3(.2126, .7152, .0722));
  }

  void main() {
    vec2 uv = .5 + (screenUv - .5) * crop;
    float relief = luminance(texture2D(cloth, uv).rgb);
    // Highlights mark fold crests. Lift them a few pixels under the pointer
    // while anchoring the silhouette at the edge of the photograph.
    vec2 margin = min(screenUv, 1.0 - screenUv);
    float pin = smoothstep(0.0, .09, min(margin.x, margin.y));
    vec2 bend = tilt * crop * pin * smoothstep(.015, .50, relief) * .004;
    vec3 photo = texture2D(cloth, uv + bend).rgb;
    float lightness = luminance(photo);
    float neighbor = luminance(texture2D(cloth, uv + bend + tilt * crop * .005).rgb);
    float slope = clamp((lightness - neighbor) * 1.6, -.18, .18);
    photo += photo * (1.0 - photo) * slope * pin;
    float reflected = smoothstep(.012, .55, lightness);

    vec2 local = (screenUv - origin) * aspect - tilt * .025;
    local.x += local.y * .25;
    local /= vec2(.24, .17);
    float pool = exp(-dot(local, local));
    vec3 lamp = mix(edge, core, pool) * pool * strength;
    // Tint the reflected light on the fabric; retain its shadow depth and
    // compress the added light as the source approaches white.
    photo += (1.0 - photo) * lamp * reflected * .48;
    gl_FragColor = vec4(photo, 1.0);
  }
`;

function createProgram(gl) {
  const program = gl.createProgram();
  for (const [kind, source] of [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, fragmentSource]]) {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
  gl.deleteProgram(program);
  return null;
}

export function mountFabric(canvas, stage) {
  canvas.style.opacity = '0';
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const hasHover = matchMedia('(any-hover: hover) and (any-pointer: fine)');
  const photo = new Image();
  let gl, locations, imageReady = false, unavailable = false;
  let visible = false, frame = 0, previousTime = 0;
  let activeLight = lights.expenses;
  // Tilt (x/y), light origin (x/y), light intensity.
  const current = [0, 0, .5, .5, 0];
  const target = [...current];

  function initialize() {
    gl = canvas.getContext('webgl', {
      alpha: false, antialias: false, depth: false, stencil: false,
      powerPreference: 'low-power',
    });
    const program = gl && createProgram(gl);
    if (!program) {
      unavailable = true;
      return;
    }
    gl.useProgram(program);
    const names = ['crop', 'aspect', 'tilt', 'origin', 'core', 'edge', 'strength'];
    locations = Object.fromEntries(names.map(name => [name, gl.getUniformLocation(program, name)]));
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, 'position');
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    photo.onload = () => {
      if (unavailable) return;
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, photo);
      imageReady = gl.getError() === gl.NO_ERROR;
      requestRender();
    };
    photo.src = fabricImage.href;
  }

  function render(time) {
    frame = 0;
    const width = stage.clientWidth;
    const height = stage.clientHeight;
    if (!width || !height) return;
    const scale = Math.min(devicePixelRatio || 1, 1.35, 2048 / Math.max(width, height));
    const bufferWidth = Math.max(1, Math.round(width * scale));
    const bufferHeight = Math.max(1, Math.round(height * scale));
    if (canvas.width !== bufferWidth || canvas.height !== bufferHeight) {
      canvas.width = bufferWidth;
      canvas.height = bufferHeight;
      gl.viewport(0, 0, bufferWidth, bufferHeight);
    }
    const dt = previousTime ? Math.min(time - previousTime, 50) : 16;
    const ease = 1 - Math.exp(-dt / 115);
    let settling = false;
    for (let i = 0; i < current.length; i++) {
      const delta = target[i] - current[i];
      if (Math.abs(delta) < .0008) current[i] = target[i];
      else {
        current[i] += delta * ease;
        settling = true;
      }
    }
    const ratio = width / height;
    const imageRatio = photo.naturalWidth / photo.naturalHeight;
    gl.uniform2f(locations.crop, Math.min(1, ratio / imageRatio), Math.min(1, imageRatio / ratio));
    gl.uniform2f(locations.aspect, Math.max(1, ratio), Math.max(1, 1 / ratio));
    gl.uniform2f(locations.tilt, current[0], current[1]);
    gl.uniform2f(locations.origin, current[2], current[3]);
    gl.uniform1f(locations.strength, current[4]);
    gl.uniform3fv(locations.core, activeLight.core);
    gl.uniform3fv(locations.edge, activeLight.edge);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    canvas.style.opacity = '1';
    previousTime = settling ? time : 0;
    if (settling) requestRender();
  }

  function requestRender() {
    if (unavailable || motion.matches || !hasHover.matches || document.hidden || !visible) {
      cancelAnimationFrame(frame);
      frame = previousTime = 0;
      if (motion.matches || !hasHover.matches || unavailable) canvas.style.opacity = '0';
      return;
    }
    if (!gl) initialize();
    if (imageReady && !frame) frame = requestAnimationFrame(render);
  }

  canvas.addEventListener('webglcontextlost', () => {
    unavailable = true;
    requestRender();
  });
  motion.addEventListener('change', requestRender);
  hasHover.addEventListener('change', requestRender);
  document.addEventListener('visibilitychange', requestRender);
  new ResizeObserver(requestRender).observe(stage);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    requestRender();
  }).observe(stage);

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  return {
    preview(appId, position) {
      const light = lights[appId];
      if (light) {
        activeLight = light;
        target[2] = clamp(position?.x ?? light.x, 0, 1);
        target[3] = clamp(position?.y ?? .55, 0, 1);
        if (current[4] === 0) {
          current[2] = target[2];
          current[3] = target[3];
        }
      }
      target[4] = light ? 1 : 0;
      requestRender();
    },
    aim(x, y) {
      target[0] = clamp(x, -1, 1);
      target[1] = clamp(y, -1, 1);
      requestRender();
    },
  };
}
