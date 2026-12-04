import * as THREE from 'three';

function createCanvas(size = 512): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function seededRandom(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function heightToNormalTexture(
  heightCanvas: HTMLCanvasElement,
  strength: number,
  repeat: [number, number],
): THREE.CanvasTexture {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const srcCtx = heightCanvas.getContext('2d')!;
  const srcData = srcCtx.getImageData(0, 0, w, h).data;

  const [outCanvas, outCtx] = createCanvas(w);
  const outImg = outCtx.createImageData(w, h);
  const dst = outImg.data;

  const sample = (x: number, y: number) => {
    const cx = ((x % w) + w) % w;
    const cy = ((y % h) + h) % h;
    return srcData[(cy * w + cx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dX = tr + 2 * r + br - (tl + 2 * l + bl);
      const dY = bl + 2 * b + br - (tl + 2 * t + tr);

      let nx = -dX * strength;
      let ny = -dY * strength;
      let nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

      const idx = (y * w + x) * 4;
      dst[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }
  outCtx.putImageData(outImg, 0, 0);
  const tex = new THREE.CanvasTexture(outCanvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  return tex;
}

function finalizeColorTex(canvas: HTMLCanvasElement, repeat: [number, number], srgb = true): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeVitrifiedTileMaps(repeat: [number, number]) {
  const size = 256;
  const [col, cCtx] = createCanvas(size);
  const [hgt, hCtx] = createCanvas(size);
  const [rgh, rCtx] = createCanvas(size);
  const rng = seededRandom(101);

  cCtx.fillStyle = '#f3eee6';
  cCtx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#ebebeb';
  hCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#1b1b1b';
  rCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 48; i++) {
    cCtx.strokeStyle = i % 3 === 0 ? 'rgba(176, 162, 142, 0.24)' : 'rgba(220, 212, 198, 0.30)';
    cCtx.lineWidth = 1 + rng() * 3.5;
    cCtx.beginPath();
    let x = rng() * size;
    let y = rng() * size;
    cCtx.moveTo(x, y);
    for (let s = 0; s < 6; s++) {
      x += (rng() - 0.3) * 80;
      y += (rng() - 0.5) * 60;
      cCtx.lineTo(x, y);
    }
    cCtx.stroke();
  }

  const cells = 2;
  const step = size / cells;
  cCtx.strokeStyle = '#cbc1b2';
  cCtx.lineWidth = 3;
  hCtx.strokeStyle = '#404040';
  hCtx.lineWidth = 4;
  rCtx.strokeStyle = '#d4d4d4';
  rCtx.lineWidth = 4;
  for (let i = 0; i <= cells; i++) {
    const p = i * step;
    for (const ctx of [cCtx, hCtx, rCtx]) {
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, size);
      ctx.moveTo(0, p);
      ctx.lineTo(size, p);
      ctx.stroke();
    }
  }

  return {
    map: finalizeColorTex(col, repeat, true),
    normalMap: heightToNormalTexture(hgt, 2.2, repeat),
    roughnessMap: finalizeColorTex(rgh, repeat, false),
  };
}

function makeMattTileMaps(repeat: [number, number], baseHex = '#d5d2cc', groutHex = '#9b968e', cells = 3) {
  const size = 256;
  const [col, cCtx] = createCanvas(size);
  const [hgt, hCtx] = createCanvas(size);
  const rng = seededRandom(202);

  cCtx.fillStyle = baseHex;
  cCtx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#dedede';
  hCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 3000; i++) {
    const v = 180 + Math.floor(rng() * 50);
    cCtx.fillStyle = `rgba(${v},${v},${v - 5},0.12)`;
    cCtx.fillRect(rng() * size, rng() * size, 2, 2);
  }

  const step = size / cells;
  cCtx.strokeStyle = groutHex;
  cCtx.lineWidth = 4;
  hCtx.strokeStyle = '#383838';
  hCtx.lineWidth = 5;
  for (let i = 0; i <= cells; i++) {
    const p = i * step;
    for (const ctx of [cCtx, hCtx]) {
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, size);
      ctx.moveTo(0, p);
      ctx.lineTo(size, p);
      ctx.stroke();
    }
  }

  return {
    map: finalizeColorTex(col, repeat, true),
    normalMap: heightToNormalTexture(hgt, 2.5, repeat),
  };
}

function makeWoodMaps(repeat: [number, number], dark = false) {
  const size = 256;
  const [col, cCtx] = createCanvas(size);
  const [hgt, hCtx] = createCanvas(size);
  const [rgh, rCtx] = createCanvas(size);
  const rng = seededRandom(dark ? 309 : 301);

  const planks = 6;
  const ph = size / planks;

  for (let p = 0; p < planks; p++) {
    const y0 = p * ph;
    const shade = (rng() - 0.5) * 16;
    const rBase = (dark ? 115 : 168) + shade;
    const gBase = (dark ? 76 : 114) + shade * 0.7;
    const bBase = (dark ? 48 : 72) + shade * 0.5;
    cCtx.fillStyle = `rgb(${rBase},${gBase},${bBase})`;
    cCtx.fillRect(0, y0, size, ph);

    const roughVal = Math.round(80 + rng() * 30);
    rCtx.fillStyle = `rgb(${roughVal},${roughVal},${roughVal})`;
    rCtx.fillRect(0, y0, size, ph);

    hCtx.fillStyle = '#cfcfcf';
    hCtx.fillRect(0, y0, size, ph);

    for (let g = 0; g < 35; g++) {
      const gy = y0 + rng() * ph;
      cCtx.strokeStyle = `rgba(55, 30, 14, ${0.07 + rng() * 0.14})`;
      cCtx.lineWidth = 0.8 + rng() * 1.8;
      cCtx.beginPath();
      cCtx.moveTo(0, gy);
      cCtx.bezierCurveTo(size * 0.33, gy + (rng() - 0.5) * 5, size * 0.66, gy + (rng() - 0.5) * 5, size, gy);
      cCtx.stroke();

      hCtx.strokeStyle = `rgba(120,120,120,${0.18 + rng() * 0.15})`;
      hCtx.lineWidth = 1;
      hCtx.beginPath();
      hCtx.moveTo(0, gy);
      hCtx.lineTo(size, gy);
      hCtx.stroke();
    }

    cCtx.fillStyle = 'rgba(38, 20, 8, 0.65)';
    cCtx.fillRect(0, y0, size, 2);
    hCtx.fillStyle = '#3a3a3a';
    hCtx.fillRect(0, y0, size, 2.5);
  }

  return {
    map: finalizeColorTex(col, repeat, true),
    normalMap: heightToNormalTexture(hgt, 2.0, repeat),
    roughnessMap: finalizeColorTex(rgh, repeat, false),
  };
}

function makePaverMaps(repeat: [number, number]) {
  const size = 256;
  const [col, cCtx] = createCanvas(size);
  const [hgt, hCtx] = createCanvas(size);
  const rng = seededRandom(404);

  cCtx.fillStyle = '#6c7075';
  cCtx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#303030';
  hCtx.fillRect(0, 0, size, size);

  const rows = 8;
  const cols = 4;
  const bw = size / cols;
  const bh = size / rows;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (bw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const bx = c * bw + offset;
      const by = r * bh;
      const tone = 122 + Math.floor((rng() - 0.5) * 28);
      const warm = Math.floor(rng() * 10);
      cCtx.fillStyle = `rgb(${tone + warm},${tone + 2},${tone})`;
      cCtx.fillRect(bx + 3, by + 3, bw - 6, bh - 6);
      hCtx.fillStyle = '#d8d8d8';
      hCtx.fillRect(bx + 4, by + 4, bw - 8, bh - 8);
    }
  }

  for (let i = 0; i < 4500; i++) {
    const v = rng() > 0.5 ? 240 : 40;
    cCtx.fillStyle = `rgba(${v},${v},${v},0.07)`;
    cCtx.fillRect(rng() * size, rng() * size, 2, 2);
  }

  return {
    map: finalizeColorTex(col, repeat, true),
    normalMap: heightToNormalTexture(hgt, 3.0, repeat),
  };
}

function makeStuccoMaps(repeat: [number, number]) {
  const size = 256;
  const [col, cCtx] = createCanvas(size);
  const [hgt, hCtx] = createCanvas(size);
  const rng = seededRandom(505);
  cCtx.fillStyle = '#f4f3ef';
  cCtx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#808080';
  hCtx.fillRect(0, 0, size, size);
  // Soft troweled plaster clouds (no harsh 2x2 digital squares)
  for (let i = 0; i < 180; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 8 + rng() * 20;
    const shade = rng() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(220,216,208,0.035)';
    cCtx.fillStyle = shade;
    cCtx.beginPath();
    cCtx.arc(x, y, r, 0, Math.PI * 2);
    cCtx.fill();

    const hv = rng() > 0.5 ? 'rgba(155,155,155,0.06)' : 'rgba(105,105,105,0.06)';
    hCtx.fillStyle = hv;
    hCtx.beginPath();
    hCtx.arc(x, y, r, 0, Math.PI * 2);
    hCtx.fill();
  }
  return {
    map: finalizeColorTex(col, repeat, true),
    normalMap: heightToNormalTexture(hgt, 0.65, repeat),
  };
}

function makeGraniteMap(repeat: [number, number]) {
  const size = 256;
  const [col, cCtx] = createCanvas(size);
  const rng = seededRandom(606);
  cCtx.fillStyle = '#1d1f23';
  cCtx.fillRect(0, 0, size, size);
  for (let i = 0; i < 6500; i++) {
    const pick = rng();
    cCtx.fillStyle =
      pick > 0.9
        ? 'rgba(218, 198, 158, 0.45)'
        : pick > 0.55
          ? 'rgba(130, 138, 148, 0.35)'
          : 'rgba(18, 20, 22, 0.65)';
    cCtx.fillRect(rng() * size, rng() * size, 1.5 + rng() * 1.5, 1.5 + rng() * 1.5);
  }
  return finalizeColorTex(col, repeat, true);
}

export interface MaterialLibrary {
  extPlaster: THREE.MeshPhysicalMaterial;
  extAccent: THREE.MeshPhysicalMaterial;
  intWall: THREE.MeshPhysicalMaterial;
  ceiling: THREE.MeshStandardMaterial;
  tile: THREE.MeshPhysicalMaterial;
  mattTile: THREE.MeshPhysicalMaterial;
  terraceTile: THREE.MeshPhysicalMaterial;
  paver: THREE.MeshStandardMaterial;
  wood: THREE.MeshPhysicalMaterial;
  woodDark: THREE.MeshPhysicalMaterial;
  granite: THREE.MeshPhysicalMaterial;
  clearGlass: THREE.MeshPhysicalMaterial;
  frostedGlass: THREE.MeshPhysicalMaterial;
  curtainSheer: THREE.MeshStandardMaterial;
  darkMetal: THREE.MeshStandardMaterial;
  brushedSteel: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  asphalt: THREE.MeshStandardMaterial;
  concrete: THREE.MeshStandardMaterial;
  grass: THREE.MeshStandardMaterial;
  foliage: THREE.MeshStandardMaterial;
  terracotta: THREE.MeshStandardMaterial;
  emissiveWarm: THREE.MeshStandardMaterial;
  coveGlow: THREE.MeshStandardMaterial;
  ceramic: THREE.MeshPhysicalMaterial;
}

let cachedLib: MaterialLibrary | null = null;
let cc0Loaded = false;

function loadSlotTextures(
  loader: THREE.TextureLoader,
  slot: string,
  repeat: [number, number],
  mat: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial,
  opts?: { tintHex?: string; applyDiffuse?: boolean; diffuseFile?: string; loadRough?: boolean; onLoaded?: () => void },
) {
  const prep = (tex: THREE.Texture, isColor: boolean) => {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.anisotropy = 8;
    return tex;
  };

  if (opts?.applyDiffuse !== false) {
    loader.load(
      `/assets/textures/${slot}/${opts?.diffuseFile ?? 'diff.jpg'}`,
      (tex) => {
        mat.map = prep(tex, true);
        if (opts?.tintHex) mat.color.set(opts.tintHex);
        mat.needsUpdate = true;
        opts?.onLoaded?.();
      },
      undefined,
      () => {},
    );
  }
  loader.load(
    `/assets/textures/${slot}/norm.jpg`,
    (tex) => {
      mat.normalMap = prep(tex, false);
      mat.needsUpdate = true;
      opts?.onLoaded?.();
    },
    undefined,
    () => {},
  );
  if (opts?.loadRough !== false) {
    loader.load(
      `/assets/textures/${slot}/rough.jpg`,
      (tex) => {
        mat.roughnessMap = prep(tex, false);
        mat.needsUpdate = true;
        opts?.onLoaded?.();
      },
      undefined,
      () => {},
    );
  }
}

export function getMaterialLibrary(onTexturesReady?: () => void): MaterialLibrary {
  if (cachedLib) return cachedLib;

  const tileMaps = makeVitrifiedTileMaps([0.85, 0.85]);
  const mattMaps = makeMattTileMaps([1.1, 1.1], '#d2d5d8', '#8d9298', 3);
  const terraceMaps = makeMattTileMaps([1.0, 1.0], '#c89b7e', '#8f6b54', 3);
  const paverMaps = makePaverMaps([1.25, 1.25]);
  const woodMaps = makeWoodMaps([0.8, 0.8], false);
  const woodDarkMaps = makeWoodMaps([0.9, 0.9], true);
  const stuccoMaps = makeStuccoMaps([1.8, 1.8]);
  const stuccoNorm = stuccoMaps.normalMap;
  const graniteMap = makeGraniteMap([1.5, 1.5]);

  cachedLib = {
    extPlaster: new THREE.MeshPhysicalMaterial({
      name: 'ExteriorWhitePlaster',
      color: '#f4f3ef',
      map: stuccoMaps.map,
      roughness: 0.96,
      metalness: 0.0,
      specularIntensity: 0.12,
      envMapIntensity: 0.32,
      normalMap: stuccoNorm,
      normalScale: new THREE.Vector2(0.55, 0.55),
    }),
    extAccent: new THREE.MeshPhysicalMaterial({
      name: 'ExteriorCharcoalSlate',
      color: '#2e343d',
      roughness: 0.86,
      metalness: 0.04,
      specularIntensity: 0.25,
      envMapIntensity: 0.45,
      normalMap: stuccoNorm,
      normalScale: new THREE.Vector2(0.4, 0.4),
    }),
    intWall: new THREE.MeshPhysicalMaterial({
      name: 'InteriorMatteWhite',
      color: '#f9f8f5',
      roughness: 0.94,
      metalness: 0.0,
      specularIntensity: 0.15,
      envMapIntensity: 0.35,
      normalMap: stuccoNorm,
      normalScale: new THREE.Vector2(0.2, 0.2),
    }),
    ceiling: new THREE.MeshStandardMaterial({
      name: 'FalseCeilingPOP',
      color: '#ffffff',
      roughness: 0.9,
      metalness: 0.0,
    }),
    tile: new THREE.MeshPhysicalMaterial({
      name: 'VitrifiedMarbleTile',
      map: tileMaps.map,
      normalMap: tileMaps.normalMap,
      normalScale: new THREE.Vector2(0.35, 0.35),
      roughnessMap: tileMaps.roughnessMap,
      roughness: 0.65,
      metalness: 0.0,
      clearcoat: 0.82,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.2,
    }),
    mattTile: new THREE.MeshPhysicalMaterial({
      name: 'BathroomAntiSkidTile',
      map: mattMaps.map,
      normalMap: mattMaps.normalMap,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: 0.52,
      metalness: 0.0,
    }),
    terraceTile: new THREE.MeshPhysicalMaterial({
      name: 'TerraceWeatheringTile',
      map: terraceMaps.map,
      normalMap: terraceMaps.normalMap,
      normalScale: new THREE.Vector2(0.65, 0.65),
      roughness: 0.74,
      metalness: 0.0,
    }),
    paver: new THREE.MeshStandardMaterial({
      name: 'ParkingInterlockPaver',
      map: paverMaps.map,
      normalMap: paverMaps.normalMap,
      normalScale: new THREE.Vector2(0.95, 0.95),
      roughness: 0.85,
      metalness: 0.02,
    }),
    wood: new THREE.MeshPhysicalMaterial({
      name: 'NaturalTeakWood',
      map: woodMaps.map,
      normalMap: woodMaps.normalMap,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughnessMap: woodMaps.roughnessMap,
      roughness: 0.85,
      metalness: 0.0,
      clearcoat: 0.28,
      clearcoatRoughness: 0.32,
    }),
    woodDark: new THREE.MeshPhysicalMaterial({
      name: 'DarkWalnutTeak',
      map: woodDarkMaps.map,
      normalMap: woodDarkMaps.normalMap,
      normalScale: new THREE.Vector2(0.5, 0.5),
      roughnessMap: woodDarkMaps.roughnessMap,
      roughness: 0.85,
      metalness: 0.0,
      clearcoat: 0.32,
      clearcoatRoughness: 0.28,
    }),
    granite: new THREE.MeshPhysicalMaterial({
      name: 'BlackGalaxyGranite',
      map: graniteMap,
      roughness: 0.14,
      metalness: 0.06,
      clearcoat: 0.9,
      clearcoatRoughness: 0.05,
      envMapIntensity: 1.3,
    }),
    clearGlass: new THREE.MeshPhysicalMaterial({
      name: 'ArchitecturalClearGlass',
      color: '#cbe8f2',
      metalness: 0.08,
      roughness: 0.04,
      transparent: true,
      opacity: 0.28,
      ior: 1.5,
      specularIntensity: 1.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      envMapIntensity: 2.2,
      depthWrite: false,
    }),
    frostedGlass: new THREE.MeshPhysicalMaterial({
      name: 'FrostedPrivacyGlass',
      color: '#e6eff2',
      metalness: 0.02,
      roughness: 0.36,
      transparent: true,
      opacity: 0.72,
      clearcoat: 0.5,
      envMapIntensity: 1.15,
      depthWrite: false,
    }),
    curtainSheer: new THREE.MeshStandardMaterial({
      name: 'SheerCurtainLinen',
      color: '#f7f3eb',
      roughness: 0.92,
      metalness: 0.0,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
    }),
    darkMetal: new THREE.MeshStandardMaterial({
      name: 'PowderCoatedAluminum',
      color: '#1e242c',
      metalness: 0.78,
      roughness: 0.3,
    }),
    brushedSteel: new THREE.MeshStandardMaterial({
      name: 'BrushedStainlessSteel',
      color: '#d8dfe6',
      metalness: 0.94,
      roughness: 0.2,
    }),
    brass: new THREE.MeshStandardMaterial({
      name: 'AntiqueBrass',
      color: '#d4a84f',
      metalness: 0.88,
      roughness: 0.26,
    }),
    asphalt: new THREE.MeshStandardMaterial({
      name: 'RoadAsphalt',
      color: '#32373e',
      roughness: 0.94,
      metalness: 0.0,
      normalMap: stuccoNorm,
      normalScale: new THREE.Vector2(0.7, 0.7),
    }),
    concrete: new THREE.MeshStandardMaterial({
      name: 'ExposedConcrete',
      color: '#7d8288',
      roughness: 0.98,
      metalness: 0.0,
      envMapIntensity: 0.2,
      normalMap: stuccoNorm,
      normalScale: new THREE.Vector2(0.55, 0.55),
    }),
    grass: new THREE.MeshStandardMaterial({
      name: 'GardenGreenery',
      color: '#4e753f',
      roughness: 0.88,
      metalness: 0.0,
    }),
    foliage: new THREE.MeshStandardMaterial({
      name: 'BotanicalLeaves',
      color: '#3f6b34',
      roughness: 0.65,
      metalness: 0.0,
    }),
    terracotta: new THREE.MeshStandardMaterial({
      name: 'TerracottaClay',
      color: '#b55f40',
      roughness: 0.84,
      metalness: 0.0,
    }),
    emissiveWarm: new THREE.MeshStandardMaterial({
      name: 'WarmLED',
      color: '#fff4d8',
      emissive: '#ffb85c',
      emissiveIntensity: 2.3,
      roughness: 0.25,
    }),
    coveGlow: new THREE.MeshStandardMaterial({
      name: 'CoveStripLED',
      color: '#fff2d6',
      emissive: '#ffbe6b',
      emissiveIntensity: 2.8,
      roughness: 0.2,
    }),
    ceramic: new THREE.MeshPhysicalMaterial({
      name: 'SanitaryCeramic',
      color: '#f8fafc',
      roughness: 0.07,
      metalness: 0.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
    }),
  };

  // Asynchronously upgrade materials with real 1K CC0 Poly Haven photographs when served over http(s)
  if (!cc0Loaded && typeof window !== 'undefined' && window.location.protocol !== 'file:') {
    cc0Loaded = true;
    const loader = new THREE.TextureLoader();
    loadSlotTextures(loader, 'plaster', [0.45, 0.45], cachedLib.extPlaster, {
      tintHex: '#ffffff',
      diffuseFile: 'white_diff.jpg',
      applyDiffuse: true,
      onLoaded: onTexturesReady,
    });
    loadSlotTextures(loader, 'plaster', [0.45, 0.45], cachedLib.intWall, {
      tintHex: '#ffffff',
      diffuseFile: 'white_diff.jpg',
      applyDiffuse: true,
      onLoaded: onTexturesReady,
    });
    loadSlotTextures(loader, 'concrete', [0.35, 0.35], cachedLib.concrete, {
      tintHex: '#aeb4ba',
      applyDiffuse: true,
      loadRough: false,
      onLoaded: onTexturesReady,
    });
    loadSlotTextures(loader, 'marble', [0.55, 0.55], cachedLib.tile, {
      tintHex: '#f8f5ef',
      applyDiffuse: true,
      onLoaded: onTexturesReady,
    });
    loadSlotTextures(loader, 'tile', [0.85, 0.85], cachedLib.mattTile, {
      tintHex: '#e2e6ea',
      applyDiffuse: true,
      onLoaded: onTexturesReady,
    });
    loadSlotTextures(loader, 'wood', [0.7, 0.7], cachedLib.wood, {
      tintHex: '#b98356',
      applyDiffuse: true,
      onLoaded: onTexturesReady,
    });
    loadSlotTextures(loader, 'wood', [0.7, 0.7], cachedLib.woodDark, {
      tintHex: '#7d5233',
      applyDiffuse: true,
      onLoaded: onTexturesReady,
    });
    loadSlotTextures(loader, 'paver', [0.65, 0.65], cachedLib.paver, {
      tintHex: '#d4d8dd',
      applyDiffuse: true,
      onLoaded: onTexturesReady,
    });
    loadSlotTextures(loader, 'terrace', [0.65, 0.65], cachedLib.terraceTile, {
      tintHex: '#dcb8a0',
      applyDiffuse: true,
      onLoaded: onTexturesReady,
    });
    loadSlotTextures(loader, 'asphalt', [0.35, 0.35], cachedLib.asphalt, {
      tintHex: '#6c727a',
      applyDiffuse: true,
      onLoaded: onTexturesReady,
    });
  }

  return cachedLib;
}
