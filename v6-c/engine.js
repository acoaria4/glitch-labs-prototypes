import { WAVELENGTHS, vertex, programFor, blend, down, finish } from './shaders.js';

import { footOf } from './scenes.js';

const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

// ---------- small vector kit ----------
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
export function basis(from, to) { // columns: right, up, forward
  const f = unit(sub(to, from)), r = unit(cross(f, Math.abs(f[1]) > .999 ? [0, 0, -1] : [0, 1, 0]));
  return [r, cross(r, f), f];
}

// ---------- optics ----------
// Wavelengths from deep red to violet, spaced evenly by how far they bend, and
// weighted by their share of white light.
const lambda = Array.from({ length: WAVELENGTHS }, (_, i) => 1 / Math.sqrt(1 / 690 ** 2 + (i / (WAVELENGTHS - 1)) * (1 / 405 ** 2 - 1 / 690 ** 2)));
export const glassIndex = nm => 1.385 + 38000 / (nm * nm); // more dispersive than real glass, so the colours separate on a small table
const spectrum = (() => {
  const g = (x, m, a, b) => Math.exp(-.5 * ((x - m) / (x < m ? a : b)) ** 2);
  const rgb = lambda.map(l => {
    const X = 1.056 * g(l, 599.8, 37.9, 31) + .362 * g(l, 442, 16, 26.7) - .065 * g(l, 501.1, 20.4, 26.2);
    const Y = .821 * g(l, 568.8, 46.9, 40.5) + .286 * g(l, 530.9, 16.3, 31.1);
    const Z = 1.217 * g(l, 437, 11.8, 36) + .681 * g(l, 459, 26, 13.8);
    return [3.2406 * X - 1.5372 * Y - .4986 * Z, -.9689 * X + 1.8758 * Y + .0415 * Z, .0557 * X - .204 * Y + 1.057 * Z].map(v => Math.max(v, 0) * l ** 3); // l³: each step covers a narrower band towards violet
  });
  const sum = [0, 1, 2].map(c => rgb.reduce((t, v) => t + v[c], 0));
  return rgb.map(v => v.map((x, c) => x / sum[c]));
})();

function refract2(d, n, eta) { // n faces the incoming ray
  const c = -(d[0] * n[0] + d[1] * n[1]), k = 1 - eta * eta * (1 - c * c);
  if (k < 0) return null;
  const m = eta * c - Math.sqrt(k), out = [eta * d[0] + m * n[0], eta * d[1] + m * n[1]], l = Math.hypot(...out);
  return { d: [out[0] / l, out[1] / l], ci: c, ct: Math.sqrt(k) };
}
const passes = (ci, ct, n) => { // unpolarised Fresnel transmission
  const s = (ci - n * ct) / (ci + n * ct), p = (n * ci - ct) / (n * ci + ct);
  return 1 - (s * s + p * p) / 2;
};
// The prism stands upright, so light keeps its slope and only its bearing changes.
// A slanting ray behaves like a flat one in slightly denser glass.
export function traceBeams(lamp, prism) {
  const dx = prism.pos[0] - lamp[0], dz = prism.pos[2] - lamp[2], flat = Math.hypot(dx, dz) || 1e-3;
  const d0 = [dx / flat, dz / flat], tan = Math.max(.02, (lamp[1] - prism.h * .5) / flat), sin = tan / Math.hypot(1, tan), cos = Math.sqrt(1 - sin * sin);
  const normals = [0, 1, 2].map(i => { const a = prism.turn + i * TAU / 3; return [Math.cos(a), Math.sin(a)]; });
  const beam = new Float32Array(WAVELENGTHS * 16), faces = new Float32Array(8);
  let pairs = 0; const exits = [];
  for (let i = 0; i < 3; i++) {
    if (d0[0] * normals[i][0] + d0[1] * normals[i][1] > -.04) continue;
    for (let j = 0; j < 3; j++) {
      if (j === i || pairs === 4) continue;
      let any = false; const out = [];
      lambda.forEach((nm, k) => {
        const n = glassIndex(nm), effective = Math.sqrt(n * n - sin * sin) / cos;
        const a = refract2(d0, normals[i], 1 / effective);
        if (!a || a.d[0] * normals[j][0] + a.d[1] * normals[j][1] < .02) return;
        const b = refract2(a.d, normals[j].map(v => -v), effective);
        if (!b) return;
        const through = passes(a.ci, a.ct, effective) * passes(b.ci, b.ct, 1 / effective); any = true;
        beam.set([...a.d, ...b.d.map(v => v * through)], (pairs * WAVELENGTHS + k) * 4);
        // where the ray through the middle of the prism comes out, relative to its axis
        const from = d0.map(v => v * prism.a / (d0[0] * normals[i][0] + d0[1] * normals[i][1]));
        const run = (prism.a - from[0] * normals[j][0] - from[1] * normals[j][1]) / (a.d[0] * normals[j][0] + a.d[1] * normals[j][1]);
        out[k] = { d: b.d, at: from.map((v, c) => v + a.d[c] * run) };
      });
      if (any) { faces.set([i, j], pairs * 2); exits.push({ i, j, out }); pairs++; }
    }
  }
  if (prism.lock > .5 && pairs > 1) { // on the optics bench only the strongest way through counts, so there is always one clear spectrum
    const weight = k => { let w = 0; for (let i = 0; i < WAVELENGTHS; i++) w += Math.hypot(beam[(k * WAVELENGTHS + i) * 4 + 2], beam[(k * WAVELENGTHS + i) * 4 + 3]); return w; };
    const reach = k => { // how much of the glass the middle ray has to spare on the face it enters and the one it leaves by
      const e = exits[k], o = e.out.find(Boolean), f = normals[e.i], g = normals[e.j], from = d0.map(v => v * prism.a / (d0[0] * f[0] + d0[1] * f[1]));
      return Math.max(Math.abs(from[1] * f[0] - from[0] * f[1]), Math.abs(o.at[1] * g[0] - o.at[0] * g[1])) < prism.a * 1.74 ? 1 : 0; };
    let best = 0; for (let k = 1; k < pairs; k++) if (reach(k) * 100 + weight(k) > reach(best) * 100 + weight(best)) best = k;
    beam.copyWithin(0, best * WAVELENGTHS * 4, (best + 1) * WAVELENGTHS * 4); faces.copyWithin(0, best * 2, best * 2 + 2); exits.splice(0, exits.length, exits[best]); pairs = 1;
  }
  const mid = glassIndex(560);
  return { normals, beam, faces, pairs, exits, dir: [d0[0], d0[1], tan, (sin / mid) / Math.sqrt(1 - (sin / mid) ** 2)] };
}

// ---------- drawn textures ----------
function distance(mask, w, h) { // exact Euclidean distance transform (Felzenszwalb & Huttenlocher)
  const INF = 1e12, n = Math.max(w, h), f = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
  const pass = (count, get, set) => {
    let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
    for (let q = 0; q < count; q++) f[q] = get(q);
    for (let q = 1; q < count; q++) {
      let s; do { const r = v[k]; s = (f[q] - f[r] + q * q - r * r) / (q - r) / 2; } while (s <= z[k] && --k > -1);
      v[++k] = q; z[k] = s; z[k + 1] = INF;
    }
    for (let q = 0, i = 0; q < count; q++) { while (z[i + 1] < q) i++; const r = v[i]; set(q, (q - r) * (q - r) + f[r]); }
  };
  for (let x = 0; x < w; x++) pass(h, y => mask[y * w + x], (y, d) => { mask[y * w + x] = d; });
  for (let y = 0; y < h; y++) pass(w, x => mask[y * w + x], (x, d) => { mask[y * w + x] = d; });
  return mask;
}
// The studio's mark: 33 studs, given as one corner and mirrored. x, y and radius in units of half its width.
export const MARK = [[0, 0, .089], [.33, 0, .069], [.655, 0, .060], [.965, 0, .044], [0, .35, .066], [.33, .35, .047], [.655, .35, .031], [.965, .35, .0215], [0, .667, .053], [.33, .667, .027], [.655, .667, .022], [0, .945, .038]]
  .flatMap(([x, y, r]) => [[x, y, r], ...(x ? [[-x, y, r]] : []), ...(y ? [[x, -y, r]] : []), ...(x && y ? [[-x, -y, r]] : [])]);
const studs = (c, x, y, size, grow = 1) => { for (const [a, b, r] of MARK) { c.beginPath(); c.arc(x + a * size, y + b * size, r * size * grow, 0, TAU); c.fill(); } };
function expensesMark(c) { // drawn in a 256-unit box
  c.fill(new Path2D('M211 31 199 48H95C70 48 50 69 50 94V114H185L173 132H50V174C50 197 68 214 91 214H172L160 232H91C58 232 31 208 31 174V94C31 58 59 31 95 31Z'));
  for (const [x, y] of [[197, 155], [197, 176], [197, 197], [197, 218], [220, 144.5], [220, 165.5], [220, 186.5], [220, 207.5], [220, 228.5]]) { c.beginPath(); c.arc(x, y, 6.4, 0, TAU); c.fill(); }
}
function emblemField() { // distance to the edge of the mark, so its metal can stand up cleanly at any size
  const S = 768, canvas = document.createElement('canvas'); canvas.width = canvas.height = S;
  const c = canvas.getContext('2d', { willReadFrequently: true }); c.fillStyle = '#fff'; c.translate(S / 2 - 128 * S / 256, S / 2 - 131 * S / 256); c.scale(S / 256, S / 256); expensesMark(c);
  const px = c.getImageData(0, 0, S, S).data, a = new Float64Array(S * S), b = new Float64Array(S * S), data = new Float32Array(S * S);
  for (let i = 0; i < S * S; i++) { const v = px[i * 4 + 3] / 255; a[i] = v >= 1 ? 0 : v <= 0 ? 1e12 : Math.max(0, .5 - v) ** 2; b[i] = v <= 0 ? 0 : v >= 1 ? 1e12 : Math.max(0, v - .5) ** 2; }
  distance(a, S, S); distance(b, S, S);
  for (let i = 0; i < S * S; i++) data[i] = (Math.sqrt(a[i]) - Math.sqrt(b[i])) / (S / 2);
  return { S, data };
}
function sheetArt() { // a ruled account sheet
  const c = document.createElement('canvas').getContext('2d'); c.canvas.width = 512; c.canvas.height = 1024;
  c.fillStyle = '#d9b48a'; c.fillRect(0, 0, 512, 1024); c.strokeStyle = '#5a3218'; c.lineWidth = 2;
  const line = (a, b, x, y) => { c.beginPath(); c.moveTo(a, b); c.lineTo(x, y); c.stroke(); };
  c.globalAlpha = .55; for (let y = 96; y < 980; y += 58) line(40, y, 472, y); for (const x of [40, 118, 330, 472]) line(x, 96, x, 966); c.globalAlpha = .9; line(40, 96, 472, 96); line(40, 102, 472, 102);
  return c.canvas;
}
function pageArt(large) { // the open spread: a story on the left, the question it leads to on the right
  const W = 2048, H = 1476, c = document.createElement('canvas').getContext('2d'); c.canvas.width = W; c.canvas.height = H;
  c.fillStyle = '#f3e9da'; c.fillRect(0, 0, W, H); c.textBaseline = 'alphabetic';
  const ink = '#2b1424', rose = '#c20f52', write = (text, x, y, size, face = 'Manrope', weight = 500, colour = ink) => { c.font = `${weight} ${size}px ${face}`; c.fillStyle = colour; c.letterSpacing = face === 'Outfit' ? '-.02em' : '0px'; c.fillText(text, x, y); };
  if (large) { // a phone shows the book small, so it says less, in larger type
    ['What is', 'white light', 'made of?'].forEach((t, i) => write(t, 120, 330 + i * 158, 160, 'Outfit')); ['Every colour,', 'all at once.'].forEach((t, i) => write(t, 124, 960 + i * 112, 88, 'Manrope', 600));
    ['Which colour', 'bends least?'].forEach((t, i) => write(t, 1140, 330 + i * 142, 138, 'Outfit'));
    ['Red', 'Green', 'Violet'].forEach((t, i) => { c.strokeStyle = rose; c.lineWidth = 9; c.beginPath(); c.arc(1180, 700 + i * 160, 36, 0, TAU); c.stroke(); write(t, 1262, 732 + i * 160, 92, 'Manrope', 600); });
    return c.canvas;
  }
  ['What is white', 'light made of?'].forEach((t, i) => write(t, 130, 250 + i * 112, 108, 'Outfit'));
  ['Isaac Newton let a thin beam of', 'sunlight into a dark room and', 'through a glass prism. A band of', 'colours fell on the far wall.'].forEach((t, i) => write(t, 130, 530 + i * 70, 47));
  ['He had not added the colours.', 'They were there all along.'].forEach((t, i) => write(t, 130, 870 + i * 70, 47, 'Manrope', 600));
  // the experiment, drawn as a textbook would
  const X = 1520, Y = 420, r = 190; c.lineWidth = 7; c.lineJoin = 'round'; c.strokeStyle = ink; c.beginPath(); for (let i = 0; i < 3; i++) c.lineTo(X + Math.cos(i * TAU / 3 - TAU / 4) * r, Y + Math.sin(i * TAU / 3 - TAU / 4) * r); c.closePath(); c.stroke();
  const line = (a, b, x, y, colour, w = 7) => { c.strokeStyle = colour; c.lineWidth = w; c.beginPath(); c.moveTo(a, b); c.lineTo(x, y); c.stroke(); };
  line(1190, 470, X - 104, 400, ink); ['#d2342c', '#e08a1e', '#d9b51f', '#3c9a4e', '#2f6fc4', '#6b3fb0'].forEach((k, i) => { line(X - 104, 400, X + 88 + i * 4, 378 + i * 9, k, 3); line(X + 88 + i * 4, 378 + i * 9, 1905, 440 + i * 34, k, 6); });
  write('Which colour', 1160, 830, 92, 'Outfit'); write('bends least?', 1160, 928, 92, 'Outfit');
  ['Red', 'Green', 'Violet'].forEach((t, i) => { c.strokeStyle = rose; c.lineWidth = 6; c.beginPath(); c.arc(1183, 1036 + i * 92, 22, 0, TAU); c.stroke(); write(t, 1236, 1053 + i * 92, 50, 'Manrope', 600); });
  write('10', 130, 1370, 36, 'Manrope', 600, rose); write('11', 1880, 1370, 36, 'Manrope', 600, rose);
  return c.canvas;
}
function coinArt() { // the Expenses mark, struck in relief
  const S = 1024, make = () => { const c = document.createElement('canvas'); c.width = c.height = S; return c.getContext('2d'); };
  const r = make(); r.fillStyle = '#000'; r.fillRect(0, 0, S, S);
  const ring = (a, b, v) => { r.beginPath(); r.arc(S / 2, S / 2, b * S / 2, 0, TAU); r.arc(S / 2, S / 2, a * S / 2, 0, TAU, true); r.fillStyle = v; r.fill(); };
  ring(.885, .985, '#c8c8c8'); r.fillStyle = '#8a8a8a';
  for (let i = 0; i < 90; i++) { const a = i / 90 * TAU; r.beginPath(); r.arc(S / 2 + Math.cos(a) * S * .418, S / 2 + Math.sin(a) * S * .418, S * .0062, 0, TAU); r.fill(); }
  r.save(); const k = S / 256 * .60; r.translate(S / 2 - 127 * k, S / 2 - 131 * k); r.scale(k, k); r.fillStyle = '#fff';
  expensesMark(r);
  r.restore();
  const out = make(); out.filter = 'blur(2.6px)'; out.drawImage(r.canvas, 0, 0);
  const wide = make(); wide.filter = 'blur(11px)'; wide.drawImage(r.canvas, 0, 0);
  const soft = make(); soft.filter = 'blur(.8px)'; soft.drawImage(r.canvas, 0, 0); const mask = soft.getImageData(0, 0, S, S).data;
  const px = out.getImageData(0, 0, S, S), near = r.getImageData(0, 0, S, S).data, w = wide.getImageData(0, 0, S, S).data;
  for (let i = 0; i < px.data.length; i += 4) { // G darkens the recesses beside raised metal
    const tone = 255 * clamp(.97 - .62 * Math.max(0, w[i] - near[i]) / 255 - (Math.random() - .5) * .03);
    px.data[i + 1] = tone; px.data[i + 2] = clamp((mask[i] / 255 - .25) * 4) * 255; px.data[i + 3] = 255;
  }
  return px;
}
function paperNoise() {
  const S = 512, h = new Float32Array(S * S); let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const [cells, amp] of [[6, .5], [16, .42], [40, .34], [96, .30], [200, .22]]) {
    const grid = Float32Array.from({ length: cells * cells }, () => rnd() - .5), s = t => t * t * (3 - 2 * t);
    for (let y = 0; y < S; y++) {
      const v = y / S * cells, y0 = Math.floor(v), fy = s(v - y0), y1 = (y0 + 1) % cells;
      for (let x = 0; x < S; x++) {
        const u = x / S * cells, x0 = Math.floor(u), fx = s(u - x0), x1 = (x0 + 1) % cells;
        const a = grid[y0 * cells + x0], b = grid[y0 * cells + x1], c = grid[y1 * cells + x0], d = grid[y1 * cells + x1];
        h[y * S + x] += amp * (a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy);
      }
    }
  }
  const px = new Uint8Array(S * S * 4), at = (x, y) => h[((y + S) % S) * S + (x + S) % S];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = (y * S + x) * 4;
    px[i] = clamp(.5 + at(x, y) * .7) * 255; px[i + 1] = clamp(.5 + (at(x + 1, y) - at(x - 1, y)) * 3.2) * 255;
    px[i + 2] = clamp(.5 + (at(x, y + 1) - at(x, y - 1)) * 3.2) * 255; px[i + 3] = 255;
  }
  return { px, S };
}

// ---------- renderer ----------
export async function createEngine(canvas, { moon, risen, icons, satin, tall = false, maxScale = 1.6, onLost, place = 'all', pictures } = {}) { // pictures: a promise that they and the letters have arrived; the programs are prepared meanwhile. risen: the Moon's own promise, if it is to be hung later
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) return null;
  gl.getExtension('OES_texture_float_linear');
  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  const build = fragment => {
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(type); gl.shaderSource(shader, source); gl.compileShader(shader); gl.attachShader(program, shader);
    }
    gl.bindAttribLocation(program, 0, 'position'); gl.linkProgram(program); return program;
  };
  const prepare = async sources => { // null if any of them fails
    const programs = sources.map(build);
    if (parallel) while (!gl.isContextLost() && !programs.every(p => gl.getProgramParameter(p, parallel.COMPLETION_STATUS_KHR))) await new Promise(r => setTimeout(r, 24));
    if (gl.isContextLost()) return null;
    for (const p of programs) if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      console.error(gl.getProgramInfoLog(p), ...gl.getAttachedShaders(p).map(s => gl.getShaderInfoLog(s))); return null;
    }
    return programs.map(program => {
      const at = {}; for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) { const u = gl.getActiveUniform(program, i), name = u.name.replace('[0]', ''); at[name] = gl.getUniformLocation(program, u.name); }
      return { program, at };
    });
  };
  // Where a visitor starts is prepared first; the other places are readied behind it.
  if (!parallel) { // preparing them stops the page here, so let everything arrive and be painted first; every place is then ready at once, and the Moon must be there too
    place = 'all'; await pictures; await risen; risen = null; await new Promise(r => setTimeout(r, 60));
  }
  const [first] = await Promise.all([prepare([programFor(place), blend, down, finish]), pictures]);
  if (!first) return null;
  const [pFirst, pBlend, pDown, pFinish] = first, places = { [place]: pFirst }; let used = pFirst;
  const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const texture = ({ wrap = gl.CLAMP_TO_EDGE, wrapT = wrap, mip = false }) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrapT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    return t;
  };
  const anisotropy = gl.getExtension('EXT_texture_filter_anisotropic');
  const sharpen = () => anisotropy && gl.texParameterf(gl.TEXTURE_2D, anisotropy.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  const coinTex = texture({ mip: true }); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, coinArt()); gl.generateMipmap(gl.TEXTURE_2D); sharpen();
  const noise = paperNoise(), noiseTex = texture({ wrap: gl.REPEAT, mip: true });
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, noise.S, noise.S, 0, gl.RGBA, gl.UNSIGNED_BYTE, noise.px); gl.generateMipmap(gl.TEXTURE_2D); sharpen();
  const moonTex = texture({ wrap: gl.REPEAT, wrapT: gl.CLAMP_TO_EDGE, mip: true });
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, risen ? new ImageData(1, 1) : moon); gl.generateMipmap(gl.TEXTURE_2D);
  const hang = image => { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, moonTex); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image); gl.generateMipmap(gl.TEXTURE_2D); still = 0; };
  const iconTex = texture({ mip: true }); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, icons); gl.generateMipmap(gl.TEXTURE_2D); sharpen();
  const emblemTex = texture({}), mark = emblemField(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, mark.S, mark.S, 0, gl.RED, gl.FLOAT, mark.data);
  const billTex = texture({ mip: true }); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, sheetArt()); gl.generateMipmap(gl.TEXTURE_2D); sharpen();
  const pageTex = texture({ mip: true }); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, pageArt(tall)); gl.generateMipmap(gl.TEXTURE_2D); sharpen();
  const print = large => { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, pageTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, pageArt(large)); gl.generateMipmap(gl.TEXTURE_2D); still = 0; };
  const satinTex = texture({ wrap: gl.MIRRORED_REPEAT, mip: true }); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, satin); gl.generateMipmap(gl.TEXTURE_2D); sharpen();
  const drape = image => { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, satinTex); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image); gl.generateMipmap(gl.TEXTURE_2D); still = 0; };
  const lens = document.createElement('canvas'); lens.width = lens.height = 512; { const c = lens.getContext('2d'); c.fillStyle = '#000'; c.fillRect(0, 0, 512, 512); c.fillStyle = '#fff'; c.filter = 'blur(2px)'; studs(c, 256, 256, 235, 1.1); }
  const markTex = texture({ mip: true }); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, lens); gl.generateMipmap(gl.TEXTURE_2D);

  let width = 0, height = 0, scale = 1, targets = null, frame = 0, still = 0, front = 0;
  const target = (w, h) => {
    const tex = texture({}); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    const fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { tex, fbo, w, h };
  };
  function allocate() {
    if (targets) for (const t of [targets.raw, ...targets.sum, ...targets.glow]) { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fbo); }
    const w = Math.max(2, Math.round(width * scale)), h = Math.max(2, Math.round(height * scale));
    targets = { raw: target(w, h), sum: [target(w, h), target(w, h)], glow: [4, 12, 36].map(k => target(Math.max(2, Math.ceil(w / k)), Math.max(2, Math.ceil(h / k)))) };
    canvas.width = w; canvas.height = h; still = 0; frame = 0;
  }
  const bind = (p, unit, name, tex) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(p.at[name], unit); };
  const draw = to => { gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.fbo : null); gl.viewport(0, 0, to ? to.w : canvas.width, to ? to.h : canvas.height); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
  canvas.addEventListener('webglcontextlost', event => { event.preventDefault(); onLost?.(); });

  const set = (p, values) => {
    for (const [name, v] of Object.entries(values)) {
      const at = p.at[name]; if (at === undefined) continue;
      if (typeof v === 'number') gl.uniform1f(at, v); else if (v.length === 2) gl.uniform2fv(at, v); else if (v.length === 3) gl.uniform3fv(at, v);
      else if (v.length === 4) gl.uniform4fv(at, v); else if (v.length === 9) gl.uniformMatrix3fv(at, false, v);
    }
  };
  return {
    gl,
    has: name => !!(places[name] || places.all),
    async ready(name) {
      if (places[name] || places.all && !parallel) return true;
      const [p] = await prepare([programFor(name)]) || []; if (!p) return false;
      gl.useProgram(p.program); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, 1, 1); if (targets) draw(targets.raw); gl.disable(gl.SCISSOR_TEST); // draw one pixel, so the driver has nothing left to do later
      places[name] = p; return true;
    },
    get scale() { return scale; }, get still() { return still; },
    resize(w, h, k = scale) { k = Math.min(k, maxScale); if (w === width && h === height && k === scale && targets) return; width = w; height = h; scale = k; allocate(); },
    print, hang, drape, // lay another photograph of the cloth, when the window turns from wide to tall
    render(s, moving, name, drifting, cut) { // cut: with reduced motion a view changes at once, so nothing of the last one is kept
      // The studio's story passes every object, one at a time: until the program that holds them all is ready, each is drawn by its own app's.
      const away = o => Math.hypot(o.pos[0] - s.target[0], o.pos[2] - s.target[2]), near = name === 'studio' && !places.all && [['expenses', s.coin], ['aura', s.moon], ['lumen', s.prism]].sort((a, b) => away(a[1]) - away(b[1]))[0][0];
      const pScene = name === 'studio' && (places.all || places[near]) || places[name] || places.all || used; used = pScene; // a place not yet ready is drawn for a moment by the program that brought the visitor there
      if (!targets || gl.isContextLost()) return;
      still = moving ? 0 : drifting ? Math.min(still + 1, 6) : still + 1; frame++;
      const hue = moving ? .5 : (frame * 5 % 8 + .5) / 8; // each frame looks through the glass in slightly different colours, so its fringes blend like real ones
      const { raw, sum, glow } = targets, cam = basis(s.eye, s.target), beams = traceBeams(s.lamp, s.prism);
      const face = basis(s.moon.pos, s.eye), right = face[0].map(v => -v); // the Moon keeps one side toward us
      const ty = s.coin.yaw, tx = s.coin.tip, cy = Math.cos(ty), sy = Math.sin(ty), cx = Math.cos(tx), sx = Math.sin(tx);
      gl.useProgram(pScene.program);
      set(pScene, {
        uRes: [raw.w, raw.h], uJitter: [halton(frame % 64 + 1, 2) - .5, halton(frame % 64 + 1, 3) - .5], uShift: s.shift, uSeed: frame,
        uEye: s.eye, uFocal: 1 / Math.tan(s.fov * Math.PI / 360), uCam: [...cam[0], ...cam[1], ...cam[2]],
        uLamp: s.lamp, uLampColor: s.lampColor.map(v => v * s.lampPower), uLampSize: s.lampSize, uLampGlow: s.lampGlow,
        uGround: s.ground, uAmbient: s.ambient, uSky: s.sky, uGrain: s.grain,
        uCoinPos: s.coin.pos, uCoinRot: [cy, 0, -sy, sy * sx, cx, cy * sx, sy * cx, -sx, cy * cx], uCoinR: s.coin.r, uCoinH: s.coin.h, uCoinN: s.coin.shares, uCoinGap: s.coin.gap, uCoinTint: s.coin.tint, uCoinMirror: s.coin.mirror,
        uMoonPos: s.moon.pos, uMoonR: s.moon.r, uMoonRot: [...right, ...face[1], ...face[2]], uMoonGlow: s.moon.glow, uSunMix: s.moon.sun,
        uSun: [0, 1, 2].map(i => right[i] * Math.sin(s.moon.phase) - face[2][i] * Math.cos(s.moon.phase) + face[1][i] * .05),
        uPrismPos: s.prism.pos, uPrismA: s.prism.a, uPrismH: s.prism.h, uBeamDir: beams.dir, uBeamGain: s.prism.gain, uSlit: s.slit, uIor: [600 + 70 * hue, 510 + 70 * hue, 435 + 60 * hue].map(glassIndex), uTime: s.time || 0,

        uGlide: s.glide || [0, 0], uSilk: s.silk.turn, uSilkAt: [...s.silk.at, s.silk.on],
        uDawn: s.dawn ?? 99, uHead: 49 / height,
        uDial: s.dial, uDialAt: s.moon.pos,
        uGloss: s.gloss, uMark: s.mark, uCamFoot: footOf(s),
        uMarkAt: [0, 2].map(i => s.eye[i] + (s.lamp[i] - s.eye[i]) * s.eye[1] / Math.max(.2, s.eye[1] - s.lamp[1])), // the middle stud lies behind the lamp itself
      });
      { const { pos, yaw } = s.book, a = Math.cos(yaw), b = Math.sin(yaw), t = yaw + .62, [x, z] = [-1.24, 1.10]; // the sheet keeps its place beside the ledger
        set(pScene, { uBook: [...pos, pos[1] > -.5 ? 1 : 0], uBookRot: [a, 0, -b, 0, 1, 0, b, 0, a], uBillAt: [pos[0] + x * a + z * b, pos[2] - x * b + z * a, Math.cos(t), Math.sin(t)] }); }
      { const { pos, yaw } = s.pages, a = Math.cos(yaw), b = Math.sin(yaw); set(pScene, { uPages: [...pos, pos[1] > -.5 ? 1 : 0], uPagesRot: [a, 0, -b, 0, 1, 0, b, 0, a] }); }
      gl.uniform4fv(pScene.at.uHalo, s.tiles.flatMap(t => [...(t.halo || [0, 0, 0]), t.shine || 0]));
      gl.uniform4fv(pScene.at.uTile, s.tiles.flatMap(t => [...t.pos, t.size]));
      gl.uniformMatrix3fv(pScene.at.uTileRot, false, s.tiles.flatMap(({ yaw, tip }) => { const a = Math.cos(yaw), b = Math.sin(yaw), c = Math.cos(tip), d = Math.sin(tip); return [a, 0, -b, -b * d, c, -a * d, b * c, d, a * c]; }));
      gl.uniform2fv(pScene.at.uPrismN, beams.normals.flat()); gl.uniform4fv(pScene.at.uBeam, beams.beam);
      gl.uniform2fv(pScene.at.uBeamFace, beams.faces); gl.uniform1i(pScene.at.uPairs, beams.pairs); gl.uniform3fv(pScene.at.uSpectrum, spectrum.flat());
      bind(pScene, 0, 'uCoinTex', coinTex); bind(pScene, 1, 'uMoonTex', moonTex); bind(pScene, 2, 'uNoise', noiseTex); bind(pScene, 4, 'uIcons', iconTex); bind(pScene, 5, 'uMarkTex', markTex); bind(pScene, 6, 'uEmblem', emblemTex); bind(pScene, 7, 'uBill', billTex); bind(pScene, 8, 'uSatin', satinTex); bind(pScene, 9, 'uPageTex', pageTex);
      draw(raw);
      const back = 1 - front; gl.useProgram(pBlend.program); gl.uniform1f(pBlend.at.uAmount, frame === 1 || moving && cut ? 1 : moving ? .55 : 1 / Math.min(still + 1.6, 40));
      bind(pBlend, 0, 'uNew', raw.tex); bind(pBlend, 1, 'uOld', sum[front].tex); draw(sum[back]); front = back;
      gl.useProgram(pDown.program); let from = sum[front];
      glow.forEach((g, i) => { gl.uniform2f(pDown.at.uPixel, 1.3 / g.w, 1.3 / g.h); gl.uniform1f(pDown.at.uCut, i ? 0 : .95); bind(pDown, 0, 'uTex', from.tex); draw(g); from = g; });
      gl.useProgram(pFinish.program);
      set(pFinish, { uPixel: [1 / raw.w, 1 / raw.h], uExposure: s.exposure, uBloom: s.bloom, uSmooth: moving ? 1 : clamp(1 - still / 5), uVeil: s.veil || 0, uVeilColor: s.veilColor || [0, 0, 0] });
      gl.uniform4fv(pFinish.at.uSoft, (s.soft || [[0, 0, 1, 0], [0, 0, 1, 0], [0, 0, 1, 0]]).flat());
      bind(pFinish, 0, 'uTex', sum[front].tex); glow.forEach((g, i) => bind(pFinish, i + 1, 'uB' + i, g.tex)); draw(null);
    },
  };
}

// Bearing at which the prism passes light with least deviation, so it always finds its spectrum.
export function facing(lamp, pos, h, side = 1) {
  const dx = lamp[0] - pos[0], dz = lamp[2] - pos[2], flat = Math.hypot(dx, dz) || 1e-3, tan = (lamp[1] - h * .5) / flat;
  const sin = tan / Math.hypot(1, tan), n = Math.sqrt(glassIndex(560) ** 2 - sin * sin) / Math.sqrt(1 - sin * sin);
  return Math.atan2(dz, dx) + side * Math.asin(Math.min(.96, n * .5));
}
