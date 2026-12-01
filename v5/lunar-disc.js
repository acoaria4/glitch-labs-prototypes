const surfaceURL = new URL('./assets/lunar-surface.webp', import.meta.url);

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

export function mountLunarDisc(element) {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'display:block;width:100%;height:100%;border-radius:inherit';
  const image = new Image();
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
    const nearest = Math.round(progress * 8) % 8;
    if (nearest !== poster) {
      poster = nearest;
      element.style.backgroundPosition = (nearest % 4) * 100 / 3 + '% ' + Math.floor(nearest / 4) * 100 + '%';
    }
    paint?.(progress);
  }

  function resize() {
    if (!paint) return;
    const size = Math.min(image.naturalWidth, Math.max(1, Math.round(element.clientWidth * Math.min(devicePixelRatio, 2))));
    if (size !== canvas.width || size !== canvas.height) {
      canvas.width = canvas.height = size;
      gl.viewport(0, 0, size, size);
    }
    paint(progress);
  }

  const observer = new ResizeObserver(resize);
  function initialize() {
    if (destroyed) return;
    gl = canvas.getContext('webgl', { alpha: false, depth: false, stencil: false, antialias: false, powerPreference: 'low-power' });
    if (!gl) return;
    paint = createPainter(gl, image);
    if (!paint) return;
    element.append(canvas);
    resize();
    observer.observe(element);
  }
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    paint = null;
    canvas.remove();
  });
  canvas.addEventListener('webglcontextrestored', initialize);
  image.onload = initialize;
  image.src = surfaceURL.href;
  draw(0);

  return {
    draw,
    destroy() {
      destroyed = true;
      image.onload = null;
      observer.disconnect();
      canvas.removeEventListener('webglcontextrestored', initialize);
      canvas.remove();
      paint = null;
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
      gl = null;
    },
  };
}
