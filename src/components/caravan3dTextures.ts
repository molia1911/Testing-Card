import * as THREE from 'three';

function hash2d(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

export interface ProceduralTextureSet {
  woodAlbedo: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  ironBump: THREE.CanvasTexture;
  canvasAlbedo: THREE.CanvasTexture;
  canvasBump: THREE.CanvasTexture;
  roadAlbedo: THREE.CanvasTexture;
  roadBump: THREE.CanvasTexture;
  stoneAlbedo: THREE.CanvasTexture;
  stoneBump: THREE.CanvasTexture;
  shadowDisc: THREE.CanvasTexture;
  emberSprite: THREE.CanvasTexture;
  all: THREE.Texture[];
}

export function createCaravanTextures(maxAniso: number): ProceduralTextureSet {
  const all: THREE.Texture[] = [];

  const register = (tex: THREE.CanvasTexture, isColor: boolean, repeatX = 1, repeatY = 1) => {
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = maxAniso;
    all.push(tex);
    return tex;
  };

  // 1. Weathered Oak Planks (Albedo + Bump)
  const woodColorC = document.createElement('canvas');
  const woodBumpC = document.createElement('canvas');
  woodColorC.width = woodBumpC.width = 512;
  woodColorC.height = woodBumpC.height = 512;
  const wCtx = woodColorC.getContext('2d');
  const wbCtx = woodBumpC.getContext('2d');
  if (wCtx && wbCtx) {
    wCtx.fillStyle = '#473324';
    wCtx.fillRect(0, 0, 512, 512);
    wbCtx.fillStyle = '#8a8a8a';
    wbCtx.fillRect(0, 0, 512, 512);

    const plankH = 64;
    for (let row = 0; row < 8; row++) {
      const y = row * plankH;
      const shade = Math.floor((hash2d(row * 13) - 0.5) * 20);
      wCtx.fillStyle = `rgb(${84 + shade}, ${61 + shade}, ${44 + Math.floor(shade * 0.7)})`;
      wCtx.fillRect(0, y + 2, 512, plankH - 4);

      const bumpBase = 135 + shade;
      wbCtx.fillStyle = `rgb(${bumpBase}, ${bumpBase}, ${bumpBase})`;
      wbCtx.fillRect(0, y + 2, 512, plankH - 4);

      // Deep dark plank groove
      wCtx.fillStyle = '#1d140e';
      wCtx.fillRect(0, y, 512, 3);
      wbCtx.fillStyle = '#242424';
      wbCtx.fillRect(0, y, 512, 3);

      // Subtle bevel highlight on top edge of plank
      wCtx.fillStyle = 'rgba(180, 145, 108, 0.14)';
      wCtx.fillRect(0, y + 3, 512, 2);
      wbCtx.fillStyle = '#bcbcbc';
      wbCtx.fillRect(0, y + 3, 512, 2);

      // Longitudinal wood grain & knots
      for (let g = 0; g < 38; g++) {
        const gy = y + 5 + hash2d(row * 71 + g * 3) * (plankH - 10);
        const alpha = 0.08 + hash2d(row * 17 + g) * 0.16;
        wCtx.fillStyle = g % 3 === 0 ? `rgba(145, 112, 82, ${alpha * 0.7})` : `rgba(26, 17, 11, ${alpha})`;
        wCtx.fillRect(0, gy, 512, 1.4);
        wbCtx.fillStyle = g % 3 === 0 ? 'rgba(205,205,205,0.2)' : 'rgba(65,65,65,0.28)';
        wbCtx.fillRect(0, gy, 512, 1.4);
      }

      // Staggered vertical plank butt-joint + iron nail heads
      const jointX = ((row * 173 + 96) % 420) + 46;
      wCtx.fillStyle = '#1b120d';
      wCtx.fillRect(jointX, y, 3, plankH);
      wbCtx.fillStyle = '#202020';
      wbCtx.fillRect(jointX, y, 3, plankH);

      [jointX - 10, jointX + 12].forEach((nx) => {
        [y + 14, y + plankH - 14].forEach((ny) => {
          wCtx.fillStyle = '#232022';
          wCtx.beginPath();
          wCtx.arc(nx, ny, 3.2, 0, Math.PI * 2);
          wCtx.fill();
          wbCtx.fillStyle = '#e5e5e5';
          wbCtx.beginPath();
          wbCtx.arc(nx, ny, 3.2, 0, Math.PI * 2);
          wbCtx.fill();
        });
      });
    }
  }
  const woodAlbedo = register(new THREE.CanvasTexture(woodColorC), true, 1, 1);
  const woodBump = register(new THREE.CanvasTexture(woodBumpC), false, 1, 1);

  // 2. Hammered Wrought Iron Bump
  const ironBumpC = document.createElement('canvas');
  ironBumpC.width = ironBumpC.height = 256;
  const ibCtx = ironBumpC.getContext('2d');
  if (ibCtx) {
    ibCtx.fillStyle = '#808080';
    ibCtx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 420; i++) {
      const x = hash2d(i * 3.1) * 256;
      const y = hash2d(i * 7.7) * 256;
      const r = 3 + hash2d(i * 11.3) * 8;
      const v = 90 + Math.floor(hash2d(i * 19.1) * 65);
      const grad = ibCtx.createRadialGradient(x, y, 0.5, x, y, r);
      grad.addColorStop(0, `rgb(${v}, ${v}, ${v})`);
      grad.addColorStop(1, 'rgba(128,128,128,0)');
      ibCtx.fillStyle = grad;
      ibCtx.beginPath();
      ibCtx.arc(x, y, r, 0, Math.PI * 2);
      ibCtx.fill();
    }
  }
  const ironBump = register(new THREE.CanvasTexture(ironBumpC), false, 2, 2);

  // 3. Weathered Woven Canvas Tarp (Albedo + Bump)
  const canvasColorC = document.createElement('canvas');
  const canvasBumpC = document.createElement('canvas');
  canvasColorC.width = canvasBumpC.width = 512;
  canvasColorC.height = canvasBumpC.height = 512;
  const cCtx = canvasColorC.getContext('2d');
  const cbCtx = canvasBumpC.getContext('2d');
  if (cCtx && cbCtx) {
    const baseGrad = cCtx.createLinearGradient(0, 0, 0, 512);
    baseGrad.addColorStop(0, '#afa28c');
    baseGrad.addColorStop(0.55, '#9e907a');
    baseGrad.addColorStop(1, '#756654'); // dirtier lower hem
    cCtx.fillStyle = baseGrad;
    cCtx.fillRect(0, 0, 512, 512);

    cbCtx.fillStyle = '#808080';
    cbCtx.fillRect(0, 0, 512, 512);

    // Fine linen cross-weave
    for (let i = 0; i < 512; i += 4) {
      cCtx.fillStyle = i % 8 === 0 ? 'rgba(255,248,232,0.06)' : 'rgba(42,35,28,0.06)';
      cCtx.fillRect(i, 0, 2, 512);
      cCtx.fillRect(0, i, 512, 2);
      cbCtx.fillStyle = i % 8 === 0 ? 'rgba(175,175,175,0.35)' : 'rgba(95,95,95,0.35)';
      cbCtx.fillRect(i, 0, 2, 512);
      cbCtx.fillRect(0, i, 512, 2);
    }

    // Stitched canvas panel seams
    [128, 256, 384].forEach((sx) => {
      cCtx.fillStyle = 'rgba(54, 44, 34, 0.35)';
      cCtx.fillRect(sx - 1, 0, 3, 512);
      cbCtx.fillStyle = '#404040';
      cbCtx.fillRect(sx - 1, 0, 3, 512);
      for (let sy = 6; sy < 512; sy += 12) {
        cCtx.fillStyle = '#dcd0ba';
        cCtx.fillRect(sx - 3, sy, 2, 5);
        cCtx.fillRect(sx + 2, sy, 2, 5);
      }
    });

    // Subtle rain & soot blotches
    for (let i = 0; i < 45; i++) {
      const bx = hash2d(i * 17.3) * 512;
      const by = hash2d(i * 23.7) * 512;
      const br = 18 + hash2d(i * 5.9) * 38;
      const blotch = cCtx.createRadialGradient(bx, by, 2, bx, by, br);
      blotch.addColorStop(0, 'rgba(62, 51, 41, 0.14)');
      blotch.addColorStop(1, 'rgba(62, 51, 41, 0)');
      cCtx.fillStyle = blotch;
      cCtx.beginPath();
      cCtx.arc(bx, by, br, 0, Math.PI * 2);
      cCtx.fill();
    }
  }
  const canvasAlbedo = register(new THREE.CanvasTexture(canvasColorC), true, 1, 1);
  const canvasBump = register(new THREE.CanvasTexture(canvasBumpC), false, 1, 1);

  // 4. Cobblestone, Gravel & Mud Wheel-Rut Road (Albedo + Bump)
  const roadColorC = document.createElement('canvas');
  const roadBumpC = document.createElement('canvas');
  roadColorC.width = roadBumpC.width = 512;
  roadColorC.height = roadBumpC.height = 512;
  const rCtx = roadColorC.getContext('2d');
  const rbCtx = roadBumpC.getContext('2d');
  if (rCtx && rbCtx) {
    const grad = rCtx.createRadialGradient(256, 256, 48, 256, 256, 256);
    grad.addColorStop(0, '#312a24');
    grad.addColorStop(0.58, '#231e1d');
    grad.addColorStop(1, '#0e0c0f');
    rCtx.fillStyle = grad;
    rCtx.fillRect(0, 0, 512, 512);

    rbCtx.fillStyle = '#707070';
    rbCtx.fillRect(0, 0, 512, 512);

    // Parallel wheel rut channels along X axis
    [224, 288].forEach((ry) => {
      const rutGrad = rCtx.createLinearGradient(0, ry - 14, 0, ry + 14);
      rutGrad.addColorStop(0, 'rgba(15,12,11,0)');
      rutGrad.addColorStop(0.5, 'rgba(12,10,9,0.58)');
      rutGrad.addColorStop(1, 'rgba(15,12,11,0)');
      rCtx.fillStyle = rutGrad;
      rCtx.fillRect(0, ry - 14, 512, 28);

      const rbRut = rbCtx.createLinearGradient(0, ry - 14, 0, ry + 14);
      rbRut.addColorStop(0, 'rgba(60,60,60,0)');
      rbRut.addColorStop(0.5, 'rgba(25,25,25,0.8)');
      rbRut.addColorStop(1, 'rgba(60,60,60,0)');
      rbCtx.fillStyle = rbRut;
      rbCtx.fillRect(0, ry - 14, 512, 28);
    });

    // Embedded cobblestones & gravel pebbles
    for (let i = 0; i < 650; i++) {
      const px = hash2d(i * 9.13) * 512;
      const py = hash2d(i * 21.77) * 512;
      const rx = 2.5 + hash2d(i * 3.7) * 6;
      const ry = 2.0 + hash2d(i * 5.1) * 4.5;
      const ang = hash2d(i * 11.9) * Math.PI;
      const distCenter = Math.hypot(px - 256, py - 256) / 256;
      if (distCenter > 0.94) continue;
      const tone = 44 + Math.floor(hash2d(i * 13.7) * 34);
      rCtx.save();
      rCtx.translate(px, py);
      rCtx.rotate(ang);
      rCtx.fillStyle = `rgba(${tone + 6}, ${tone + 2}, ${tone - 3}, ${0.55 - distCenter * 0.45})`;
      rCtx.beginPath();
      rCtx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      rCtx.fill();
      rCtx.restore();

      rbCtx.save();
      rbCtx.translate(px, py);
      rbCtx.rotate(ang);
      rbCtx.fillStyle = `rgb(${120 + Math.floor(hash2d(i * 2.3) * 70)},140,140)`;
      rbCtx.beginPath();
      rbCtx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      rbCtx.fill();
      rbCtx.restore();
    }
  }
  const roadAlbedo = register(new THREE.CanvasTexture(roadColorC), true, 1, 1);
  roadAlbedo.wrapS = roadAlbedo.wrapT = THREE.ClampToEdgeWrapping;
  const roadBump = register(new THREE.CanvasTexture(roadBumpC), false, 1, 1);
  roadBump.wrapS = roadBump.wrapT = THREE.ClampToEdgeWrapping;

  // 5. Masonry Brick / Stone Texture (for Hearth & Obelisk)
  const stoneColorC = document.createElement('canvas');
  const stoneBumpC = document.createElement('canvas');
  stoneColorC.width = stoneBumpC.width = 256;
  stoneColorC.height = stoneBumpC.height = 256;
  const sCtx = stoneColorC.getContext('2d');
  const sbCtx = stoneBumpC.getContext('2d');
  if (sCtx && sbCtx) {
    sCtx.fillStyle = '#332f33';
    sCtx.fillRect(0, 0, 256, 256);
    sbCtx.fillStyle = '#404040';
    sbCtx.fillRect(0, 0, 256, 256);
    for (let r = 0; r < 8; r++) {
      const y = r * 32;
      const off = (r % 2) * 32;
      for (let c = -1; c < 5; c++) {
        const x = c * 64 + off;
        const v = 64 + Math.floor(hash2d(r * 19 + c * 7) * 28);
        sCtx.fillStyle = `rgb(${v + 4}, ${v}, ${v + 2})`;
        sCtx.fillRect(x + 2, y + 2, 60, 28);
        sbCtx.fillStyle = `rgb(${v + 90}, ${v + 90}, ${v + 90})`;
        sbCtx.fillRect(x + 2, y + 2, 60, 28);
      }
    }
  }
  const stoneAlbedo = register(new THREE.CanvasTexture(stoneColorC), true, 1, 1);
  const stoneBump = register(new THREE.CanvasTexture(stoneBumpC), false, 1, 1);

  // 6. Soft Contact Shadow Disc
  const shadowC = document.createElement('canvas');
  shadowC.width = shadowC.height = 128;
  const shCtx = shadowC.getContext('2d');
  if (shCtx) {
    const grad = shCtx.createRadialGradient(64, 64, 12, 64, 64, 64);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
    grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.34)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    shCtx.fillStyle = grad;
    shCtx.fillRect(0, 0, 128, 128);
  }
  const shadowDisc = new THREE.CanvasTexture(shadowC);
  all.push(shadowDisc);

  // 7. Glowing Ember Particle Sprite
  const emberC = document.createElement('canvas');
  emberC.width = emberC.height = 64;
  const eCtx = emberC.getContext('2d');
  if (eCtx) {
    const grad = eCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, 'rgba(255, 240, 190, 1)');
    grad.addColorStop(0.35, 'rgba(255, 130, 45, 0.85)');
    grad.addColorStop(1, 'rgba(255, 60, 10, 0)');
    eCtx.fillStyle = grad;
    eCtx.fillRect(0, 0, 64, 64);
  }
  const emberSprite = new THREE.CanvasTexture(emberC);
  emberSprite.colorSpace = THREE.SRGBColorSpace;
  all.push(emberSprite);

  return {
    woodAlbedo,
    woodBump,
    ironBump,
    canvasAlbedo,
    canvasBump,
    roadAlbedo,
    roadBump,
    stoneAlbedo,
    stoneBump,
    shadowDisc,
    emberSprite,
    all,
  };
}
