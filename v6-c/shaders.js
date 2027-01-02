// The table, ray traced. A coin, the Moon, a prism, the four enamel icons, one lamp, and
// headings that stand up from the surface. Every shadow, reflection and spectrum
// below is computed from the same lamp position.
export const WAVELENGTHS = 20;

export const vertex = `#version 300 es
in vec2 position; out vec2 uv;
void main(){ uv = position * .5 + .5; gl_Position = vec4(position, 0., 1.); }`;

export const scene = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
in vec2 uv; out vec4 outColor;
#define PI 3.14159265
#define WL ${WAVELENGTHS}

uniform vec2 uRes, uJitter, uShift;
uniform mat3 uCam; uniform vec3 uEye; uniform float uFocal, uSeed;
uniform vec3 uLamp, uLampColor; uniform float uLampSize, uLampGlow;
uniform vec3 uGround, uAmbient, uSky; uniform float uGrain;

uniform vec3 uCoinPos; uniform mat3 uCoinRot; uniform float uCoinR, uCoinH, uCoinN, uCoinGap;
uniform vec3 uCoinTint; uniform float uCoinMirror; uniform sampler2D uCoinTex;

uniform vec3 uMoonPos; uniform float uMoonR; uniform mat3 uMoonRot;
uniform vec3 uSun; uniform float uSunMix, uMoonGlow; uniform sampler2D uMoonTex;

uniform vec3 uPrismPos; uniform float uPrismA, uPrismH; uniform vec2 uPrismN[3];
uniform vec4 uBeam[WL * 4]; uniform vec2 uBeamFace[4]; uniform int uPairs;
uniform vec4 uBeamDir; uniform vec3 uSpectrum[WL]; uniform float uBeamGain; uniform vec2 uSlit; uniform vec3 uIor;

uniform sampler2D uNoise;
uniform vec4 uDial; uniform vec3 uDialAt;
uniform float uGloss;
uniform vec4 uHalo[4];                                          // the colour each icon throws on the cloth
uniform sampler2D uMarkTex; uniform vec2 uMarkAt, uCamFoot; uniform vec3 uMark; // the studio's dots, cast by the lamp: strength, radius, stretch
uniform sampler2D uIcons; uniform vec4 uTile[4]; uniform mat3 uTileRot[4]; // xyz and half-width
const vec3 TILE_SIDE[4] = vec3[4](vec3(.36, .215, .105), vec3(.36, .215, .105), vec3(.36, .215, .105), vec3(.018, .018, .019)) /* one bronze edge, so they read as a set */;

uniform sampler2D uSatin; uniform vec4 uSilk; uniform vec3 uSilkAt; uniform vec2 uGlide; uniform float uTime; // the opening's satin: how it lies on the table, its middle and whether it is out; and where the hand warms it
uniform vec4 uBook; uniform mat3 uBookRot; uniform sampler2D uEmblem, uBill; uniform vec4 uBillAt; // the ledger: its foot, and whether it is out; a loose sheet: place and turn

uniform vec4 uPages; uniform mat3 uPagesRot; uniform sampler2D uPageTex; uniform float uDawn, uHead; // the open book: its foot, and whether it is out; and how far past the glass the light has travelled; and the header's share of the screen

float sat(float x){ return clamp(x, 0., 1.); }
vec2 sphereHit(vec3 o, vec3 d, float r){
  float b = dot(o, d), h = b * b - dot(o, o) + r * r;
  if (h < 0.) return vec2(-1.); h = sqrt(h); return vec2(-b - h, -b + h);
}

// ---------- coin ----------
// The disc can be cut into equal shares. q returns the uncut face coordinate, so
// the engraving stays whole as the shares move apart.
float coinFlat(vec2 p, out vec2 q){
  q = p;
  if (uCoinN < 1.5) return length(p) - uCoinR;
  float part = 2. * PI / uCoinN, a = atan(p.y, p.x);
  float mid = (floor(a / part) + .5) * part;
  vec2 dir = vec2(cos(mid), sin(mid));
  q = p - dir * uCoinGap;
  vec2 l = vec2(dot(q, dir), abs(dot(q, vec2(-dir.y, dir.x))));
  vec2 c = vec2(sin(part * .5), cos(part * .5));
  float m = length(l - c.yx * clamp(dot(l, c.yx), 0., uCoinR));
  return max(length(l) - uCoinR, m * sign(c.x * -l.x + c.y * l.y));
}
float coinMap(vec3 p){
  vec2 q; float d = coinFlat(p.xz, q);
  vec2 w = vec2(d, abs(p.y) - uCoinH) + .016;
  return min(max(w.x, w.y), 0.) + length(max(w, 0.)) - .016;
}
vec3 coinNormal(vec3 p){
  vec2 e = vec2(.0012, -.0012);
  return normalize(e.xyy * coinMap(p + e.xyy) + e.yyx * coinMap(p + e.yyx) + e.yxy * coinMap(p + e.yxy) + e.xxx * coinMap(p + e.xxx));
}
float coinBound(){ return uCoinR + uCoinGap + .1; }

// ---------- the app icons, as solid tiles ----------
float tileMap(vec3 p, float s){
  vec2 q = abs(p.xy) - s * .52; float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - s * .48;
  float r = s * .085; vec2 w = vec2(d, abs(p.z) - s * .17) + r;
  return min(max(w.x, w.y), 0.) + length(max(w, 0.)) - r;
}
float tileShadow(vec3 p, vec3 l, float dl){
  float res = 1.;
  for (int i = 0; i < 4; i++) {
    float s = uTile[i].w; if (s < .01) continue;
    vec3 c = p - uTile[i].xyz; vec2 b = sphereHit(c, l, s * 1.32 + uLampSize);
    if (b.y < 0. || b.x > dl) continue;
    vec3 o = c * uTileRot[i], d = l * uTileRot[i]; float t = max(b.x, .012), m = 1.;
    for (int k = 0; k < 18; k++) {
      float h = tileMap(o + d * t, s); m = min(m, h / max(uLampSize * t / max(dl - t, .3), .003));
      t += clamp(h, .02, .3); if (m < -1. || t > b.y) break;
    }
    res = min(res, smoothstep(-1., 1., m));
  }
  return res;
}
vec2 iconUv(int i, vec2 q, float below){ return (vec2(float(i % 2), float(i / 2) + below) + clamp(vec2(q.x, -q.y) * .488 + .5, .004, .996)) * vec2(.5, .25); }

// ---------- the ledger ----------
const vec2 BOOK = vec2(1.46, 1.92); const vec3 EMBLEM = vec3(.06, -.12, 1.02); // half its width and depth; where the mark sits, and half its size
float plate(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
float solid(vec2 w, float r){ w += r; return min(max(w.x, w.y), 0.) + length(max(w, 0.)) - r; }
float emblem(vec2 p){ vec2 q = (p - EMBLEM.xy) / EMBLEM.z; return (textureLod(uEmblem, clamp(q * .5 + .5, .002, .998), 0.).r + length(max(abs(q) - 1., 0.))) * EMBLEM.z; }
float bookBody(vec3 p, out float pages){
  float o = plate(p.xz, BOOK, .10);
  pages = solid(vec2(plate(p.xz - vec2(.01, 0.), BOOK - vec2(.075, .065), .05), abs(p.y - .225) - .18), .004);
  float c = min(solid(vec2(o, abs(p.y - .418) - .034), .022), solid(vec2(o, abs(p.y - .032) - .032), .022));
  return min(c, solid(vec2(max(o, p.x + BOOK.x - .085), abs(p.y - .225) - .222), .05));
}
float bookMap(vec3 p){
  float pages, d = min(bookBody(p, pages), 1e3); d = min(d, pages);
  return min(d, p.y > .62 ? p.y - .51 : solid(vec2(emblem(p.xz), abs(p.y - .45) - .052), .017));
}
bool bookBox(vec3 o, vec3 d, float grow, out float a, out float b){
  vec3 h = vec3(BOOK.x, .26, BOOK.y) + grow, i = 1. / (abs(d) + 1e-5) * sign(d + 1e-7), n = -i * (o - vec3(0., .25, 0.)), k = abs(i) * h, t1 = n - k, t2 = n + k;
  a = max(max(t1.x, t1.y), t1.z); b = min(min(t2.x, t2.y), t2.z); return a < b && b > 0.;
}
float bookShadow(vec3 p, vec3 l, float dl){
  if (!HAS_BOOK || uBook.w < .5) return 1.;
  vec3 o = (p - uBook.xyz) * uBookRot, d = l * uBookRot; float a, b, pages; if (!bookBox(o, d, uLampSize * .3, a, b)) return 1.;
  float t = max(a, .03), res = 1.;
  for (int i = 0; i < 22; i++) {
    vec3 s = o + d * t; float h = min(bookBody(s, pages), pages); res = min(res, h / max(uLampSize * t / max(dl - t, .3), .004));
    t += clamp(h, .02, .4); if (res < -1. || t > b) break;
  }
  return smoothstep(-1., 1., res);
}

// ---------- the open book ----------
const vec2 LEAF = vec2(1.36, .98); // one page's width, and half its height
float leafTop(float x){ float a = min(abs(x) / LEAF.x, 1.2); return .055 + .165 * (1. - exp(-a * 9.)) * (1. - .55 * a * a); } // the pages rise from the spine and fall away to the edge
float pagesMap(vec3 p, out float cover){
  float block = max(max(max(abs(p.x) - LEAF.x - (p.y - .05) * .12, abs(p.z) - LEAF.y), (p.y - leafTop(p.x)) * .58), -p.y);
  cover = solid(vec2(plate(p.xz, LEAF + vec2(.075, .06), .05), abs(p.y - .021) - .021), .012); return min(block, cover);
}
bool pagesBox(vec3 o, vec3 d, out float a, out float b){
  vec3 h = vec3(LEAF.x + .1, .13, LEAF.y + .08), i = 1. / (abs(d) + 1e-5) * sign(d + 1e-7), n = -i * (o - vec3(0., .115, 0.)), k = abs(i) * h, t1 = n - k, t2 = n + k;
  a = max(max(t1.x, t1.y), t1.z); b = min(min(t2.x, t2.y), t2.z); return a < b && b > 0.;
}
// The colours leave the glass at a low slant, so the book's own curve catches some, and throws a shadow behind it.
vec3 fanFrom(vec3 p){ vec2 f = normalize(uPrismPos.xz - p.xz); return normalize(vec3(f.x, uBeamDir.z, f.y)); }
float pagesShadow(vec3 p, vec3 l){
  if (!HAS_PAGES || uPages.w < .5) return 1.;
  vec3 o = (p - uPages.xyz) * uPagesRot, d = l * uPagesRot; float a, b, cover, res = 1.; if (!pagesBox(o, d, a, b)) return 1.;
  float t = max(a, .02); for (int i = 0; i < 14; i++) { float h = pagesMap(o + d * t, cover); res = min(res, .5 + h / (.006 + t * .05)); t += clamp(h, .025, .3); if (res < 0. || t > b) break; }
  return smoothstep(0., 1., sat(res));
}

// ---------- shadows from the lamp ----------
float softEdge(float d, float w){ return smoothstep(-w, w, d); }

float moonShadow(vec3 p, vec3 l, float dl){
  if (!HAS_MOON || uMoonR < .01) return 1.;
  vec3 c = uMoonPos - p; float t = dot(c, l);
  if (t < 0. || t > dl) return 1.;
  float d = length(c - l * t), w = max(uLampSize * t / max(dl - t, .3), .004);
  return softEdge(d - uMoonR, w);
}
float coinShadow(vec3 p, vec3 l, float dl){
  if (!HAS_COIN || uCoinR < .01) return 1.;
  vec3 o = (p - uCoinPos) * uCoinRot, d = l * uCoinRot;
  vec2 b = sphereHit(o, d, coinBound() + uLampSize);
  if (b.y < 0.) return 1.;
  float t = max(b.x, .012), res = 1.;
  for (int i = 0; i < 26; i++) {
    float h = coinMap(o + d * t);
    float w = max(uLampSize * t / max(dl - t, .3), .003);
    res = min(res, h / w);
    t += clamp(h, .02, .3);
    if (res < -1. || t > b.y) break;
  }
  return smoothstep(-1., 1., res);
}
// Glass bends light away rather than blocking it: this removes the direct light and
// prismLight() puts it back where it lands.
float prismShadow(vec3 p, vec3 l, float dl){
  if (!HAS_PRISM || uPrismA < .01) return 1.;
  vec2 q = p.xz - uPrismPos.xz, d = l.xz; float dn = max(length(d), 1e-4); d /= dn;
  vec2 n = vec2(-d.y, d.x); float lo = 1e3, hi = -1e3, first = 1e3, last = -1e3;
  for (int i = 0; i < 3; i++) {
    vec2 v = -uPrismN[i] * uPrismA * 2. - q;
    float s = dot(v, n), t = dot(v, d);
    lo = min(lo, s); hi = max(hi, s); first = min(first, t); last = max(last, t);
  }
  if (last < 0. || first > dn * dl) return 1.;
  float slope = l.y / dn, w = max(uLampSize * max(first, 0.) / max(dl, .3), .006);
  float side = sat((-lo) / w * .5 + .5) * sat(hi / w * .5 + .5);
  float y = max(first + .25 * (last - first), 0.) * slope;
  return 1. - side * (1. - smoothstep(uPrismH - w - .02, uPrismH + w + .02, y)) * .94;
}
vec3 thrown = vec3(0.); // the prism's colours at the point being shaded
float lamplit = 1.; // how much of the lamp reaches the point being shaded; worked out once per hit
// ---------- light thrown by the objects ----------
// A coin is a small mirror. The patch it throws carries its engraving, as old
// bronze "magic mirrors" do.
vec3 coinLight(vec3 p){
  if (!HAS_COIN || uCoinMirror < .01 || uCoinR < .01) return vec3(0.);
  vec3 n = uCoinRot[1]; float side = dot(uLamp - uCoinPos, n), here = dot(p - uCoinPos, n);
  if (side * here <= 0.) return vec3(0.);
  float s = sign(side);
  vec3 image = uLamp - 2. * (side - s * uCoinH) * n, d = image - p;
  float t = (s * uCoinH - here) / dot(d, n);
  if (t <= 0. || t >= 1.) return vec3(0.);
  vec3 h = (p + d * t - uCoinPos) * uCoinRot;
  float w = .012 + uLampSize * t * 1.1, r = length(h.xz);
  float disc = 1. - smoothstep(uCoinR - w, uCoinR + w * .6, r);
  if (disc <= 0.) return vec3(0.);
  float metal = textureLod(uCoinTex, h.xz * vec2(s, 1.) / uCoinR * .5 + .5, 1.6 + t * 4.).b;
  float grazing = abs(side) / length(uLamp - uCoinPos);
  float dist = dot(d, d);
  return uLampColor * uCoinTint * disc * (.10 + 2.1 * metal) * grazing * (d.y / sqrt(dist)) / dist * uCoinMirror;
}
// Each entry and exit face pair sends each wavelength in one direction. Walk that
// path backwards from the paper and see whether it began at the lamp.
vec3 prismLight(vec3 p){
  if (!HAS_PRISM || uPrismA < .01 || uPairs == 0 || uDawn < 0.) return vec3(0.);
  vec2 q = p.xz - uPrismPos.xz;
  if (dot(q, q) > 90.) return vec3(0.);
  vec3 sum = vec3(0.); float hs = uPrismA * 1.7320508, tanOut = uBeamDir.z, tanIn = uBeamDir.w;
  vec2 across = vec2(-uBeamDir.y, uBeamDir.x);
  for (int k = 0; k < uPairs; k++) {
    vec2 ni = uPrismN[int(uBeamFace[k].x)], nj = uPrismN[int(uBeamFace[k].y)];
    float top = dot(nj, q) - uPrismA;
    if (max(max(dot(q, uPrismN[0]), dot(q, uPrismN[1])), dot(q, uPrismN[2])) < uPrismA) { // under the glass: the beam is already coming apart
      for (int i = 0; i < WL; i++) { vec4 b = uBeam[k * WL + i]; float T = length(b.zw); if (T <= .001) continue; vec2 a = q - b.xy * (dot(ni, q) - uPrismA) / dot(ni, b.xy); sum += uSpectrum[i] * T * .45 * (1. - smoothstep(uSlit.x - .008, uSlit.x + .008, abs(dot(a, across)))); }
      continue;
    }
    if (top <= 0.) continue;
    for (int i = 0; i < WL; i++) {
      vec4 b = uBeam[k * WL + i]; // xy: bearing inside the glass, zw: bearing outside, scaled by how much gets through
      float T = length(b.zw);
      if (T <= .001) continue;
      b.zw /= T;
      float s1 = top / dot(nj, b.zw);
      vec2 e = q - b.zw * s1;
      float s2 = (dot(ni, e) - uPrismA) / dot(ni, b.xy);
      vec2 a = e - b.xy * s2;
      float w = .006 + s1 * uLampSize * .10;
      float c = sat((hs - abs(dot(e, vec2(-nj.y, nj.x)))) / w + .5) * sat((hs - abs(dot(a, vec2(-ni.y, ni.x)))) / w + .5);
      if (c <= 0.) continue;
      c *= 1. - smoothstep(uPrismH - w * 2., uPrismH + w * 2., s1 * tanOut + s2 * tanIn + p.y);
      c *= 1. - smoothstep(uDawn - .7, uDawn, s1);
      c *= 1. - smoothstep(uSlit.x - .008 - s1 * .006, uSlit.x + .008 + s1 * .012, abs(dot(a, across)));
      sum += uSpectrum[i] * c * T;
    }
  }
  vec3 d = uLamp - uPrismPos;
  return sum * uLampColor * uBeamGain * (d.y / length(d)) / dot(d, d);
}

// The beam seen from the side, as it crosses the glass.
float beamInside(vec3 o, vec3 d, float t, int ch){
  if (uDawn < 0.) return 0.;
  float g = 0.; int i = ch == 0 ? 2 : ch == 1 ? 8 : 14;
  for (int k = 0; k < uPairs; k++) {
    vec4 b = uBeam[k * WL + i]; float T = length(b.zw); if (T <= .001) continue;
    vec2 ni = uPrismN[int(uBeamFace[k].x)], a = uBeamDir.xy * uPrismA / dot(uBeamDir.xy, ni), m = vec2(-b.y, b.x);
    float dn = dot(d.xz, m), s = -dot(o.xz - a, m) / (abs(dn) < 1e-3 ? 1e-3 : dn); if (s < 0. || s > t) continue;
    g += T * min(uSlit.x * 2. / max(abs(dn), .12), .5) * .55 * exp(-max(o.y + d.y * s, 0.) / uPrismH * 6.);
  }
  return g;
}
// What the glass sees: a dark studio with a few strip lights, so its edges are drawn in light and its body stays clear.
float strip(vec3 d, vec3 at, vec2 size){
  vec3 r = normalize(cross(vec3(0., 1., 0.), at)), u = cross(at, r); float f = dot(d, at); if (f <= 0.) return 0.;
  vec2 q = abs(vec2(dot(d, r), dot(d, u)) / f); return (1. - smoothstep(size.x * .82, size.x, q.x)) * (1. - smoothstep(size.y * .82, size.y, q.y));
}
vec3 glassRoom(vec3 d){
  vec3 c = mix(uAmbient * .10, uSky * .55, smoothstep(-.1, 1., d.y));
  c += vec3(.92, .97, 1.08) * strip(d, normalize(vec3(-.80, .42, -.50)), vec2(.13, .85)) * 1.9;
  c += vec3(1.1, .42, .66) * strip(d, normalize(vec3(.93, .30, -.18)), vec2(.09, .80)) * 1.5;
  c += vec3(1., .95, .90) * strip(d, normalize(vec3(.25, .95, .30)), vec2(.34, .10)) * .9;
  if (HAS_PAGES) { c += vec3(1., .26, .54) * .34 * smoothstep(-.15, .35, d.y) * (1. - smoothstep(.35, .95, d.y)); c += vec3(1., .96, .92) * (strip(d, normalize(vec3(-.30, .40, -.90)), vec2(.05, .9)) + .7 * strip(d, normalize(vec3(.42, .34, -.86)), vec2(.10, .7)) + .8 * strip(d, normalize(vec3(.10, .55, .85)), vec2(.30, .08))) * 1.4; } // a rosier room with more windows, so the cut glass sparkles
  return c;
}

// ---------- the table ----------
// The studio's room: daylight from the upper left, through a window whose bars fall softly across the table.
float window(vec2 p){
  p += uLamp.xz * .16; vec2 w = textureLod(uNoise, p * .019, 4.6).rg - .5;
  float y = p.y * .97 + p.x * .27 + .42 * sin(p.x * .33 + .8) + w.x * 1.3;
  return mix(.13, 1., smoothstep(-.70, .85, sin(y * 1.22 + .9) + .5 * sin(y * 2.5 + 2.1 + p.x * .24)));
}
vec3 paper(vec2 p, out vec3 n){
  vec2 a = p * .37, b = p * 1.9 + 3.1;
  vec3 s1 = texture(uNoise, a).rgb, s2 = texture(uNoise, b).rgb, s3 = texture(uNoise, p * .06 + .4).rgb;
  vec2 g = (s1.gb - .5) * .55 + (s2.gb - .5) * .75 + (s3.gb - .5) * .16;
  if (uGloss > .3) { // black leather, close-grained like the studio's own icon
    vec3 f1 = texture(uNoise, p * 1.15).rgb, f2 = texture(uNoise, mat2(.8, .6, -.6, .8) * p * 1.9 + .3).rgb;
    g = mix(g, (f1.gb - .5) * .16 + (f2.gb - .5) * .13, smoothstep(.3, 1., uGloss));
    n = normalize(vec3(-g.x, 1., -g.y)); return uGround * (1. + (f1.r - .5) * .16 + (s3.r - .5) * .16);
  }
  n = normalize(vec3(-g.x * uGrain, 1., -g.y * uGrain));
  return uGround * (1. + (s1.r - .5) * .22 * uGrain + (s2.r - .5) * .22 * uGrain + (s3.r - .5) * .35);
}
float ambientOcclusion(vec3 p){
  float o = 1.;
  if (HAS_MOON && uMoonR > .01) { vec3 d = uMoonPos - p; float l = length(d); o *= 1. - .9 * sat(d.y / l) * pow(uMoonR / max(l, uMoonR), 2.); }
  if (HAS_COIN && uCoinR > .01) { vec3 l = (p - uCoinPos) * uCoinRot; o *= mix(.35, 1., smoothstep(-.02, .5, coinMap(l))); }
  for (int i = 0; i < 4; i++) if (uTile[i].w > .01) { vec3 l = (p - uTile[i].xyz) * uTileRot[i]; o *= mix(.35, 1., smoothstep(-.02, uTile[i].w * .55, tileMap(l, uTile[i].w))); }
  if (HAS_BOOK && uBook.w > .5) { vec3 l = (p - uBook.xyz) * uBookRot; o *= mix(.25, 1., smoothstep(-.02, .6, plate(l.xz, BOOK, .1))); }
  if (HAS_PAGES && uPages.w > .5) { vec3 l = (p - uPages.xyz) * uPagesRot; o *= mix(.22, 1., smoothstep(-.02, .42, plate(l.xz, LEAF + .07, .05))); }
  if (HAS_PRISM && uPrismA > .01) { vec2 q = p.xz - uPrismPos.xz; float d = max(dot(q, uPrismN[0]), max(dot(q, uPrismN[1]), dot(q, uPrismN[2]))) - uPrismA; o *= mix(.55, 1., smoothstep(-.05, .4, d)); }
  return o;
}
vec3 environment(vec3 d){
  float up = d.y * .5 + .5;
  vec3 c = mix(uAmbient * .35, uSky, smoothstep(.45, 1., up));
  vec3 q = d - vec3(-.35, .86, -.38);
  c += (uSky * 5. + .25) * (1. - smoothstep(.20, .42, max(abs(q.x * .9 + q.z * .2), abs(q.z - q.x * .2))));
  c += (uSky * 2.) * (1. - smoothstep(.02, .16, abs(d.y - .32))) * smoothstep(.1, .9, d.x);
  return c;
}

// The opening lies on draped satin. The folds are photographed; the light, the shadows and the
// hollow each icon presses into the cloth are worked out here.
// The cloth itself never moves. One lamp, high on the upper left, lights the icons and the folds alike, so every shadow falls away from it.
// Soft bars of light and shade, as from leaves or a window high above, travel over it. They cross the folds, so the light runs along each one.
float bar(vec2 q, vec2 across, float bend){ return smoothstep(.10, .90, .5 + .5 * sin(dot(q, across) + bend * sin(dot(q, vec2(-across.y, across.x)) * .55))); }
float daylight(vec2 q){ return .62 * bar(q + uGlide + vec2(.9, 0.), vec2(.98, -.34), .8) + .38 * bar(q + uGlide * 1.5 + vec2(-1.7, .6), vec2(1.52, .30), 1.1); } // what hangs higher casts a shade that travels further
float relief(vec2 uv){ return texture(uSatin, uv).g; }
vec3 shadeSatin(vec3 p){
  vec2 q = p.xz - uSilkAt.xy, press = vec2(0.); float near = 1.;
  float thread = texture(uNoise, vec2(dot(q, vec2(.94, .34)) * .55, dot(q, vec2(-.34, .94)) * 9.)).r - .5; // fine threads, all running one way
  for (int i = 0; i < 3; i++) {
    float s = uTile[i].w, down = 1. - smoothstep(.02, .20, uTile[i].y - s * .10); if (s < .01 || down < .01) continue;
    mat3 r = uTileRot[i]; vec2 a = p.xz - uTile[i].xz, l = (vec3(a.x, 0., a.y) * r).xy;
    vec2 e = abs(l) - s * .52; float d = length(max(e, 0.)) + min(max(e.x, e.y), 0.) - s * .48; if (d > s * 1.6) continue;
    vec2 g = normalize(e.x > 0. && e.y > 0. ? e * sign(l) : e.x > e.y ? vec2(sign(l.x), 0.) : vec2(0., sign(l.y))); g = (r * vec3(g, 0.)).xz; d = max(d, 0.) / s;
    float slope = 1.5 * exp(-d / .10) - .46 * exp(-d / .32); // it dips in at the icon and rises to a soft lip
    float turn = atan(a.y, a.x), crease = textureLod(uNoise, vec2(turn * .21 + float(i) * .37, .13 + d * .035), 3.).r - .5; // creases run out from the weight
    press += down * (g * slope + vec2(-g.y, g.x) * crease * 2.4 * exp(-d / .40) * smoothstep(0., .08, d));
    near *= mix(1., mix(.30, 1., smoothstep(-.01, .16, d)), down);
  }
  vec2 uv = mat2(uSilk.xy, uSilk.zw) * (q - press * .05) + .5;
  vec3 y = pow(texture(uSatin, uv, -.4).rrr, vec3(2.2)), B = .59 * y - .03, A = 2.43 * y - 2.51; // undo the film curve, so the photograph keeps its own tones
  vec3 c = max((-B - sqrt(max(B * B - .56 * A * y, 0.))) / (2. * A), 0.); c = min(c, 1.6); float lum = dot(c, vec3(.3, .59, .11));
  vec2 hem = abs(uv - .5) - .5; c = mix(c, vec3(.0062, .0063, .0066), smoothstep(-.02, .035, max(hem.x, hem.y))); // past the photograph the cloth falls into shadow
  c *= vec3(.985, 1., 1.02) * (1. + thread * .15) * (.32 + 1.20 * daylight(q));
  vec2 to = normalize(uLamp.xz - p.xz), way = mat2(uSilk.xy, uSilk.zw) * to; float here = relief(uv), block = 0.;
  float facing = relief(uv - way * .18) - relief(uv + way * .18); // slopes that rise away from the lamp face it
  for (int i = 1; i < 7; i++) { float t = float(i) * .16; block += smoothstep(-.02, .34, textureLod(uSatin, uv + way * t, 4.).g - here - t * .16) * .30; } // a fold nearer the lamp stands in its way
  c = mix(c, vec3(.030), .22) * clamp(1. + facing * 3.2, .30, 2.2) * mix(1., .34, 1. - exp(-block * 1.5));
  float lean = dot(press, -to);
  c *= clamp(1. - lean * .85, .25, 2.6); c += vec3(.066, .066, .068) * pow(max(-lean, 0.), 1.4) * near * smoothstep(0., .35, lamplit);
  float open = 1. + clamp((uLamp.x + 13.) / 9., -1., 0.); c *= mix(.22, 1., smoothstep(0., .55, open * 1.6 - (p.x + 6.5) / 13.)); // daylight crosses the cloth once, as the page opens
  vec2 sign = (gl_FragCoord.xy / uRes - vec2(.5, 1.)) / (uRes.x > uRes.y * .82 ? vec2(.27, .30) : vec2(.80, .20));
  c *= mix(.14, 1., smoothstep(.45, 1.05, length(sign))); // the cloth rests in shadow behind the studio's signature
  c *= mix(.26, 1., smoothstep(.05, .25, 1. - gl_FragCoord.y / uRes.y)); // and along the top, behind Menu and Studio
  return c * near * mix(.20, 1., lamplit);
}
vec3 shadeMoon(vec3 p, vec3 n, vec3 rd);
vec3 shadeTable(vec3 p, vec3 n, vec3 rd){
  vec3 bump, alb = paper(p.xz, bump);
  float gloss = uGloss; n = bump;
  if (HAS_BOOK && uBook.w > .5) { // a loose sheet, tucked under the ledger
    vec2 q = p.xz - uBillAt.xy; q = vec2(q.x * uBillAt.z - q.y * uBillAt.w, q.x * uBillAt.w + q.y * uBillAt.z) / vec2(.56, 1.12);
    vec2 w = abs(q) * vec2(.56, 1.12) - vec2(.56, 1.12); float edge = max(w.x, w.y + .012 * abs(fract(q.x * 14.) - .5));
    if (edge < 0.) { alb = pow(texture(uBill, q * .5 + .5).rgb, vec3(2.2)) * .22; n = normalize(vec3(bump.x * .35 + .05 * sin(q.y * 2.6), 1., bump.z * .35 + .05 * cos(q.y * 3.1))); gloss = 0.; }
    else alb *= mix(.35, 1., smoothstep(0., .07, edge));
  }
  vec3 d = uLamp - p; float dl = length(d); vec3 l = d / dl;
  float nl = max(dot(n, l), 0.), direct = 0.; vec3 rays = vec3(0.); // rays: the narrow beam, before and after the glass
  if (nl > 0. && l.y > 0.) {
    direct = nl / (dl * dl);
    direct *= lamplit; if (uGloss > .3) direct *= mix(1., window(p.xz), smoothstep(.3, 1., uGloss));
    if (direct > 1e-4 && uMark.x > 0.) {
      vec2 q = p.xz; q.x = uCamFoot.x + (q.x - uCamFoot.x) * (uMarkAt.y - uCamFoot.y) / min(q.y - uCamFoot.y, -.4); q = (q - uMarkAt) / uMark.yz; float r = length(q);
      if (r < 1.1) direct *= 1. + uMark.x * (textureLod(uMarkTex, q * .46 + .5, .6).r * 6.5 - .42 * (1. - smoothstep(.8, 1.1, r)));
    }
    if (HAS_PRISM && uSlit.y > 0.) {
      vec2 q = p.xz - uPrismPos.xz;
      float lane = 1. - smoothstep(uSlit.x - .005, uSlit.x + .008, abs(dot(q, vec2(-uBeamDir.y, uBeamDir.x))));
      lane *= 1. - smoothstep(uDawn - .9, uDawn, dot(q, uBeamDir.xy));
      rays = uLampColor * uBeamGain * .036 / (dl * dl) * lane * max(lamplit * 1.09 - .09, 0.) * uSlit.y; direct *= mix(1., .10, uSlit.y);
    }
  }
  float ao = ambientOcclusion(p); if (HAS_PRISM) { vec2 q = p.xz - uPrismPos.xz; ao *= 1. + uSlit.y * 2.6 * exp(-dot(q, q) * .075); } // a soft pool of light where the glass stands
  vec3 e = uLampColor * direct / (1. + .16 * direct * uLampColor.r) + uAmbient * ao * (.75 + .25 * n.y);
  vec3 fan = thrown; rays += fan * uSlit.y; // what reaches the book stays on the book
  rays *= smoothstep(uHead, uHead * 2.4, 1. - gl_FragCoord.y / uRes.y); // the light rises out of the dark, clear of Menu and the studio's name
  if (p.y < .5) e += (coinLight(p) * max(n.y, 0.) + fan * (1. - uSlit.y));
  if (HAS_MOON && uMoonGlow > 0.) {
    vec3 m = uMoonPos - p; float dm = length(m); m /= dm;
    float g = uMoonGlow * max(dot(n, m) * .8 + .2, 0.) / (1. + dm * dm * .16);
    e += vec3(1.02, .95, .88) * g;
  }
  vec3 c = alb * e + rays * .15 * (.55 + .45 * alb.r / max(uGround.r, .001)); // coloured light needs a neutral ground to stay true
  if (gloss > .001) {
    float nh = max(dot(n, normalize(l - rd)), 0.);
    c += (uLampColor * direct * (pow(nh, 18.) * .011 + pow(nh, 120.) * .010) + environment(reflect(rd, n)) * .0008) * gloss;
  }
  if (uGloss > .3) for (int i = 0; i < 3; i++) if (uHalo[i].a > .001) { // colour lives only inside an icon's own shadow
    vec2 q = abs(p.xz - uTile[i].xz) - uTile[i].w * .5; float d = length(max(q, 0.)) / uTile[i].w - .5;
    c += uHalo[i].rgb * uHalo[i].a * (1. - lamplit) * exp(-max(d, 0.) * 2.6) * (.7 + .6 * alb.r / max(uGround.r, .001) * .5);
  }
  if (HAS_MOON && uMoonGlow > 0.) { // the lacquer is polished, so the Moon hangs in it too
    vec3 r = reflect(rd, normalize(n + vec3(bump.x, 0., bump.z) * .25)), o = p - uMoonPos; vec2 b = sphereHit(o, r, uMoonR);
    if (b.x > 0.) { vec3 at = p + r * b.x; c += shadeMoon(at, (at - uMoonPos) / uMoonR, r) * (.030 + .55 * pow(1. - max(dot(n, -rd), 0.), 4.)); }
  }
  if (HAS_MOON && uDial.y > .001) { // thirty lunar days, set into the table around the Moon
    { // the dial's gold lines, let into the lacquer: brushed round the ring, so the light slides along them
      vec2 q = p.xz - uDialAt.xz; float r = length(q), a = atan(q.x, -q.y) / (2. * PI) + 1., w = max(.0045, length(p - uEye) * .00062), f = fract(a * 30.), g = min(f, 1. - f) * 2. * PI * r / 30., R = uDial.x;
      float ring = 1. - smoothstep(w, w * 2., min(abs(r - R - .17) - .007, min(abs(r - R + .17) - .004, abs(r - R - .215) - .001)));
      ring = max(ring, (1. - smoothstep(w, w * 2., g)) * step(abs(r - R), .17) * .8);
      vec3 m = normalize(uMoonPos + vec3(0., .4, 0.) - p), h = normalize(m - rd); float along = dot(h, vec3(-q.y, 0., q.x) / max(r, .01)), glow = uMoonGlow / (1. + r * r * .10);
      c = mix(c, vec3(1., .60, .235) * (.035 + glow * (.10 + 1.15 * pow(max(1. - along * along, 0.), 26.))), ring * uDial.y);
    }
    vec2 q = p.xz - uDialAt.xz; float r = length(q), a = atan(q.x, -q.y) / (2. * PI); a = fract(a + 1.);
    float id = floor(a * 30.), f = fract(a * 30.) - .5;
    vec2 k = vec2(f * 2. * PI * r / 30., r - uDial.x);
    float big = step(.5, 1. - min(mod(id, 15.), 1.)), here = 1. - smoothstep(.4, .6, abs(id - uDial.z));
    float dotR = mix(.035, .06, max(big, here)), aa = .008;
    float on = 1. - smoothstep(dotR - aa, dotR + aa, length(k));
    float past = step(id, uDial.z);
    c = mix(c, vec3(1., .78, .5) * (.085 + .36 * past + 2.2 * here), on * uDial.y);
    c += vec3(1., .72, .4) * here * uDial.y * .07 / (.02 + dot(k, k) * 9.) * .12;
  }
  return c;
}

// ---------- surroundings ----------
vec3 lampGlow(vec3 o, vec3 d, float far){
  if (uLampGlow < .001) return vec3(0.);
  vec3 l = uLamp - o; float t = dot(l, d);
  if (t < 0. || t > far) return vec3(0.);
  float r = length(l - d * t);
  return normalize(uLampColor) * uLampGlow * (7. * (1. - smoothstep(.028, .045, r)) + .010 / (.004 + r * r) + .05 / (.12 + r * r));
}

// ---------- hits ----------
struct Hit { float t; int id; vec3 n; vec2 q; };
void hitTable(vec3 o, vec3 d, inout Hit h){
  if (d.y > -1e-4) return;
  float t1 = -o.y / d.y;
  if (t1 > 0. && t1 < h.t) h = Hit(t1, 1, vec3(0., 1., 0.), vec2(0.));
}
void hitCoin(vec3 o, vec3 d, inout Hit h){
  if (!HAS_COIN || uCoinR < .01) return;
  o = (o - uCoinPos) * uCoinRot; d = d * uCoinRot;
  vec2 b = sphereHit(o, d, coinBound());
  if (b.y < 0. || b.x > h.t) return;
  float t = max(b.x, .004);
  for (int i = 0; i < 64; i++) {
    float s = coinMap(o + d * t);
    if (s < .0006) {
      if (t > h.t) return;
      vec3 p = o + d * t, n = coinNormal(p); vec2 q; coinFlat(p.xz, q);
      if (abs(n.y) > .6) {
        vec2 f = vec2(sign(n.y), 1.), c = q * f / uCoinR * .5 + .5; float e = 1. / 1024.;
        vec2 g = vec2(texture(uCoinTex, c + vec2(e, 0.)).r - texture(uCoinTex, c - vec2(e, 0.)).r,
                      texture(uCoinTex, c + vec2(0., e)).r - texture(uCoinTex, c - vec2(0., e)).r) * f;
        n = normalize(n - vec3(g.x, 0., g.y) * 2.1);
      } else if (uCoinN < 1.5 || length(q) > uCoinR - .02) {
        float a = atan(q.y, q.x) * 90.; n = normalize(n + vec3(-n.z, 0., n.x) * sin(a) * .55);
      }
      h = Hit(t, 3, uCoinRot * n, q * vec2(sign(p.y), 1.)); return;
    }
    t += s; if (t > b.y) return;
  }
}
void hitBook(vec3 o, vec3 d, inout Hit h){
  if (!HAS_BOOK || uBook.w < .5) return;
  o = (o - uBook.xyz) * uBookRot; d = d * uBookRot; float a, b; if (!bookBox(o, d, .02, a, b) || a > h.t) return;
  float t = max(a, .002);
  for (int i = 0; i < 80; i++) {
    vec3 p = o + d * t; float s = bookMap(p);
    if (s < .0007) {
      if (t > h.t) return;
      vec2 e = vec2(.0022, -.0022); vec3 n = normalize(e.xyy * bookMap(p + e.xyy) + e.yyx * bookMap(p + e.yyx) + e.yxy * bookMap(p + e.yxy) + e.xxx * bookMap(p + e.xxx));
      float pages, c = bookBody(p, pages); h = Hit(t, p.y > .4 && emblem(p.xz) < .003 && p.y > .4535 ? 12 : pages < c ? 11 : 10, uBookRot * n, p.xz); return;
    }
    t += s; if (t > b) return;
  }
}
void hitPages(vec3 o, vec3 d, inout Hit h){
  if (!HAS_PAGES || uPages.w < .5) return;
  o = (o - uPages.xyz) * uPagesRot; d = d * uPagesRot; float a, b, c = 0., s = 1.; if (!pagesBox(o, d, a, b) || a > h.t) return;
  float t = max(a, .002);
  for (int i = 0; i < 48; i++) { s = pagesMap(o + d * t, c); t += s; if (s < .0008 || t > b) break; }
  if (s >= .0008 || t > h.t) return;
  vec3 p = o + d * t; vec2 e = abs(p.xz) - LEAF; bool board = c < .0012, top = board ? p.y > .036 : p.y > leafTop(p.x) - .006; // the shapes are simple enough to know which way each face looks
  vec3 n = top ? vec3(board ? 0. : (leafTop(p.x - .004) - leafTop(p.x + .004)) / .008, 1., 0.) : e.x > e.y ? vec3(sign(p.x), 0., 0.) : vec3(0., 0., sign(p.z));
  h = Hit(t, board ? 15 : top ? 13 : 14, uPagesRot * normalize(n), p.xz);
}
void hitMoon(vec3 o, vec3 d, inout Hit h){
  if (!HAS_MOON || uMoonR < .01) return;
  vec2 b = sphereHit(o - uMoonPos, d, uMoonR);
  if (b.x > .001 && b.x < h.t) h = Hit(b.x, 4, (o + d * b.x - uMoonPos) / uMoonR, vec2(0.));
}
void hitTiles(vec3 o, vec3 d, inout Hit h){
  int which = -1;
  for (int i = 0; i < 4; i++) {
    float s = uTile[i].w; if (s < .01) continue;
    vec3 c = o - uTile[i].xyz; vec2 b = sphereHit(c, d, s * 1.32);
    if (b.y < 0. || b.x > h.t) continue;
    vec3 lo = c * uTileRot[i], ld = d * uTileRot[i]; float t = max(b.x, .004), m = 1.;
    for (int k = 0; k < 72; k++) { m = tileMap(lo + ld * t, s); if (m < .0006) break; t += m; if (t > b.y) break; }
    if (m < .0006 && t < h.t) { h.t = t; which = i; }
  }
  if (which < 0) return; // the nearest one is finished once, after the search
  float s = uTile[which].w; vec3 p = (o + d * h.t - uTile[which].xyz) * uTileRot[which]; vec2 e = vec2(.0015, -.0015);
  vec3 n = normalize(e.xyy * tileMap(p + e.xyy, s) + e.yyx * tileMap(p + e.yyx, s) + e.yxy * tileMap(p + e.yxy, s) + e.xxx * tileMap(p + e.xxx, s));
  if (n.z > .7) { // the artwork stands proud of the tile
    vec2 q = p.xy / s, f = vec2(.006, 0.);
    vec2 g = vec2(textureLod(uIcons, iconUv(which, q + f, 2.), 1.).r - textureLod(uIcons, iconUv(which, q - f, 2.), 1.).r, textureLod(uIcons, iconUv(which, q + f.yx, 2.), 1.).r - textureLod(uIcons, iconUv(which, q - f.yx, 2.), 1.).r);
    n = normalize(n - vec3(g, 0.) * .85);
  }
  h = Hit(h.t, 6 + which, uTileRot[which] * n, p.z > s * .11 ? p.xy / s : vec2(9.));
}
// Polished edges catch light: bend the normal where two faces meet.
vec3 prismNormal(vec3 p, int face){
  vec3 n = vec3(0.); float w = uPrismA * .055;
  for (int i = 0; i < 3; i++) n += vec3(uPrismN[i].x, 0., uPrismN[i].y) * smoothstep(-w, 0., dot(uPrismN[i], p.xz) - uPrismA) * (face == i ? 1.6 : 1.);
  n.y += smoothstep(-w, 0., p.y - uPrismH) * (face == 3 ? 1.6 : 1.) - (face == 4 ? 1.6 * (1. - smoothstep(0., w, p.y - .004)) : 0.);
  return normalize(n);
}
void hitPrism(vec3 o, vec3 d, bool inside, inout Hit h){
  if (!HAS_PRISM || uPrismA < .01) return;
  o -= uPrismPos; float tn = -1e4, tf = 1e4; int fn = 0, ff = 0;
  for (int i = 0; i < 5; i++) {
    vec3 n = i < 3 ? vec3(uPrismN[i].x, 0., uPrismN[i].y) : vec3(0., i == 3 ? 1. : -1., 0.);
    float a = i < 3 ? uPrismA : i == 3 ? uPrismH : -.004, dn = dot(n, d), s = a - dot(n, o);
    if (abs(dn) < 1e-5) { if (s < 0.) return; continue; }
    float t = s / dn;
    if (dn < 0.) { if (t > tn) { tn = t; fn = i; } } else if (t < tf) { tf = t; ff = i; }
  }
  if (tn > tf) return;
  float t = inside ? tf : tn;
  if (t > (inside ? 0. : .001) && t < h.t) h = Hit(t, 5, prismNormal(o + d * t, inside ? ff : fn), vec2(0.));
}

vec3 shadeTile(vec3 p, vec3 n, vec2 q, int i, vec3 rd){
  vec3 base = TILE_SIDE[i]; float metal = i < 3 ? 1. : 0., face = q.x < 5. ? 1. : 0.;
  if (face > .5) { float lod = max(0., log2(length(p - uEye) * 2. / (uRes.y * uFocal) * 250. / uTile[i].w) - .4); base = pow(textureLod(uIcons, iconUv(i, q, 0.), lod).rgb, vec3(2.2)); metal = textureLod(uIcons, iconUv(i, q, 2.), lod).g; }
  vec3 l = uLamp - p; float dl = length(l); l /= dl;
  float nl = max(dot(n, l), 0.), light = 0.;
  if (nl > 0.) { light = 1. / (dl * dl) * lamplit; }
  vec3 hv = normalize(l - rd), lamp = uLampColor * light / (1. + .42 * light * uLampColor.r), env = environment(reflect(rd, n));
  float nh = max(dot(n, hv), 0.), fr = .04 + .5 * pow(1. - max(dot(n, -rd), 0.), 5.);
  // the paintings already carry some of their own shading, so they need less fall-off than bare material
  vec3 c = base * mix(1., .80, metal * face) * (lamp * mix(nl, .5 + .5 * nl, .35) * 1.05 + uAmbient * (1.25 + .25 * n.y) + .04 + uSlit.y * (HAS_PRISM ? .34 : 0.));
  vec3 sheen = mix(base, vec3(dot(base, vec3(.3, .59, .11))), .30); // polished metal is paler where it shines
  c += mix(vec3(fr * .5), sheen * mix(1.25, .34, face), metal) * (lamp * nl * mix(pow(nh, 220.) * 5., pow(nh, 36.) * 1.5, metal) + env * mix(.35, .55, metal));
  if (HAS_MOON && uMoonGlow > 0.) { vec3 m = uMoonPos - p; float dm = length(m); m /= dm; c += (base * (.35 + .65 * max(dot(n, m), 0.)) + base * metal * pow(max(dot(n, normalize(m - rd)), 0.), 30.) * 1.5) * uMoonGlow * vec3(1.02, .95, .88) / (1. + dm * dm * .16); }
  if (HAS_MOON && uGloss < .3) c += base * uHalo[i].a * (.8 + .2 * n.y); // under the Moon alone an icon would dim with the month, so it keeps a little light of its own
#ifndef HOME
  if (p.y < 1.1) c += (.02 + base * .5) * thrown * .5;
#endif
#ifdef HOME
  if (face < .5) c *= mix(.42, 1., smoothstep(-.5, .35, dot(n, l))) * smoothstep(.0, .30, dot(n, -rd)); // the edges turned from the lamp are in their own shade
#endif
  return c * mix(.55, 1., max(smoothstep(0., uTile[i].w * .5, p.y), smoothstep(.2, .8, n.y)));
}
vec3 shadeBook(vec3 p, vec3 n, int id, vec3 rd){
  vec3 q = (p - uBook.xyz) * uBookRot, m = n * uBookRot; bool top = m.y > .6;
  vec3 l = uLamp - p; float dl = length(l); l /= dl; float shade = lamplit * mix(1., window(p.xz), .8), ao = 1.;
  vec2 g = top ? q.xz : abs(m.x) > abs(m.z) ? q.zy : q.xy;
  if (id == 10) {
    vec3 f1 = texture(uNoise, g * .95).rgb - .5, f2 = texture(uNoise, mat2(.8, .6, -.6, .8) * g * 1.9 + .3).rgb - .5; vec3 base = vec3(.0235, .0200, .0180) * (1. + f1.r * .5);
    vec2 w = f1.gb * .34 + f2.gb * .26; float spec = .05;
    if (top) {
      float e = emblem(q.xz); ao = mix(.35, 1., smoothstep(-.01, .11, e));
      vec3 a = l * uBookRot; float res = 1., t = .012; // the mark's own shadow on the leather
      for (int i = 0; i < 12; i++) { vec3 s = q + a * t; if (s.y > .502) break; float h = emblem(s.xz); res = min(res, .5 + h / (.006 + t * uLampSize * .25)); t += max(h, .006) / max(length(a.xz), .05); }
      shade *= smoothstep(0., 1., sat(res));
      vec2 s = abs(q.xz) - BOOK + .125; float seam = plate(q.xz, BOOK - .125, .05), along = s.x > s.y ? q.z : q.x, dash = abs(fract(along * 17.) - .5);
      float groove = 1. - smoothstep(.006, .022, abs(seam)), thread = (1. - smoothstep(.0040, .0075, abs(seam))) * (1. - smoothstep(.31, .37, dash));
      float hinge = (q.x + BOOK.x - .24) / .035; w.x += hinge * exp(-hinge * hinge) * .5; ao *= 1. - .35 * exp(-hinge * hinge);
      base = mix(base * (1. - .45 * groove), vec3(.30, .155, .068), thread); w *= 1. - thread; w += vec2(step(s.y, s.x), step(s.x, s.y)) * seam * 40. * thread;
      w.x = -w.x; w.y = -w.y; m = normalize(vec3(m.x + w.x, m.y, m.z + w.y));
    } else m = normalize(m + vec3(w.x, w.y, w.x) * .6);
    n = uBookRot * m; float nl = max(dot(n, l), 0.), nh = max(dot(n, normalize(l - rd)), 0.); vec3 lamp = uLampColor * shade / (dl * dl);
    return base * (lamp * nl / (1. + .16 * uLampColor.r / (dl * dl)) + uAmbient * ao * (.75 + .25 * n.y)) + lamp * nl * (pow(nh, 14.) * .018 + pow(nh, 70.) * .035) * ao + environment(reflect(rd, n)) * .006 * ao;
  }
  vec3 base = id == 12 ? vec3(.90, .53, .29) : vec3(.86, .50, .21); float tone = 1.;
  if (id == 11) { float y = q.y * 210. + texture(uNoise, vec2(g.x * .11, q.y * 1.7)).r * 3.; tone = .42 + .58 * smoothstep(.15, .75, abs(fract(y * .5) - .5) * 2.); m = normalize(m + vec3(0., sin(y * 3.14159) * .35, 0.)); }
  else { // brushed bronze: hairlines along the bars, and a slow wave so the reflection rolls across the metal
    float s = texture(uNoise, vec2(q.x * .35 + q.z * .02, q.z * 7.)).r - .5; tone = 1. + s * .10; m = normalize(m + vec3(.20 * sin(q.x * 2.1 + q.z * 1.3 + .6), 0., .16 * sin(q.z * 2.4 - q.x * .9 + 1.9) + s * .05));
  }
  n = uBookRot * m; float nl = max(dot(n, l), 0.), nh = max(dot(n, normalize(l - rd)), 0.); vec3 lamp = uLampColor * shade / (dl * dl); lamp /= 1. + .30 * lamp.r;
  vec3 env = environment(reflect(rd, n));
  if (id == 11) return base * tone * (lamp * nl * .7 + uAmbient * (.55 + 3.2 * exp(-pow((g.x - .35) / .62, 2.))) * smoothstep(0., .12, p.y) + env * .2); // gilt edges, with the room's light caught in the middle
  return base * tone * (lamp * nl * (.13 + pow(nh, 10.) * .85 + pow(nh, 70.) * 1.6) + env * .42 + uAmbient * .22);
}
// Cream paper, printed; the edges are painted in the blue and gold of the app's own icon, and the boards are its magenta.
vec3 shadePages(vec3 p, vec3 n, vec2 q, int id, vec3 rd){
  float a = abs(q.x) / LEAF.x, ao = 1., print = 1.; vec3 base, l = fanFrom(p);
  if (id == 13) {
    float lod = max(0., log2(length(p - uEye) * 2. / (uRes.y * uFocal) * 2048. / (LEAF.x * 2.)) - .7);
    base = pow(textureLod(uPageTex, clamp(q / LEAF * .5 + .5, .001, .999), lod).rgb, vec3(2.2)) * (1. + (texture(uNoise, q * 1.7).r - .5) * .06); ao = mix(.30, 1., smoothstep(0., .17, a));
  } else if (id == 14) { float y = (p.y - uPages.y) * 260. + q.x * 3.; base = (q.x < 0. ? vec3(.035, .20, .62) : vec3(.86, .46, .07)) * (.62 + .38 * smoothstep(.1, .8, abs(fract(y * .5) - .5) * 2.)); ao = smoothstep(-.03, .16, p.y); }
  else { base = vec3(.40, .010, .095); ao = .75; }
  vec2 from = p.xz - uPrismPos.xz; float pool = 1. + uSlit.y * 1.5 * exp(-dot(from, from) * .06);
  vec3 c = base * mix(vec3(dot(uAmbient, vec3(.3, .59, .11))) * vec3(1.06, 1., .90), uAmbient, .25) * 1.45 * ao * pool * (.62 + .38 * n.y + .55 * dot(n, vec3(-.45, 0., -.35)));
  vec3 fan = thrown * uSlit.y; // light at a slant falls harder where the page leans towards it
  if (fan.r + fan.g + fan.b > 1e-4) c += fan * (.03 + base) * .135 * clamp(dot(n, l) / l.y, 0., 1.9);
  if (id != 13) c += (environment(reflect(rd, n)) * .10) * base;
  return c;
}
vec3 shadeMoon(vec3 p, vec3 n, vec3 rd){
  vec3 m = n * uMoonRot; // selenographic frame: +z faces Earth, +y north
  float lon = atan(m.x, m.z), lat = asin(clamp(m.y, -1., 1.));
  vec2 c = vec2(lon / (2. * PI) + .5, .5 - lat / PI);
  vec3 s = texture(uMoonTex, c, -.6).rgb; vec2 g = (s.gb * 2. - 1.) * 1.25;
  vec3 east = normalize(vec3(m.z, 0., -m.x) + vec3(1e-5, 0., 0.)), north = cross(m, east);
  vec3 b = uMoonRot * normalize(m - east * g.x - north * g.y);
  vec3 toLamp = uLamp - p; float dl = length(toLamp); toLamp /= dl;
  vec3 l = normalize(mix(toLamp, uSun, uSunMix));
  float hz = dot(n, l), mu0 = max(dot(b, l), 0.) * smoothstep(-.03, .05, hz), mu = max(dot(n, -rd), .02);
  float lit = mix(mu0, 2. * mu0 / (mu0 + mu + .05), .55);
  float power = mix(1. / (dl * dl), 1., uSunMix);
  vec3 col = mix(uLampColor / (1. + .30 * uLampColor.r / (dl * dl)), vec3(1.15, 1.10, 1.02) * 1.5, uSunMix) * lit * power;
  float shade = uSunMix > .5 ? 1. : lamplit;
  return s.r * vec3(1., .965, .91) * (col * shade * .82 + uAmbient * (.10 + .5 * max(-n.y, 0.) * uGround + .25 * (n.y * .5 + .5)) );
}

#ifdef HOME
// The opening holds only satin and icons, so it gets a small program of its own and appears quickly.
vec3 trace(vec3 o, vec3 d){
  Hit h = Hit(d.y < -1e-4 ? -o.y / d.y : 1e4, d.y < -1e-4 ? 1 : 0, vec3(0., 1., 0.), vec2(0.));
  hitTiles(o, d, h); if (h.id == 0) return environment(d);
  vec3 p = o + d * h.t, l = uLamp - p; float dl = length(l); l /= dl; lamplit = dot(h.n, l) > -.05 ? 1. : 0.;
  if (lamplit > 1e-4) lamplit *= tileShadow(p + h.n * (h.id < 6 ? .004 : .02), l, dl);
  if (h.id >= 6) return shadeTile(p, h.n, h.q, h.id - 6, d);
  return mix(mix(uAmbient * .35, uSky, .04) * .4, shadeSatin(p), exp(-max(h.t - max(11., o.y * 1.3), 0.) * .06));
}
#else
vec3 trace(vec3 o, vec3 d){
  vec3 result = vec3(0.);
  for (int ch = 0; ch < (HAS_PRISM ? 3 : 1); ch++) {
    vec3 ro = o, rd = d, thr = vec3(1.), col = vec3(0.); bool inside = false, glass = false;
    for (int b = 0; b < (HAS_PRISM ? 8 : HAS_COIN ? 4 : 1); b++) { // only glass and the coin pass light on
      Hit h = Hit(1e4, 0, vec3(0., 1., 0.), vec2(0.));
      hitPrism(ro, rd, inside, h);
      if (!inside) { hitMoon(ro, rd, h); hitCoin(ro, rd, h); hitTiles(ro, rd, h); hitBook(ro, rd, h); hitPages(ro, rd, h); hitTable(ro, rd, h); col += thr * lampGlow(ro, rd, h.t); }
      vec3 p = ro + rd * h.t; if (HAS_PRISM && inside && uSlit.y > 0.) col[ch] += thr[ch] * beamInside(ro - uPrismPos, rd, h.t, ch) * uSlit.y * 1.1;
      if (h.id == 0) { col += thr * (glass ? glassRoom(rd) : environment(rd)); break; }
      vec3 seen = p; // where to ask for the prism's colours: here or, for the glass, on the table it mirrors
      if (HAS_PRISM && h.id == 5) { vec3 rf = reflect(rd, h.n); seen = inside || rf.y > -.02 ? vec3(0., 9., 0.) : p - rf * p.y / rf.y; }
      thrown = seen.y < 1.1 ? prismLight(seen) : vec3(0.);
      if (HAS_PAGES && h.id != 5 && thrown.r + thrown.g + thrown.b > 1e-4) { vec3 l = fanFrom(p); if (h.id < 13) l.y *= .3; thrown *= pagesShadow(p + h.n * .006, l); } // what reaches the book stays on the book
      if (h.id >= 13) { col += thr * shadePages(p, h.n, h.q, h.id, rd); break; }
      if (h.id != 5) {
        vec3 l = uLamp - p; float dl = length(l); l /= dl; lamplit = dot(h.n, l) > -.05 ? 1. : 0.;
        if (lamplit > 0. && h.id != 4) lamplit = moonShadow(p, l, dl) * prismShadow(p, l, dl);
        if (lamplit > 1e-4) lamplit *= coinShadow(p + h.n * (h.id < 3 ? .004 : h.id == 3 ? .02 : .01), l, dl);
        if (lamplit > 1e-4 && h.id != 4) lamplit *= bookShadow(p + h.n * .012, l, dl);
        if (lamplit > 1e-4) lamplit *= tileShadow(p + h.n * (h.id < 6 ? .004 : .02), l, dl);
      }
      if (h.id <= 2) { 
        vec3 c = uSilkAt.z < .999 ? shadeTable(p, h.n, rd) : vec3(0.); if (uSilkAt.z > .001) c = mix(c, shadeSatin(p), uSilkAt.z);
        col += thr * mix(mix(uAmbient * .35, uSky, .04) * .4, c, exp(-max(h.t - max(11., o.y * 1.3), 0.) * .06)); break;
      }
      if (h.id >= 10) { col += thr * shadeBook(p, h.n, h.id, rd); break; }
      if (h.id >= 6) { col += thr * shadeTile(p, h.n, h.q, h.id - 6, rd); break; }
      if (h.id == 4) { col += thr * shadeMoon(p, h.n, rd); break; }
      if (h.id == 3) {
        vec3 v = -rd, l = uLamp - p; float dl = length(l); l /= dl; vec3 hv = normalize(l + v);
        float nh = max(dot(h.n, hv), 0.), nl = max(dot(h.n, l), 0.), nv = max(dot(h.n, v), .001);
        float a2 = .016, k = nh * nh * (a2 - 1.) + 1., spec = min(a2 / (PI * k * k), 3.);
        float relief = textureLod(uCoinTex, h.q / uCoinR * .5 + .5, 1.).g;
        bool face = abs(dot(h.n, uCoinRot[1])) > .55; float metal = face ? textureLod(uCoinTex, h.q / uCoinR * .5 + .5, .5).b : 1.;
        vec3 base = mix(vec3(.050, .052, .060), uCoinTint, metal), f = base + (1. - base) * pow(1. - nv, 5.) * .7;
        float sh = nl > 0. ? lamplit : 0.;
        col += thr * f * uLampColor * nl / (dl * dl) * sh * (spec * mix(.26, .46, metal) + mix(.03, .26, metal)) * relief / (1. + .35 * uLampColor.r * nl / (dl * dl));
        col += thr * f * uAmbient * .25 * relief;
        thr *= f * mix(.62, .82, relief);
        ro = p + h.n * .006; rd = reflect(rd, h.n); if (rd.y < 0. && ro.y < .02) { rd.y = -rd.y; }
        if (b > 2) { col += thr * environment(rd) * .5; break; }
        continue;
      }
      // glass
      glass = true;
      float ior = uIor[ch]; vec3 n = inside ? -h.n : h.n; if (dot(n, rd) > 0.) n = normalize(n - rd * (dot(n, rd) + .02));
      float eta = inside ? ior : 1. / ior, cs = -dot(n, rd), k = 1. - eta * eta * (1. - cs * cs);
      float r0 = pow((ior - 1.) / (ior + 1.), 2.), fr = k < 0. ? 1. : r0 + (1. - r0) * pow(1. - (inside ? sqrt(max(k, 0.)) : cs), 5.);
      if (!inside) {
        vec3 l = normalize(uLamp - p), rf = reflect(rd, n);
        col += thr * fr * glassRoom(rf); col += thr * fr * thrown * uSlit.y * .15;
        col += thr * uLampColor * .016 * pow(max(dot(rf, l), 0.), 900.) * 6.;
        col += thr * lampGlow(p, rf, 1e4) * fr;
      }
      if (k < 0.) { rd = reflect(rd, n); ro = p + n * .0008; thr *= .97; }
      else { rd = normalize(eta * rd + (eta * cs - sqrt(k)) * n); ro = p - n * .0008; inside = !inside; thr *= (1. - fr) * vec3(.985, .995, .99); }
      if (b == 7) col += thr * glassRoom(rd);
    }
    if (!HAS_PRISM || !glass) return col;
    result[ch] = col[ch];
  }
  return result;
}
#endif

void main(){
  vec2 p = (gl_FragCoord.xy + uJitter - .5 * uRes) / uRes.y * 2. - uShift;
  vec3 rd = normalize(uCam * vec3(p, uFocal));
  vec3 c = trace(uEye, rd);
  outColor = vec4(min(max(c, 0.), 40.), 1.);
}`;

// One table, several programs. Each place compiles only the objects that can appear there, so it is ready sooner.
const HOLDS = { home: [], studio: [], expenses: ['COIN', 'BOOK'], aura: ['MOON'], lumen: ['PRISM', 'PAGES'], all: ['COIN', 'MOON', 'PRISM', 'BOOK', 'PAGES'] };
export const programFor = place => scene.replace('precision highp float;', `${place === 'home' ? '#define HOME\n' : ''}${HOLDS.all.map(o => `#define HAS_${o} ${HOLDS[place].includes(o)}\n`).join('')}precision highp float;`);

export const blend = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D uNew, uOld; uniform float uAmount;
void main(){ o = mix(texture(uOld, uv), texture(uNew, uv), uAmount); }`;

export const down = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D uTex; uniform vec2 uPixel; uniform float uCut;
void main(){ vec3 s = vec3(0.);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec3 c = texture(uTex, uv + vec2(x, y) * uPixel).rgb; float l = max(c.r, max(c.g, c.b)); s += c * (uCut > 0. ? max(l - uCut, 0.) / (l + 1.) : 1.) * (x == 0 ? 2. : 1.) * (y == 0 ? 2. : 1.); }
  o = vec4(s / 16., 1.); }`;

export const finish = `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform sampler2D uTex, uB0, uB1, uB2; uniform vec2 uPixel; uniform float uExposure, uSmooth, uVeil, uBloom; uniform vec3 uVeilColor; uniform vec4 uSoft[3]; // an icon that steps back: its middle, its reach and how far out of focus it is
float luma(vec3 c){ return dot(c / (1. + c), vec3(.3, .59, .11)); }
vec3 curve(vec3 x){ return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
void main(){
  vec3 c = texture(uTex, uv).rgb;
  if (uSmooth > 0.) { // edge filter while the picture is moving; still frames accumulate instead
    vec3 n = texture(uTex, uv + vec2(0., uPixel.y)).rgb, s = texture(uTex, uv - vec2(0., uPixel.y)).rgb, e = texture(uTex, uv + vec2(uPixel.x, 0.)).rgb, w = texture(uTex, uv - vec2(uPixel.x, 0.)).rgb;
    float ln = luma(n), ls = luma(s), le = luma(e), lw = luma(w), lc = luma(c), range = max(max(ln, ls), max(max(le, lw), lc)) - min(min(ln, ls), min(min(le, lw), lc));
    c = mix(c, (n + s + e + w + c * 2.) / 6., smoothstep(.04, .16, range) * uSmooth);
  }
  for (int i = 0; i < 3; i++) {
    if (uSoft[i].w < .01) continue;
    vec2 wide = vec2(uPixel.y / uPixel.x, 1.); float k = 1. - smoothstep(.72, 1., length((uv - uSoft[i].xy) * wide) / uSoft[i].z); if (k < .01) continue;
    vec3 sum = c; for (int j = 1; j < 20; j++) { float a = float(j) * 2.39996; sum += texture(uTex, uv + vec2(cos(a), sin(a)) * sqrt(float(j) / 19.) * .0038 * uSoft[i].w * k / wide).rgb; }
    c = sum / 20.;
  }
  c += (texture(uB0, uv).rgb * .5 + texture(uB1, uv).rgb * .55 + texture(uB2, uv).rgb * .6) * uBloom;
  vec2 q = uv - .5; c *= 1. - dot(q, q) * .55;
  c = curve(c * uExposure); c = pow(c, vec3(1. / 2.2));
  c = mix(c, uVeilColor, uVeil);
  float d = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5;
  o = vec4(c + d / 255., 1.);
}`;
