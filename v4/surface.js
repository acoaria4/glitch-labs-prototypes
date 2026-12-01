import * as THREE from './vendor/three.module.js';

const appIds = ['expenses', 'aura', 'lumen'];
const lightColors = [
  { near: '#f1d9b5', far: '#8191ab', reflection: '#fff0cc' },
  { near: '#ffc06a', far: '#bc682b', reflection: '#ffebc5' },
  { near: '#ff4d9d', far: '#427bea', reflection: '#f2c870' },
];

const fieldShader = `
  uniform vec4 satinAnchors[3];
  uniform float satinWeights[3];
  uniform vec2 satinSteering[3];
  uniform vec3 satinNearColor[3];
  uniform vec3 satinFarColor[3];
  uniform vec3 satinReflection[3];
  uniform float satinTime;
  varying vec3 vSatinPosition;
  varying vec2 vSatinUv;

  float satinHash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float satinNoise(vec2 p) {
    vec2 cell = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(satinHash(cell), satinHash(cell + vec2(1.0, 0.0)), f.x),
               mix(satinHash(cell + vec2(0.0, 1.0)), satinHash(cell + vec2(1.0)), f.x), f.y);
  }
  float satinFbm(vec2 p) {
    return satinNoise(p) * 0.57 + satinNoise(p * 2.03 + 8.7) * 0.29 + satinNoise(p * 4.09 - 3.1) * 0.14;
  }
  float satinTileDistance(vec2 q) {
    vec2 corner = abs(q) - vec2(0.32);
    return length(max(corner, 0.0)) + min(max(corner.x, corner.y), 0.0) - 0.15;
  }
  vec3 satinLight(vec2 position, float foldLight) {
    vec3 light = vec3(0.0);
    mat2 foldRotation = mat2(0.966, -0.259, 0.259, 0.966);
    for (int i = 0; i < 3; i++) {
      float weight = satinWeights[i];
      vec2 q = (position - satinAnchors[i].xy) / max(satinAnchors[i].zw, vec2(1.0));
      vec2 fromContact = q + vec2(0.10, 0.49);
      float reach = weight > 0.001 ? 1.25 : 0.93;
      vec2 bounds = weight > 0.001 ? q : fromContact;
      if (max(abs(bounds.x), abs(bounds.y)) > reach) continue;

      vec2 core = foldRotation * fromContact / vec2(0.62, 0.17);
      float closePool = exp(-dot(core, core) * 1.55);
      light += satinNearColor[i] * closePool * mix(0.016, 0.037, foldLight);
      if (weight < 0.001) continue;

      vec2 steering = satinSteering[i];
      vec2 travel = vec2(0.31, 0.31) * steering;
      vec2 cloud = q - travel - vec2(0.06, 0.03);
      cloud.x -= cloud.y * 0.18;
      float drift = satinTime * 0.022;
      vec2 warp = vec2(satinFbm(cloud * 1.85 + vec2(drift, -drift * 0.7)),
                       satinFbm(cloud * 1.95 - vec2(drift * 0.6, drift))) - 0.5;
      cloud += warp * 0.35;

      float cloudWeight = smoothstep(0.0, 0.50, weight);
      vec2 cloudSize = mix(vec2(0.70, 0.77), vec2(0.82, 0.89), cloudWeight);
      vec2 shape = cloud / cloudSize;
      float radius = dot(shape, shape);
      float falloff = 1.0 - smoothstep(0.08, 1.95, radius);
      // Keep the opposite corner softly lit when the cloud moves along both axes.
      float cornerWeight = smoothstep(0.22, 0.63, min(abs(steering.x), abs(steering.y)));
      vec2 centeredShape = (q + warp * 0.20) / cloudSize;
      float centeredFalloff = 1.0 - smoothstep(0.08, 1.95, dot(centeredShape, centeredShape));
      falloff = mix(falloff, max(falloff, centeredFalloff), cornerWeight * 0.65);
      float cornerLift = 1.0 + 0.08 * cornerWeight * smoothstep(0.16, 0.72, dot(q, steering));
      float noise = satinFbm(cloud * 3.8 + vec2(drift * 0.8, -drift));
      float density = mix(0.82, 1.0, smoothstep(0.17, 0.78, noise));
      float tileDistance = satinTileDistance(q);
      float feather = 1.0 - smoothstep(0.05, 0.58, tileDistance + warp.x * 0.07);
      float coverage = cloudWeight * falloff * feather * density * cornerLift;
      float edgeFade = smoothstep(0.035, 0.34, tileDistance);
      float colorMix = mix(edgeFade, smoothstep(-0.38, 0.55, cloud.y), 0.18);
      vec3 tint = mix(satinNearColor[i], satinFarColor[i], colorMix);
      float nearLight = mix(1.36, 1.0, edgeFade);
      light += tint * coverage * nearLight * mix(0.10, 0.18, foldLight);

      // A narrow crescent picks up color where the tile meets the satin.
      vec2 reflectionDirection = normalize(vec2(0.10 + steering.x * 0.72, -0.60 + steering.y * 0.32));
      float facing = dot(q, reflectionDirection) / max(length(q), 0.001);
      float crescent = smoothstep(0.49, 0.97, facing);
      float strip = (tileDistance - 0.065) / 0.026;
      float reflection = exp(-strip * strip) * crescent * cloudWeight;
      light += satinReflection[i] * reflection * mix(0.026, 0.057, foldLight);
    }
    return light;
  }
  float satinQuietZone(vec2 position) {
    float quiet = 0.0;
    for (int i = 0; i < 3; i++) {
      vec2 q = (position - satinAnchors[i].xy) / max(satinAnchors[i].zw, vec2(1.0));
      quiet = max(quiet, 1.0 - smoothstep(0.37, 1.45, length(q / vec2(1.19, 0.83))));
    }
    return quiet;
  }
  float satinContact(vec2 position) {
    float contact = 0.0;
    for (int i = 0; i < 3; i++) {
      vec2 q = (position - satinAnchors[i].xy) / max(satinAnchors[i].zw, vec2(1.0));
      contact = max(contact, (1.0 - smoothstep(-0.015, 0.035, satinTileDistance(q))) * 0.76);
    }
    return contact;
  }
`;

function heightAt(x, y, width, height) {
  const scale = Math.max(width, height * 0.95);
  const u = (x - width / 2) / scale;
  const v = (y - height / 2) / scale;
  const diagonal = u * 0.63 - v;
  const phase = (diagonal + Math.sin(u * 4.2 + v * 2.6) * 0.055 + Math.cos(u * 8 - v * 3) * 0.025) * 25;
  const amplitude = Math.min(width, height) * 0.011;
  return -70 + amplitude * (
    Math.sin(phase) * 0.72 + Math.sin(phase * 0.49 + 1.25) * 0.44 + Math.sin(phase * 1.71 - 0.6) * 0.12
  );
}

export async function createSatinSurface() {
  const texture = await new THREE.TextureLoader().loadAsync(new URL('./assets/atmosphere/satin-surface-v3.webp', import.meta.url).href);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 2;
  const geometry = new THREE.PlaneGeometry(1, 1, 96, 72);
  const originalUv = new Float32Array(geometry.attributes.uv.array);
  const uniforms = {
    satinAnchors: { value: appIds.map(() => new THREE.Vector4(0, 0, 1, 1)) },
    satinWeights: { value: [0, 0, 0] },
    satinSteering: { value: appIds.map(() => new THREE.Vector2()) },
    satinNearColor: { value: lightColors.map(({ near }) => new THREE.Color(near)) },
    satinFarColor: { value: lightColors.map(({ far }) => new THREE.Color(far)) },
    satinReflection: { value: lightColors.map(({ reflection }) => new THREE.Color(reflection)) },
    satinTime: { value: 0 },
  };
  const material = new THREE.MeshStandardMaterial({
    map: texture,
    color: 0xc3c1cb,
    roughness: 0.49,
    metalness: 0.22,
  });
  material.customProgramCacheKey = () => 'charcoal-satin-surface';
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSatinPosition;\nvarying vec2 vSatinUv;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSatinPosition = position;\nvSatinUv = uv;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${fieldShader}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        float sourceCloth = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
        diffuseColor.rgb = vec3(0.027, 0.028, 0.035) * (0.84 + sourceCloth * 1.3);
      `)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        float fabricGrain = satinHash(floor(vSatinPosition.xy * 1.2)) - 0.5;
        roughnessFactor = clamp(roughnessFactor + fabricGrain * 0.018, 0.44, 0.58);
      `)
      .replace('#include <opaque_fragment>', `
        vec3 fabric = texture2D(map, vSatinUv).rgb;
        float fabricLight = clamp(dot(fabric, vec3(0.2126, 0.7152, 0.0722)) * 3.5, 0.0, 1.0);
        float rake = max(dot(normal, normalize(vec3(-0.66, 0.69, 0.19))), 0.0);
        float broadFold = smoothstep(0.035, 0.40, rake);
        float contact = satinContact(vSatinPosition.xy);
        float quiet = satinQuietZone(vSatinPosition.xy);
        float ridge = pow(broadFold, 2.1) * mix(1.0, 0.57, quiet);
        vec3 light = satinLight(vSatinPosition.xy, fabricLight * 0.22 + broadFold * 0.78);
        outgoingLight = outgoingLight * 0.72 + fabric * mix(0.112, 0.075, quiet) + vec3(0.010, 0.010, 0.013) + vec3(0.052, 0.054, 0.064) * ridge;
        outgoingLight *= 1.0 - contact;
        outgoingLight += light * (1.0 - contact * 0.84);
        #include <opaque_fragment>
      `);
  };
  const mesh = new THREE.Mesh(geometry, material);
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;

  let width = 1;
  let height = 1;
  let clock = 0;
  let placements = [];
  let repeatX = 1;
  let repeatY = 1;
  const sampleCanvas = document.createElement('canvas');
  sampleCanvas.width = 128;
  sampleCanvas.height = 72;
  const sampleContext = sampleCanvas.getContext('2d', { willReadFrequently: true });
  sampleContext.filter = 'blur(1.2px)';
  sampleContext.drawImage(texture.image, 0, 0, 128, 72);
  const pixels = sampleContext.getImageData(0, 0, 128, 72).data;

  function sourceHeight(x, y) {
    const u = (1 - repeatX) / 2 + x / width * repeatX;
    const v = (1 - repeatY) / 2 + y / height * repeatY;
    const sampleX = THREE.MathUtils.clamp(u * 127, 0, 127);
    const sampleY = THREE.MathUtils.clamp((1 - v) * 71, 0, 71);
    const left = Math.floor(sampleX);
    const top = Math.floor(sampleY);
    const read = (column, row) => {
      const index = (Math.min(row, 71) * 128 + Math.min(column, 127)) * 4;
      return (pixels[index] + pixels[index + 1] + pixels[index + 2]) / 765;
    };
    const luminance = THREE.MathUtils.lerp(
      THREE.MathUtils.lerp(read(left, top), read(left + 1, top), sampleX - left),
      THREE.MathUtils.lerp(read(left, top + 1), read(left + 1, top + 1), sampleX - left), sampleY - top);
    return -70 + (luminance - 0.19) * Math.min(width, height) * 0.045 + (heightAt(x, y, width, height) + 70) * 0.12;
  }

  function surfaceHeight(x, y) {
    let result = sourceHeight(x, y);
    for (const placement of placements) {
      const qx = Math.abs(x - placement.x) / placement.width;
      const qy = Math.abs(y - placement.y) / placement.height;
      const footprint = 1 - THREE.MathUtils.smoothstep(Math.max(qx, qy), 0.43, 0.64);
      result = THREE.MathUtils.lerp(result, sourceHeight(placement.x, placement.y), footprint);
    }
    return result;
  }

  function resize(nextWidth, nextHeight, nextPlacements) {
    if (width === nextWidth && height === nextHeight && placements.length === nextPlacements.length && placements.every((placement, index) => {
      const next = nextPlacements[index];
      return ['x', 'y', 'width', 'height'].every((key) => Math.abs(placement[key] - next[key]) < 0.1);
    })) return;
    width = nextWidth;
    height = nextHeight;
    const imageAspect = texture.image.width / texture.image.height;
    const aspect = width / height;
    repeatX = Math.min(1, aspect / imageAspect);
    repeatY = Math.min(1, imageAspect / aspect);
    placements = nextPlacements;
    const position = geometry.attributes.position;
    const uv = geometry.attributes.uv;
    for (let index = 0; index < position.count; index++) {
      const u = originalUv[index * 2];
      const v = originalUv[index * 2 + 1];
      const x = u * width;
      const y = v * height;
      position.setXYZ(index, x, y, surfaceHeight(x, y));
      uv.setXY(index, (1 - repeatX) / 2 + u * repeatX, (1 - repeatY) / 2 + v * repeatY);
    }
    position.needsUpdate = true;
    uv.needsUpdate = true;
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    placements.forEach((placement, index) => {
      uniforms.satinAnchors.value[index].set(placement.x, placement.y, placement.width, placement.height);
    });
  }

  function update(seconds, selected, preview, reduced, pointer) {
    let moving = false;
    let active = false;
    appIds.forEach((id, index) => {
      const target = id === selected ? 1 : id === preview ? 0.35 : 0;
      const current = uniforms.satinWeights.value[index];
      const next = reduced ? target : THREE.MathUtils.damp(current, target, 4.8, seconds);
      const weight = Math.abs(next - target) < 0.001 ? target : next;
      uniforms.satinWeights.value[index] = weight;
      moving ||= weight !== target;
      active ||= weight > 0.002;

      const steering = uniforms.satinSteering.value[index];
      const followsPointer = !reduced && pointer?.id === id;
      const targetX = followsPointer ? pointer.x : 0;
      const targetY = followsPointer ? -pointer.y : 0;
      if (steering.x === targetX && steering.y === targetY) return;
      const x = reduced ? targetX : THREE.MathUtils.damp(steering.x, targetX, 17, seconds);
      const y = reduced ? targetY : THREE.MathUtils.damp(steering.y, targetY, 17, seconds);
      steering.set(
        Math.abs(x - targetX) < 0.003 ? targetX : x,
        Math.abs(y - targetY) < 0.003 ? targetY : y,
      );
      moving ||= steering.x !== targetX || steering.y !== targetY;
    });
    if (!reduced && active) clock += seconds;
    uniforms.satinTime.value = reduced ? 0 : clock;
    return { moving, animate: !reduced && active };
  }

  function dispose() {
    geometry.dispose();
    material.dispose();
    texture.dispose();
  }

  return { mesh, resize, update, heightAt: surfaceHeight, dispose };
}
