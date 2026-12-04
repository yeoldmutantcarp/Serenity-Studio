/**
 * MATERIAL LAB
 * Generates repeatable PBR surface maps in the browser. All source pixels are
 * generated locally: no stock textures, remote images, or image licences.
 */
const textureCache = new Map();

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const smooth = (a, b, value) => {
  const t = clamp((value - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

function seedFromText(text) {
  let value = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    value ^= text.charCodeAt(i);
    value = Math.imul(value, 16777619);
  }
  return value >>> 0;
}

function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state += 0x6D2B79F5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(size) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  return canvas;
}

function writeNoisePixels(size, seed, profile, mode) {
  const canvas = makeCanvas(size);
  const context = canvas.getContext("2d", { willReadFrequently: true });
  const pixels = context.createImageData(size, size);
  const random = seededRandom(seed);
  const roughness = profile.roughness;
  const grain = profile.grainScale;
  const amplitude = mode === "height" ? profile.bumpScale : 1;
  const field = new Float32Array(size * size);
  const clouds = new Float32Array(12 * 12);

  for (let i = 0; i < clouds.length; i += 1) {
    clouds[i] = random();
  }

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const index = y * size + x;
      const cx = (x / size) * 11;
      const cy = (y / size) * 11;
      const gx = Math.floor(cx);
      const gy = Math.floor(cy);
      const fx = cx - gx;
      const fy = cy - gy;
      const ix = gy * 12 + gx;
      const top = clouds[ix] + (clouds[ix + 1] - clouds[ix]) * fx;
      const bottom = clouds[ix + 12] + (clouds[ix + 13] - clouds[ix + 12]) * fx;
      const broad = top + (bottom - top) * fy;
      const fine = random() - 0.5;
      const fibre = Math.sin((x * 0.17 + y * 0.035) * grain) * 0.08;
      const pore = random() > 0.993 ? (random() - 0.5) * 0.8 : 0;
      field[index] = clamp(0.5 + (broad - 0.5) * 0.44 + fine * 0.32 + fibre + pore, 0, 1);
    }
  }

  for (let i = 0; i < field.length; i += 1) {
    const value = field[i];
    const index = i * 4;
    const base = Math.round(value * 255);
    if (mode === "normal") {
      const left = field[i - 1] ?? value;
      const right = field[i + 1] ?? value;
      const up = field[i - size] ?? value;
      const down = field[i + size] ?? value;
      const nx = clamp(0.5 + (left - right) * amplitude * 4, 0, 1);
      const ny = clamp(0.5 + (up - down) * amplitude * 4, 0, 1);
      pixels.data[index] = Math.round(nx * 255);
      pixels.data[index + 1] = Math.round(ny * 255);
      pixels.data[index + 2] = 255;
    } else if (mode === "roughness") {
      const variation = (value - 0.5) * 0.35 * roughness;
      const rough = Math.round(clamp(roughness + variation, 0.025, 1) * 255);
      pixels.data[index] = rough;
      pixels.data[index + 1] = rough;
      pixels.data[index + 2] = rough;
    } else if (mode === "height") {
      const height = Math.round(clamp(0.5 + (value - 0.5) * amplitude * 5, 0, 1) * 255);
      pixels.data[index] = height;
      pixels.data[index + 1] = height;
      pixels.data[index + 2] = height;
    } else {
      pixels.data[index] = Math.round(base * 0.98);
      pixels.data[index + 1] = Math.round(base * 0.99);
      pixels.data[index + 2] = base;
    }
    pixels.data[index + 3] = 255;
  }

  context.putImageData(pixels, 0, 0);
  return canvas;
}

function drawMicroPattern(canvas, profile) {
  const context = canvas.getContext("2d");
  const size = canvas.width;
  const random = seededRandom(seedFromText(profile.id + "-micro"));
  const family = profile.family;
  context.clearRect(0, 0, size, size);
  context.fillStyle = profile.color;
  context.fillRect(0, 0, size, size);

  if (family === "textile" || family === "botanical") {
    context.globalAlpha = 0.2;
    context.strokeStyle = "#ffffff";
    context.lineWidth = 1;
    for (let line = 0; line < 150; line += 1) {
      const x = random() * size;
      const y = random() * size;
      const length = 4 + random() * 17;
      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(x + length, y + length * (family === "textile" ? 0.04 : 0.12));
      context.stroke();
    }
  } else if (family === "granular" || family === "stone") {
    context.globalAlpha = 0.17;
    for (let dot = 0; dot < 1300; dot += 1) {
      const x = random() * size;
      const y = random() * size;
      const radius = 0.3 + random() * 2.1;
      context.fillStyle = random() > 0.5 ? "#fff8ec" : "#55483a";
      context.beginPath();
      context.arc(x, y, radius, 0, Math.PI * 2);
      context.fill();
    }
  } else if (family === "anodized" || family === "automotive") {
    const streaks = 170;
    context.globalAlpha = 0.09;
    for (let line = 0; line < streaks; line += 1) {
      const y = random() * size;
      context.strokeStyle = line % 2 ? "#ffffff" : "#000000";
      context.lineWidth = 0.4 + random() * 1.1;
      context.beginPath();
      context.moveTo(0, y);
      context.lineTo(size, y + (random() - 0.5) * 3);
      context.stroke();
    }
  } else {
    context.globalAlpha = 0.12;
    for (let dot = 0; dot < 540; dot += 1) {
      const x = random() * size;
      const y = random() * size;
      const radius = 0.4 + random() * 1.3;
      context.fillStyle = random() > 0.5 ? "#ffffff" : "#203b49";
      context.beginPath();
      context.arc(x, y, radius, 0, Math.PI * 2);
      context.fill();
    }
  }

  context.globalAlpha = 1;
}

function createTexture(THREE, profile, kind, size = 512) {
  const key = profile.id + ":" + kind + ":" + size;
  if (textureCache.has(key)) return textureCache.get(key);
  const canvas = kind === "color" ? makeCanvas(size) : writeNoisePixels(size, seedFromText(key), profile, kind);
  if (kind === "color") drawMicroPattern(canvas, profile);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(profile.microScale / 90, profile.microScale / 90);
  texture.anisotropy = 8;
  if (kind === "color") texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  textureCache.set(key, texture);
  return texture;
}

function physicalParameters(THREE, profile) {
  const transmission = profile.transmission;
  const shouldTransmit = transmission > 0.025;
  return {
    color: new THREE.Color(profile.color),
    roughness: profile.roughness,
    metalness: profile.metalness,
    clearcoat: profile.clearcoat,
    clearcoatRoughness: profile.clearcoatRoughness,
    transmission,
    thickness: profile.thickness,
    ior: profile.ior,
    sheen: profile.sheen,
    sheenRoughness: profile.sheenRoughness,
    sheenColor: new THREE.Color(profile.sheenColor),
    iridescence: profile.iridescence,
    iridescenceIOR: profile.iridescenceIOR,
    specularIntensity: profile.specularIntensity,
    specularColor: new THREE.Color(profile.specularColor),
    anisotropy: profile.anisotropy,
    opacity: shouldTransmit ? 1 : profile.opacity,
    transparent: !shouldTransmit && profile.opacity < 0.995,
    envMapIntensity: profile.envMapIntensity,
    side: THREE.DoubleSide
  };
}

export class MaterialLab {
  constructor(THREE, renderer) {
    this.THREE = THREE;
    this.renderer = renderer;
    this.materials = new Set();
    this.active = new Map();
  }

  create(profile, options = {}) {
    const THREE = this.THREE;
    const material = new THREE.MeshPhysicalMaterial({
      ...physicalParameters(THREE, profile),
      map: createTexture(THREE, profile, "color", options.textureSize || 512),
      roughnessMap: createTexture(THREE, profile, "roughness", options.textureSize || 512),
      normalMap: createTexture(THREE, profile, "normal", options.textureSize || 512),
      bumpMap: createTexture(THREE, profile, "height", options.textureSize || 512),
      bumpScale: profile.bumpScale,
      sheen: profile.sheen,
      emissive: new THREE.Color(profile.emissive),
      emissiveIntensity: profile.emissiveIntensity
    });
    material.name = profile.label;
    material.userData.finishId = profile.id;
    material.userData.family = profile.family;
    material.userData.parameters = profile;
    this.materials.add(material);
    return material;
  }

  apply(mesh, profile, options = {}) {
    if (!mesh || !profile) return null;
    const material = this.create(profile, options);
    if (Array.isArray(mesh.material)) {
      mesh.material.forEach((old) => old?.dispose?.());
    } else {
      mesh.material?.dispose?.();
    }
    mesh.material = material;
    mesh.userData.finishId = profile.id;
    return material;
  }

  getMaterialFor(mesh) {
    if (!mesh) return null;
    return Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
  }

  setFinish(group, profile) {
    if (!group || !profile) return;
    group.traverse((object) => {
      if (!object.isMesh || object.userData.finishLocked) return;
      const prior = this.getMaterialFor(object);
      const preserve = {
        flatShading: prior?.flatShading ?? false,
        side: prior?.side ?? this.THREE.FrontSide
      };
      const replacement = this.create(profile);
      replacement.flatShading = preserve.flatShading;
      replacement.side = preserve.side;
      object.material?.dispose?.();
      object.material = replacement;
      object.userData.finishId = profile.id;
    });
  }

  setEnvironmentIntensity(group, intensity) {
    group?.traverse((object) => {
      if (!object.isMesh) return;
      const material = this.getMaterialFor(object);
      if (material?.envMapIntensity !== undefined) {
        material.envMapIntensity = intensity;
        material.needsUpdate = true;
      }
    });
  }

  inspect(profile) {
    if (!profile) return null;
    return Object.freeze({
      id: profile.id,
      label: profile.label,
      family: profile.family,
      roughness: profile.roughness,
      metalness: profile.metalness,
      clearcoat: profile.clearcoat,
      transmission: profile.transmission,
      ior: profile.ior,
      sheen: profile.sheen
    });
  }

  dispose() {
    for (const material of this.materials) material.dispose();
    this.materials.clear();
    for (const texture of textureCache.values()) texture.dispose();
    textureCache.clear();
  }
}

export function createNeutralFinish(THREE, color = "#e8e8e0") {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.56,
    metalness: 0.02,
    clearcoat: 0.22,
    clearcoatRoughness: 0.48
  });
}
