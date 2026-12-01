import * as THREE from './vendor/three.module.js';
import { createSatinSurface } from './surface.js';

const apps = {
  expenses: { yaw: 1.8, pitch: -2.3, reflection: 1.04 },
  aura: { yaw: -0.5, pitch: -2.3, reflection: 0.94 },
  lumen: { yaw: -1.8, pitch: -2.3, reflection: 1.02 },
};
const appIds = Object.keys(apps);
const modelDirectory = new URL('./assets/models/', import.meta.url);
const artFit = 0.91;

// Broad, softly reflected cards make the separate metal and enamel finishes
// readable at shallow angles. This environment is rendered once per scene.
function makeStudioReflection(renderer) {
  const studio = new THREE.Scene();
  studio.background = new THREE.Color(0.025, 0.023, 0.027);
  const plane = new THREE.PlaneGeometry(1, 1);
  const materials = [];
  const cards = [
    { position: [-3.4, 3.3, 6], size: [6.4, 2.35], light: [3.5, 2.85, 2.1] },
    { position: [-0.8, 1.35, 7], size: [1.5, 4.9], light: [4.6, 3.65, 2.65], roll: -0.42 },
    { position: [3.5, 1.1, 6], size: [2.3, 5.4], light: [1.45, 1.66, 1.82] },
    { position: [0.8, 0.5, 8], size: [6.2, 2.4], light: [0.85, 0.63, 0.45] },
    { position: [-5.6, 0.5, 2], size: [1.9, 5.6], light: [2.9, 2.65, 2.25] },
    { position: [1, 3.9, -4], size: [4.8, 2.4], light: [1.25, 1.4, 1.62] },
  ];
  for (const card of cards) {
    const material = new THREE.ShaderMaterial({
      uniforms: { lightColor: { value: new THREE.Color(...card.light) } },
      vertexShader: `
        varying vec2 cardUV;
        void main() {
          cardUV = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 lightColor;
        varying vec2 cardUV;
        void main() {
          vec2 edge = min(cardUV, 1.0 - cardUV);
          float feather = smoothstep(0.0, 0.27, min(edge.x, edge.y));
          float falloff = mix(0.58, 1.0, cardUV.y);
          gl_FragColor = vec4(lightColor * feather * falloff, 1.0);
        }
      `,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    materials.push(material);
    const panel = new THREE.Mesh(plane, material);
    panel.position.fromArray(card.position);
    panel.scale.set(...card.size, 1);
    panel.lookAt(0, 0, 0);
    panel.rotateZ(card.roll ?? 0);
    studio.add(panel);
  }
  const generator = new THREE.PMREMGenerator(renderer);
  try {
    return generator.fromScene(studio, 0.018, 0.1, 24);
  } finally {
    generator.dispose();
    plane.dispose();
    for (const material of materials) material.dispose();
  }
}

function finishCoordinates(mesh) {
  const position = mesh.geometry.attributes.position;
  const sample = new THREE.Vector3();
  const coordinates = new Float32Array(position.count * 2);
  for (let index = 0; index < position.count; index++) {
    sample.fromBufferAttribute(position, index).applyMatrix4(mesh.matrixWorld);
    coordinates[index * 2] = sample.x;
    coordinates[index * 2 + 1] = sample.y;
  }
  mesh.geometry.setAttribute('collectionFinish', new THREE.BufferAttribute(coordinates, 2));
}

function passFinishCoordinates(shader) {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nattribute vec2 collectionFinish;\nvarying vec2 vCollectionFinish;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCollectionFinish = collectionFinish;');
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying vec2 vCollectionFinish;');
}

// The authored gold stays a metal. Fine changes in its roughness and normal
// catch the studio light. Screen derivatives suppress the grooves on small art.
function useBrushedGold(material) {
  material.customProgramCacheKey = () => 'collection-brushed-gold';
  material.onBeforeCompile = (shader) => {
    passFinishCoordinates(shader);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        float stroke = vCollectionFinish.y * 304.0 + sin(vCollectionFinish.x * 38.0) * 0.36;
        float brushVisibility = 1.0 - smoothstep(1.2, 3.4, fwidth(stroke));
        float brush = (sin(stroke) * 0.68 + sin(stroke * 0.57 + vCollectionFinish.x * 13.0) * 0.32) * brushVisibility;
        roughnessFactor = clamp(roughnessFactor + brush * 0.009, 0.16, 0.44);
      `)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec3 rise = dFdy(-vViewPosition);
        vec3 brushTangent = rise - normal * dot(rise, normal);
        normal = normalize(normal + brushTangent * inversesqrt(max(dot(brushTangent, brushTangent), 1e-8)) * brush * 0.0025);
        vec3 across = dFdx(-vViewPosition);
        vec3 acrossTangent = across - normal * dot(across, normal);
        vec3 polishAcross = acrossTangent * inversesqrt(max(dot(acrossTangent, acrossTangent), 1e-8));
        vec3 polishRise = brushTangent * inversesqrt(max(dot(brushTangent, brushTangent), 1e-8));
        normal = normalize(normal + polishAcross * clamp(vCollectionFinish.x, -1.0, 1.0) * 0.073 + polishRise * clamp(vCollectionFinish.y, -1.0, 1.0) * 0.084);
      `);
  };
}

function withClearcoat(source, amount, roughness) {
  const material = source.isMeshPhysicalMaterial ? source
    : THREE.MeshStandardMaterial.prototype.copy.call(new THREE.MeshPhysicalMaterial(), source);
  material.defines.PHYSICAL = '';
  material.clearcoat = amount;
  material.clearcoatRoughness = roughness;
  return material;
}

function coatTile(source, amount, roughness) {
  const material = withClearcoat(source, amount, roughness);
  // A shallow crown in the coat catches the strip without flattening the pigment.
  material.customProgramCacheKey = () => 'collection-tile-coat';
  material.onBeforeCompile = (shader) => {
    passFinishCoordinates(shader);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <clearcoat_normal_fragment_maps>', `#include <clearcoat_normal_fragment_maps>
        float face = smoothstep(0.88, 0.995, nonPerturbedNormal.z);
        vec2 crown = clamp(vCollectionFinish, -1.0, 1.0) * vec2(0.14, 0.17);
        clearcoatNormal = normalize(clearcoatNormal + vec3(crown * face, 0.0));`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
        float rim = smoothstep(0.08, 0.46, length(nonPerturbedNormal.xy));
        material.clearcoat *= mix(0.32, 1.0, rim);`);
  };
  return material;
}

function finishMaterial(source) {
  const name = source.name.toLowerCase();
  if (source.metalness > 0.9 && /champagne|gold/.test(name)) {
    source.color.setRGB(0.79, 0.385, 0.13);
    source.roughness = 0.21;
    useBrushedGold(source);
    return { material: source, reflection: 1.24, usesCoordinates: true };
  }
  if (name.includes('graphite')) {
    const material = coatTile(source, 0.78, 0.18);
    material.color.setRGB(0.008, 0.008, 0.011);
    material.specularIntensity = 0.28;
    return { material, reflection: 1.32, usesCoordinates: true };
  }
  if (name.includes('ivory enamel')) {
    const material = coatTile(source, 0.66, 0.15);
    material.roughness = 0.23;
    material.specularIntensity = 0.58;
    return { material, reflection: 1.12, usesCoordinates: true };
  }
  if (name.includes('berry enamel')) {
    const material = coatTile(source, 0.74, 0.15);
    material.color.set('#a80049');
    material.roughness = 0.25;
    material.specularIntensity = 0.25;
    return { material, reflection: 1.12, usesCoordinates: true };
  }
  if (name.startsWith('lumen /')) {
    const material = withClearcoat(source, 0.17, 0.17);
    material.metalness *= 0.76;
    material.roughness = 0.23;
    material.specularIntensity = 0.5;
    if (name.includes('cyan blue')) material.color.set('#0785ea');
    if (name.includes('royal blue')) material.color.set('#1634d0');
    return { material, reflection: 1.09 };
  }
  return { material: source, reflection: 1 };
}

function disposeModels(roots, studioTexture) {
  const geometry = new Set();
  const materials = new Set();
  const textures = new Set();
  const images = new Set();
  for (const root of roots) {
    root.traverse((node) => {
      if (node.geometry) geometry.add(node.geometry);
      if (!node.material) return;
      for (const material of [].concat(node.material)) materials.add(material);
    });
  }
  for (const material of materials) {
    for (const value of Object.values(material)) {
      if (value?.isTexture && value !== studioTexture) textures.add(value);
    }
    material.dispose();
  }
  for (const texture of textures) {
    const data = texture.source?.data;
    if (typeof data?.close === 'function') images.add(data);
    texture.dispose();
  }
  for (const image of images) image.close();
  for (const item of geometry) item.dispose();
}

function makeModel(id, imported, reflectionTexture) {
  const anchorGroup = new THREE.Group();
  const front = new THREE.Group();
  // Blender +X stays +X in glTF, with Blender +Z becoming glTF +Y.
  // This rotates the front to +Z and preserves the artwork's screen right.
  front.rotation.y = -Math.PI / 2;
  front.add(imported);
  anchorGroup.add(front);
  const bounds = new THREE.Box3().setFromObject(front, true);
  const size = bounds.getSize(new THREE.Vector3());
  if (![size.x, size.y, size.z].every((value) => Number.isFinite(value) && value > 0)) {
    throw new Error(`The ${id} model has invalid bounds.`);
  }
  front.position.sub(bounds.getCenter(new THREE.Vector3()));
  anchorGroup.updateMatrixWorld(true);

  const reflective = new Map();
  const finishes = new Map();
  imported.traverse((node) => {
    if (!node.isMesh) return;
    node.castShadow = true;
    node.receiveShadow = true;
    let usesCoordinates = false;
    const materials = [].concat(node.material).map((source) => {
      if (!source?.isMeshStandardMaterial) return source;
      if (!finishes.has(source)) {
        const finish = finishMaterial(source);
        finish.material.envMap = reflectionTexture;
        reflective.set(finish.material, finish.reflection);
        finishes.set(source, finish);
        if (finish.material !== source) source.dispose();
      }
      const finish = finishes.get(source);
      usesCoordinates ||= Boolean(finish.usesCoordinates);
      return finish.material;
    });
    node.material = Array.isArray(node.material) ? materials : materials[0];
    if (usesCoordinates && !node.geometry.hasAttribute('collectionFinish')) finishCoordinates(node);
  });
  return {
    group: anchorGroup,
    size,
    fit: 1,
    emphasis: 0,
    reflective,
    yaw: THREE.MathUtils.degToRad(apps[id].yaw),
    pitch: THREE.MathUtils.degToRad(apps[id].pitch),
    reflection: apps[id].reflection,
    highlight: new THREE.PointLight(0xfff0de, 0, 1, 2),
    highlightStrength: 0,
    ground: -70,
  };
}

/**
 * The canvas and anchors must already have layout. The returned scene has
 * rendered its first frame. Initialization failures also reject the promise.
 * With DOM artwork, supply the visible image bounds as fractions of each
 * anchor, measured from its top-left corner.
 */
export async function createCollectionScene({
  canvas,
  anchors = {},
  reducedMotion = false,
  onUnavailable,
  showModels = true,
  artworkBounds = {},
} = {}) {
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(0, 1, 1, 0, 0.1, 1900);
  camera.position.z = 820;
  const roots = new Set();
  const models = new Map();
  const abort = new AbortController();

  let renderer;
  let studio;
  let surface;
  let resizeObserver;
  let frame = 0;
  let lastTime = 0;
  let layoutDirty = true;
  let disposed = false;
  let selected = null;
  let preview = null;
  let pointer = null;
  let reduced = Boolean(reducedMotion);

  const key = new THREE.DirectionalLight(0xffebce, 1.16);
  if (showModels) {
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 0.1;
    key.shadow.camera.far = 1900;
    key.shadow.normalBias = 0.27;
    key.shadow.bias = -0.0001;
    key.shadow.autoUpdate = false;
  }
  const fill = new THREE.DirectionalLight(0xc5d4ff, 0.36);
  const edge = new THREE.DirectionalLight(0xffd8b0, 0.42);
  const ambient = new THREE.AmbientLight(0xfff4ec, 0.15);
  scene.add(key, key.target, fill, fill.target, edge, edge.target, ambient);

  function dispose() {
    if (disposed) return;
    disposed = true;
    abort.abort();
    cancelAnimationFrame(frame);
    resizeObserver?.disconnect();
    window.removeEventListener('resize', requestLayout);
    window.removeEventListener('scroll', requestLayout);
    document.removeEventListener('visibilitychange', onVisibility);
    canvas?.removeEventListener('webglcontextlost', onContextLost);
    disposeModels(roots, studio?.texture);
    roots.clear();
    models.clear();
    studio?.dispose();
    surface?.dispose();
    key.shadow.dispose();
    scene.clear();
    renderer?.dispose();
  }

  function unavailable(error) {
    if (disposed) return;
    dispose();
    onUnavailable?.(error);
  }

  function onContextLost(event) {
    event.preventDefault();
    unavailable(new Error('The collection WebGL context was lost.'));
  }

  function schedule() {
    if (!disposed && !frame && !document.hidden) frame = requestAnimationFrame(draw);
  }

  function requestLayout() {
    layoutDirty = true;
    schedule();
  }

  function onVisibility() {
    if (document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
      lastTime = 0;
    } else {
      requestLayout();
    }
  }

  function measure() {
    const viewport = canvas.getBoundingClientRect();
    const { width, height } = viewport;
    if (width <= 0 || height <= 0) return false;
    const rectangles = appIds.map((id) => anchors[id].getBoundingClientRect());
    if (rectangles.some((rect) => rect.width <= 0 || rect.height <= 0)) return false;
    const pixelRatio = Math.min(
      window.devicePixelRatio || 1,
      width < 640 ? 1.35 : 1.6,
      Math.sqrt(2200000 / (width * height)),
      renderer.capabilities.maxTextureSize / Math.max(width, height),
    );
    if (Math.abs(renderer.getPixelRatio() - pixelRatio) > 0.005) renderer.setPixelRatio(pixelRatio);
    const drawingSize = renderer.getSize(new THREE.Vector2());
    if (drawingSize.x !== width || drawingSize.y !== height) renderer.setSize(width, height, false);
    camera.right = width;
    camera.top = height;
    camera.updateProjectionMatrix();

    const centerX = width / 2;
    const centerY = height / 2;
    key.target.position.set(centerX, centerY, 0);
    key.position.set(centerX - 360, centerY + 216, 820);
    fill.target.position.copy(key.target.position);
    fill.position.set(centerX + 400, centerY + 70, 620);
    edge.target.position.copy(key.target.position);
    edge.position.set(centerX - 120, centerY + 430, -300);
    const placements = appIds.map((id, index) => {
      const rect = rectangles[index];
      const x = rect.left - viewport.left;
      const y = height - (rect.top - viewport.top);
      if (!showModels) {
        const { left = 0, top = 0, right = 1, bottom = 1 } = artworkBounds[id] ?? {};
        return {
          x: x + rect.width * (left + right) * 0.5,
          y: y - rect.height * (top + bottom) * 0.5,
          width: rect.width * (right - left),
          height: rect.height * (bottom - top),
        };
      }
      const model = models.get(id);
      model.group.position.set(x + rect.width * 0.5, y - rect.height * 0.5, 0);
      model.fit = artFit * Math.min(rect.width / model.size.x, rect.height / model.size.y);
      const artWidth = model.size.x * model.fit;
      model.highlight.position.copy(model.group.position);
      model.highlight.position.x -= artWidth * 0.27;
      model.highlight.position.y += artWidth * 0.32;
      model.highlight.distance = artWidth * 1.55;
      model.highlightStrength = artWidth * artWidth * 0.19;
      return {
        x: model.group.position.x,
        y: model.group.position.y,
        width: artWidth,
        height: model.size.y * model.fit,
      };
    });
    surface.resize(width, height, placements);
    if (showModels) {
      placements.forEach((placement, index) => {
        const model = models.get(appIds[index]);
        model.ground = surface.heightAt(placement.x, placement.y);
      });
      fitShadowCamera(width, height);
    }
    layoutDirty = false;
    return true;
  }

  function fitShadowCamera(width, height) {
    scene.updateMatrixWorld(true);
    key.shadow.updateMatrices(key);
    const lightCamera = key.shadow.camera;
    const limits = new THREE.Box3();
    for (const x of [-24, width + 24]) {
      for (const y of [-24, height + 24]) {
        for (const z of [-100, 100]) limits.expandByPoint(new THREE.Vector3(x, y, z).applyMatrix4(lightCamera.matrixWorldInverse));
      }
    }
    lightCamera.left = limits.min.x - 12;
    lightCamera.right = limits.max.x + 12;
    lightCamera.bottom = limits.min.y - 12;
    lightCamera.top = limits.max.y + 12;
    lightCamera.near = Math.max(0.1, -limits.max.z - 30);
    lightCamera.far = -limits.min.z + 30;
    lightCamera.updateProjectionMatrix();
    const shadowSize = width < 720 ? 1024 : 1536;
    if (key.shadow.mapSize.x !== shadowSize) {
      key.shadow.map?.dispose();
      key.shadow.map = null;
      key.shadow.mapSize.set(shadowSize, shadowSize);
    }
    renderer.shadowMap.needsUpdate = true;
    key.shadow.needsUpdate = true;
  }

  function updatePoses(seconds) {
    let moving = false;
    for (const [id, model] of models) {
      const target = id === selected ? 1 : id === preview ? 0.44 : 0;
      const next = reduced ? target : THREE.MathUtils.damp(model.emphasis, target, 12, seconds);
      model.emphasis = Math.abs(next - target) < 0.0015 ? target : next;
      moving ||= model.emphasis !== target;
      const emphasis = reduced ? 0 : model.emphasis;
      model.group.rotation.set(model.pitch * (1 - emphasis * 0.23), model.yaw * (1 - emphasis * 0.42), 0);
      model.group.scale.setScalar(model.fit * (1 + emphasis * 0.044));
      const depth = model.size.z * 0.5 + Math.abs(Math.sin(model.group.rotation.y)) * model.size.x * 0.5 + Math.abs(Math.sin(model.group.rotation.x)) * model.size.y * 0.5;
      model.group.position.z = model.ground + depth * model.group.scale.x + 2.0;
      model.highlight.position.z = model.group.position.z + model.size.x * model.fit * 0.78;
      model.highlight.intensity = model.highlightStrength * (1 + model.emphasis * 0.16);
      for (const [material, reflection] of model.reflective) {
        material.envMapIntensity = reflection * model.reflection * (1 + model.emphasis * 0.23);
      }
    }
    return moving;
  }

  function draw(time) {
    frame = 0;
    if (disposed || document.hidden) return;
    try {
      if (lastTime && time - lastTime < 32 && !layoutDirty) {
        schedule();
        return;
      }
      if (layoutDirty && !measure()) {
        lastTime = 0;
        return;
      }
      const seconds = lastTime ? Math.min((time - lastTime) / 1000, 0.2) : 1 / 30;
      const moving = showModels && updatePoses(seconds);
      const atmosphere = surface.update(seconds, selected, preview, reduced, pointer);
      if (moving) {
        renderer.shadowMap.needsUpdate = true;
        key.shadow.needsUpdate = true;
      }
      renderer.render(scene, camera);
      const animate = moving || atmosphere.moving || atmosphere.animate;
      lastTime = animate ? time : 0;
      if (animate) schedule();
    } catch (error) {
      unavailable(error);
    }
  }

  function setState({ selected: nextSelected = null, preview: nextPreview = null, pointer: nextPointer = null } = {}) {
    if (disposed) return;
    nextSelected = appIds.includes(nextSelected) ? nextSelected : null;
    nextPreview = appIds.includes(nextPreview) ? nextPreview : null;
    const stateChanged = nextSelected !== selected || nextPreview !== preview;
    const pointerId = nextPointer?.id;
    const validPointer = (pointerId === nextSelected || pointerId === nextPreview) &&
      appIds.includes(pointerId) && Number.isFinite(nextPointer.x) && Number.isFinite(nextPointer.y);
    const x = validPointer ? THREE.MathUtils.clamp(nextPointer.x, -1, 1) : 0;
    const y = validPointer ? THREE.MathUtils.clamp(nextPointer.y, -1, 1) : 0;
    const length = Math.max(1, Math.hypot(x, y));
    const id = validPointer ? pointerId : null;
    const pointerChanged = id !== (pointer?.id ?? null) ||
      x / length !== (pointer?.x ?? 0) || y / length !== (pointer?.y ?? 0);
    if (!stateChanged && !pointerChanged) return;
    selected = nextSelected;
    preview = nextPreview;
    if (pointerChanged) pointer = id ? { id, x: x / length, y: y / length } : null;
    if (stateChanged || !reduced) schedule();
  }

  function setReducedMotion(value) {
    if (disposed || reduced === Boolean(value)) return;
    reduced = Boolean(value);
    lastTime = 0;
    requestLayout();
  }

  try {
    if (!canvas?.getContext || appIds.some((id) => !anchors[id]?.getBoundingClientRect)) {
      throw new Error('The collection canvas and all three app anchors are required.');
    }
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    if (showModels) {
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.shadowMap.autoUpdate = false;
    }
    canvas.addEventListener('webglcontextlost', onContextLost);

    let imported = [];
    if (showModels) {
      const { GLTFLoader } = await import('./vendor/GLTFLoader.js');
      const loader = new GLTFLoader();
      imported = await Promise.all(appIds.map(async (id) => {
        const url = new URL(`${id}-controlled-v2.glb`, modelDirectory);
        const response = await fetch(url, { signal: abort.signal });
        if (!response.ok) throw new Error(`Unable to load the ${id} model (${response.status}).`);
        const gltf = await loader.parseAsync(await response.arrayBuffer(), modelDirectory.href);
        if (disposed) {
          disposeModels([gltf.scene]);
          throw new Error('The collection scene was released during loading.');
        }
        roots.add(gltf.scene);
        return gltf.scene;
      }));
    }
    studio = makeStudioReflection(renderer);
    surface = await createSatinSurface();
    if (disposed) {
      surface.dispose();
      throw new Error('The collection scene was released during loading.');
    }
    surface.mesh.material.envMap = studio.texture;
    surface.mesh.material.envMapIntensity = 0.35;
    scene.add(surface.mesh);
    imported.forEach((root, index) => {
      const id = appIds[index];
      const model = makeModel(id, root, studio.texture);
      models.set(id, model);
      scene.add(model.group, model.highlight);
    });
    if (!measure()) throw new Error('The collection canvas and anchors must have visible layout.');
    if (showModels) updatePoses(0);
    surface.update(0, selected, preview, reduced);
    renderer.render(scene, camera);
    if (renderer.getContext().isContextLost()) throw new Error('The collection WebGL context was lost.');

    if (typeof ResizeObserver === 'function') {
      resizeObserver = new ResizeObserver(requestLayout);
      resizeObserver.observe(canvas);
      for (const id of appIds) resizeObserver.observe(anchors[id]);
    }
    window.addEventListener('resize', requestLayout, { passive: true });
    window.addEventListener('scroll', requestLayout, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    document.fonts?.ready.then(requestLayout);
    return { setState, setReducedMotion, dispose };
  } catch (error) {
    unavailable(error);
    throw error;
  }
}
