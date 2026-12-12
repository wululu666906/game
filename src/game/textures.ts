import * as THREE from 'three';

export interface ProceduralTextureSet {
  roadAlbedo: THREE.CanvasTexture;
  roadBump: THREE.CanvasTexture;
  snowAlbedo: THREE.CanvasTexture;
  snowBump: THREE.CanvasTexture;
  timberBump: THREE.CanvasTexture;
  hazardBladeAlbedo: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  clockFace: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const aniso = Math.max(1, Math.min(8, maxAnisotropy));

  // 1. Cozy Alpine Cobblestone & Frost-Dusted Asphalt Road
  const [roadCanvas, rctx] = makeCanvas(256, 256);
  rctx.fillStyle = '#474f5b';
  rctx.fillRect(0, 0, 256, 256);

  // Subtle stone masonry rows
  const rows = 8;
  const cols = 8;
  const cellH = 256 / rows;
  const cellW = 256 / cols;
  for (let row = 0; row < rows; row++) {
    const offsetX = (row % 2) * (cellW * 0.5);
    for (let col = -1; col <= cols; col++) {
      const seed = Math.sin(row * 17.3 + col * 31.7) * 43758.5;
      const frac = seed - Math.floor(seed);
      const lum = Math.round(64 + frac * 22);
      rctx.fillStyle = `rgb(${lum}, ${lum + 5}, ${lum + 12})`;
      const x = col * cellW + offsetX + 2;
      const y = row * cellH + 2;
      rctx.fillRect(x, y, cellW - 4, cellH - 4);

      // Subtle frosty speck in mortar edge
      if (frac > 0.72) {
        rctx.fillStyle = 'rgba(220, 232, 245, 0.22)';
        rctx.fillRect(x, y, cellW - 4, 2);
      }
    }
  }
  const roadAlbedo = new THREE.CanvasTexture(roadCanvas);
  roadAlbedo.colorSpace = THREE.SRGBColorSpace;
  roadAlbedo.wrapS = THREE.RepeatWrapping;
  roadAlbedo.wrapT = THREE.RepeatWrapping;
  roadAlbedo.repeat.set(16, 16);
  roadAlbedo.anisotropy = aniso;

  // Road grayscale bump map
  const [roadBumpCanvas, rbctx] = makeCanvas(256, 256);
  rbctx.fillStyle = '#383838';
  rbctx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < rows; row++) {
    const offsetX = (row % 2) * (cellW * 0.5);
    for (let col = -1; col <= cols; col++) {
      const seed = Math.sin(row * 17.3 + col * 31.7) * 43758.5;
      const frac = seed - Math.floor(seed);
      const val = Math.round(165 + frac * 60);
      rbctx.fillStyle = `rgb(${val}, ${val}, ${val})`;
      rbctx.fillRect(col * cellW + offsetX + 2.5, row * cellH + 2.5, cellW - 5, cellH - 5);
    }
  }
  const roadBump = new THREE.CanvasTexture(roadBumpCanvas);
  roadBump.wrapS = THREE.RepeatWrapping;
  roadBump.wrapT = THREE.RepeatWrapping;
  roadBump.repeat.set(16, 16);
  roadBump.anisotropy = aniso;

  // 2. Crisp Sparkling Alpine Snow Albedo + Bump (cool alpine blue-white for clear contrast against road snow)
  const [snowCanvas, sctx] = makeCanvas(256, 256);
  sctx.fillStyle = '#cfdfef';
  sctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    const x = ((i * 73) % 256);
    const y = ((i * 151) % 256);
    const r = 2 + (i % 5);
    sctx.fillStyle = i % 3 === 0 ? 'rgba(244,249,255,0.5)' : 'rgba(155,184,214,0.34)';
    sctx.beginPath();
    sctx.arc(x, y, r, 0, Math.PI * 2);
    sctx.fill();
  }
  const snowAlbedo = new THREE.CanvasTexture(snowCanvas);
  snowAlbedo.colorSpace = THREE.SRGBColorSpace;
  snowAlbedo.wrapS = THREE.RepeatWrapping;
  snowAlbedo.wrapT = THREE.RepeatWrapping;
  snowAlbedo.repeat.set(18, 18);
  snowAlbedo.anisotropy = aniso;

  const [snowBumpCanvas, sbctx] = makeCanvas(256, 256);
  sbctx.fillStyle = '#808080';
  sbctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 650; i++) {
    const x = ((i * 97) % 256);
    const y = ((i * 193) % 256);
    const rad = 4 + (i % 9);
    const g = sbctx.createRadialGradient(x, y, 0, x, y, rad);
    const bright = i % 2 === 0 ? 'rgba(230,230,230,0.45)' : 'rgba(65,65,65,0.35)';
    g.addColorStop(0, bright);
    g.addColorStop(1, 'rgba(128,128,128,0)');
    sbctx.fillStyle = g;
    sbctx.beginPath();
    sbctx.arc(x, y, rad, 0, Math.PI * 2);
    sbctx.fill();
  }
  const snowBump = new THREE.CanvasTexture(snowBumpCanvas);
  snowBump.wrapS = THREE.RepeatWrapping;
  snowBump.wrapT = THREE.RepeatWrapping;
  snowBump.repeat.set(18, 18);
  snowBump.anisotropy = aniso;

  // 3. Timber Plank Bump Map for Chalets
  const [timberCanvas, tctx] = makeCanvas(128, 128);
  tctx.fillStyle = '#909090';
  tctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 16) {
    tctx.fillStyle = '#3c3c3c';
    tctx.fillRect(0, y, 128, 2);
    tctx.fillStyle = '#b8b8b8';
    tctx.fillRect(0, y + 2, 128, 12);
  }
  const timberBump = new THREE.CanvasTexture(timberCanvas);
  timberBump.wrapS = THREE.RepeatWrapping;
  timberBump.wrapT = THREE.RepeatWrapping;
  timberBump.repeat.set(2, 2);

  // 4. Yellow & Charcoal Diagonal Hazard Stripes for Plow Blade
  const [bladeCanvas, bctx] = makeCanvas(256, 128);
  bctx.fillStyle = '#eab308';
  bctx.fillRect(0, 0, 256, 128);
  bctx.fillStyle = '#1e242c';
  for (let x = -128; x < 384; x += 36) {
    bctx.beginPath();
    bctx.moveTo(x, 0);
    bctx.lineTo(x + 16, 0);
    bctx.lineTo(x - 16, 128);
    bctx.lineTo(x - 32, 128);
    bctx.closePath();
    bctx.fill();
  }
  // Clean yellow top rail band
  bctx.fillStyle = '#f59e0b';
  bctx.fillRect(0, 0, 256, 26);
  const hazardBladeAlbedo = new THREE.CanvasTexture(bladeCanvas);
  hazardBladeAlbedo.colorSpace = THREE.SRGBColorSpace;
  hazardBladeAlbedo.wrapS = THREE.RepeatWrapping;
  hazardBladeAlbedo.wrapT = THREE.ClampToEdgeWrapping;
  hazardBladeAlbedo.anisotropy = aniso;

  // 5. Soft Radial Contact Shadow Disc
  const [shadowCanvas, shctx] = makeCanvas(128, 128);
  const sg = shctx.createRadialGradient(64, 64, 10, 64, 64, 62);
  sg.addColorStop(0, 'rgba(12, 22, 36, 0.72)');
  sg.addColorStop(0.55, 'rgba(12, 22, 36, 0.34)');
  sg.addColorStop(1, 'rgba(12, 22, 36, 0.0)');
  shctx.fillStyle = sg;
  shctx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(shadowCanvas);

  // 6. Warm Illuminated Town Clock Face
  const [clockCanvas, cctx] = makeCanvas(128, 128);
  cctx.fillStyle = '#fef6e0';
  cctx.beginPath();
  cctx.arc(64, 64, 60, 0, Math.PI * 2);
  cctx.fill();
  cctx.strokeStyle = '#3a2b20';
  cctx.lineWidth = 6;
  cctx.stroke();
  for (let h = 0; h < 12; h++) {
    const a = (h / 12) * Math.PI * 2;
    cctx.strokeStyle = '#2d2219';
    cctx.lineWidth = h % 3 === 0 ? 4 : 2;
    cctx.beginPath();
    cctx.moveTo(64 + Math.cos(a) * 42, 64 + Math.sin(a) * 42);
    cctx.lineTo(64 + Math.cos(a) * 53, 64 + Math.sin(a) * 53);
    cctx.stroke();
  }
  // Clock hands (pointing near 7:10 AM crisp winter morning)
  cctx.strokeStyle = '#1f1812';
  cctx.lineWidth = 5;
  cctx.beginPath();
  cctx.moveTo(64, 64);
  cctx.lineTo(44, 82);
  cctx.stroke();
  cctx.lineWidth = 3.5;
  cctx.beginPath();
  cctx.moveTo(64, 64);
  cctx.lineTo(88, 38);
  cctx.stroke();
  const clockFace = new THREE.CanvasTexture(clockCanvas);
  clockFace.colorSpace = THREE.SRGBColorSpace;
  clockFace.anisotropy = aniso;

  return {
    roadAlbedo,
    roadBump,
    snowAlbedo,
    snowBump,
    timberBump,
    hazardBladeAlbedo,
    contactShadow,
    clockFace,
    dispose: () => {
      roadAlbedo.dispose();
      roadBump.dispose();
      snowAlbedo.dispose();
      snowBump.dispose();
      timberBump.dispose();
      hazardBladeAlbedo.dispose();
      contactShadow.dispose();
      clockFace.dispose();
    },
  };
}
