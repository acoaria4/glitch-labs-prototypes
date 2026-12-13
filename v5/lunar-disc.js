const surfaceURL = new URL('./assets/lunar-surface.webp', import.meta.url);

async function loadSurface(signal) {
  // Decode off the main thread. Uploading the decoded frame directly avoids
  // a second WebP decode just as a phone starts scrolling past the cover.
  if (globalThis.ImageDecoder && await ImageDecoder.isTypeSupported('image/webp')) {
    const response = await fetch(surfaceURL, { priority: 'low', signal });
    if (!response.ok) throw new Error('Lunar surface unavailable');
    const decoder = new ImageDecoder({ data: response.body, type: 'image/webp', colorSpaceConversion: 'none' });
    try {
      return (await decoder.decode()).image;
    } finally {
      decoder.close();
    }
  }
  // Use the file URL directly. WebKit can invalidate the temporary blob URL
  // inside createImageBitmap(blob) if a reader leaves during decoding.
  const image = new Image();
  image.decoding = 'async';
  image.fetchPriority = 'low';
  const cancel = () => image.removeAttribute('src');
  signal.addEventListener('abort', cancel, { once: true });
  image.src = surfaceURL.href;
  try {
    await image.decode();
  } finally {
    signal.removeEventListener('abort', cancel);
  }
  return image;
}

const vertex = `
  attribute vec2 position;
  varying vec2 uv;
  void main() {
    uv = vec2(position.x, -position.y) * .5 + .5;
    gl_Position = vec4(position, 0., 1.);
  }
`;

const fragment = `
  #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
  #else
    precision mediump float;
  #endif
  varying vec2 uv;
  uniform sampler2D surface;
  uniform vec2 sunlight;

  void main() {
    // R holds LROC reflectance. G and B store the east and camera-facing
    // components of the surface normal, including relief from the LOLA map.
    vec3 sampleValue = texture2D(surface, uv).rgb;
    float albedo = sampleValue.r * 1.4;
    vec2 normal = sampleValue.gb * 2. - 1.;
    vec2 xy = uv * 2. - 1.;
    float depth = sqrt(max(0., 1. - dot(xy, xy)));

    float horizon = dot(vec2(xy.x, depth), sunlight);
    float direct = max(0., dot(normal, sunlight)) * smoothstep(-.014, .014, horizon);
    float scatter = 2. * direct / (max(normal.y, 0.) + direct + .006);
    float illumination = .18 * direct + .82 * pow(scatter, .82);
    float earthshine = (8. + albedo * 20.) * (.8 + .2 * depth);
    vec3 light = earthshine * vec3(1.025, .98, 1.015)
               + albedo * 208. * illumination * vec3(1.12, 1.04, .92);
    gl_FragColor = vec4(light / 255., 1.);
  }
`;

function createPainter(gl, image) {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);
  const triangle = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, triangle);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'position');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
  if (gl.getError() !== gl.NO_ERROR) {
    gl.deleteTexture(texture);
    gl.deleteBuffer(triangle);
    gl.deleteProgram(program);
    return null;
  }

  const sunlight = gl.getUniformLocation(program, 'sunlight');
  return progress => {
    const angle = progress * Math.PI * 2;
    gl.uniform2f(sunlight, Math.sin(angle), -Math.cos(angle));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

// Software rendering uses the same packed surface and lighting as the shader.
// Cache the sphere geometry and scattering curve so scrubbing needs no new images.
function createSoftwarePainter(canvas, image) {
  const ctx = canvas.getContext('2d', { alpha: false, willReadFrequently: true });
  if (!ctx) return null;
  const scattering = Float32Array.from({ length: 1025 }, (_, i) => .82 * (i / 512) ** .82);
  let size = 0, source, output, depth, earthshine;
  return progress => {
    if (canvas.width !== size) {
      size = canvas.width;
      ctx.drawImage(image, 0, 0, size, size);
      source = ctx.getImageData(0, 0, size, size).data;
      output = ctx.createImageData(size, size);
      depth = new Float32Array(size * size);
      earthshine = new Float32Array(size * size);
      for (let y = 0, index = 0; y < size; y++) {
        const ny = (2 * y + 1) / size - 1;
        for (let x = 0; x < size; x++, index++) {
          const nx = (2 * x + 1) / size - 1;
          depth[index] = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
          earthshine[index] = (8 + source[index * 4] * (28 / 255)) * (.8 + .2 * depth[index]);
          output.data[index * 4 + 3] = 255;
        }
      }
    }
    const lightX = Math.sin(progress * 2 * Math.PI);
    const lightZ = -Math.cos(progress * 2 * Math.PI);
    const stepX = lightX * 2 / size;
    const pixels = output.data;
    for (let y = 0, index = 0; y < size; y++) {
      let horizontal = -lightX + stepX * .5;
      for (let x = 0; x < size; x++, index++, horizontal += stepX) {
        const offset = index * 4;
        const horizon = horizontal + depth[index] * lightZ;
        let reflected = 0;
        if (horizon > -.014) {
          const slopeZ = source[offset + 2] * (2 / 255) - 1;
          let direct = Math.max(0, (source[offset + 1] * (2 / 255) - 1) * lightX + slopeZ * lightZ);
          if (horizon < .014) {
            const t = (horizon + .014) / .028;
            direct *= t * t * (3 - 2 * t);
          }
          const scatter = Math.round(1024 * direct / (Math.max(0, slopeZ) + direct + .006));
          reflected = source[offset] * (1.4 * 208 / 255) * (.18 * direct + scattering[scatter]);
        }
        const dim = earthshine[index];
        pixels[offset] = dim * 1.025 + reflected * 1.12;
        pixels[offset + 1] = dim * .98 + reflected * 1.04;
        pixels[offset + 2] = dim * 1.015 + reflected * .92;
      }
    }
    ctx.putImageData(output, 0, 0);
  };
}

function makeCanvas() {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'display:block;width:100%;height:100%;border-radius:inherit';
  return canvas;
}

export function mountLunarDisc(element) {
  const gpuCanvas = makeCanvas();
  let image;
  let request;
  let nearby = false;
  let canvas;
  let gl;
  let paint;
  let progress = 0;
  let poster = -1;
  let destroyed = false;

  function draw(value) {
    if (destroyed) return;
    const next = Math.min(1, Math.max(0, value));
    if (poster !== -1 && next === progress) return;
    progress = next;
    if (paint) {
      if (nearby) paint(progress);
    } else {
      const nearest = Math.round(progress * 8) % 8;
      if (nearest !== poster) {
        poster = nearest;
        element.style.backgroundPosition = (nearest % 4) * 100 / 3 + '% ' + Math.floor(nearest / 4) * 100 + '%';
      }
    }
  }

  function resize(force = false) {
    if (!paint || !nearby) return;
    const gpu = canvas === gpuCanvas;
    // On CPU, bound the work to 65k pixels even on a high-density display.
    const size = gpu ? Math.min(image.displayWidth ?? image.width, Math.round(element.clientWidth * Math.min(devicePixelRatio, 2)))
      : Math.min(256, Math.round(element.clientWidth * devicePixelRatio));
    if (!size) return;
    if (size !== canvas.width || size !== canvas.height) canvas.width = canvas.height = size;
    else if (!force) return;
    if (gpu) gl.viewport(0, 0, size, size);
    paint(progress);
  }

  const observer = new ResizeObserver(() => resize());
  function usePainter(nextCanvas, nextPaint) {
    if (!nextPaint) return false;
    canvas = nextCanvas;
    paint = nextPaint;
    element.replaceChildren(canvas);
    resize(true);
    observer.observe(element);
    return true;
  }
  function useSoftware() {
    const fallback = makeCanvas();
    if (!usePainter(fallback, createSoftwarePainter(fallback, image))) {
      poster = -1;
      draw(progress);
    }
  }
  function initialize() {
    if (destroyed) return;
    // Each tap may be the last draw for a long time. Keep that frame available
    // for composition so WebKit shows the same phase as the readout.
    gl = gpuCanvas.getContext('webgl', {
      alpha: false, depth: false, stencil: false, antialias: false,
      preserveDrawingBuffer: true, powerPreference: 'low-power',
    });
    if (!gl || !usePainter(gpuCanvas, createPainter(gl, image))) useSoftware();
  }
  gpuCanvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    if (destroyed) return;
    paint = null;
    gpuCanvas.remove();
    useSoftware();
  });
  gpuCanvas.addEventListener('webglcontextrestored', initialize);
  // Let the cover and phase atlas load first. Prepare the surface while the
  // reader is on the hero, even on a phone where the copy precedes the disc.
  function prepare() {
    if (request || destroyed || !nearby) return;
    request = new AbortController();
    loadSurface(request.signal).then(surface => {
      if (destroyed) return surface.close?.();
      image = surface;
      if (nearby) initialize();
    }, () => {}); // The eight atlas phases remain usable offline.
  }
  const approach = new IntersectionObserver(entries => {
    nearby = entries[entries.length - 1].isIntersecting;
    if (destroyed || !nearby) return;
    if (paint) resize(true);
    else if (image) initialize();
    else if (document.readyState === 'complete') prepare();
  }, { rootMargin: navigator.connection?.saveData ? '0px' : '480px 0px' });
  if (document.readyState !== 'complete') window.addEventListener('load', prepare, { once: true });
  approach.observe(element);
  draw(0);

  return {
    draw,
    destroy() {
      destroyed = true;
      window.removeEventListener('load', prepare);
      request?.abort();
      image?.close?.();
      approach.disconnect();
      observer.disconnect();
      gpuCanvas.removeEventListener('webglcontextrestored', initialize);
      canvas?.remove();
      paint = null;
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
      gl = null;
    },
  };
}
