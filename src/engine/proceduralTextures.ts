import * as THREE from 'three';
import { SurfaceTextureType } from '../types/studio';

export interface ProceduralTexturePack {
  bumpMap: THREE.CanvasTexture | null;
  roughnessMap: THREE.CanvasTexture | null;
  colorMap: THREE.CanvasTexture | null;
}

const packCache = new Map<string, ProceduralTexturePack>();

function configureRepeat(tex: THREE.CanvasTexture, repeat: number): THREE.CanvasTexture {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function makeCanvas(size = 512): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  return [c, c.getContext('2d')!];
}

function createBrushedMetal(): ProceduralTexturePack {
  const size = 512;
  const [bumpC, bctx] = makeCanvas(size);
  const [roughC, rctx] = makeCanvas(size);

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#909090';
  rctx.fillRect(0, 0, size, size);

  // Horizontal fine anisotropic metal scratches
  for (let i = 0; i < 2400; i++) {
    const y = Math.random() * size;
    const x = Math.random() * size;
    const len = 60 + Math.random() * 260;
    const v = Math.floor(85 + Math.random() * 140);
    bctx.strokeStyle = `rgba(${v},${v},${v},0.35)`;
    bctx.lineWidth = 0.6 + Math.random() * 1.4;
    bctx.beginPath();
    bctx.moveTo(x, y);
    bctx.lineTo(x + len, y + (Math.random() - 0.5) * 1.2);
    bctx.stroke();

    const rv = Math.floor(110 + Math.random() * 90);
    rctx.strokeStyle = `rgba(${rv},${rv},${rv},0.28)`;
    rctx.lineWidth = 1;
    rctx.beginPath();
    rctx.moveTo(x, y);
    rctx.lineTo(x + len, y);
    rctx.stroke();
  }

  return {
    bumpMap: new THREE.CanvasTexture(bumpC),
    roughnessMap: new THREE.CanvasTexture(roughC),
    colorMap: null,
  };
}

function createCarbonHex(): ProceduralTexturePack {
  const size = 512;
  const [bumpC, bctx] = makeCanvas(size);
  const [roughC, rctx] = makeCanvas(size);
  const [colC, cctx] = makeCanvas(size);

  bctx.fillStyle = '#303030';
  bctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#c0c0c0';
  rctx.fillRect(0, 0, size, size);
  cctx.fillStyle = '#cfcfcf';
  cctx.fillRect(0, 0, size, size);

  const r = 24;
  const dx = r * 1.5;
  const dy = r * Math.sqrt(3);

  for (let row = -1; row < size / dy + 2; row++) {
    for (let col = -1; col < size / dx + 2; col++) {
      const cx = col * dx;
      const cy = row * dy + (col % 2 === 0 ? 0 : dy * 0.5);

      const drawHex = (ctx: CanvasRenderingContext2D, radius: number) => {
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const ang = (Math.PI / 3) * k;
          const px = cx + Math.cos(ang) * radius;
          const py = cy + Math.sin(ang) * radius;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
      };

      const grad = bctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
      grad.addColorStop(0, '#f0f0f0');
      grad.addColorStop(0.5, '#999999');
      grad.addColorStop(1, '#505050');
      bctx.fillStyle = grad;
      drawHex(bctx, r - 2.4);
      bctx.fill();

      const cgrad = cctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
      cgrad.addColorStop(0, '#ffffff');
      cgrad.addColorStop(0.5, '#dcdcdc');
      cgrad.addColorStop(1, '#a0a0a0');
      cctx.fillStyle = cgrad;
      drawHex(cctx, r - 2.2);
      cctx.fill();

      rctx.fillStyle = (row + col) % 2 === 0 ? '#555555' : '#959595';
      drawHex(rctx, r - 2.2);
      rctx.fill();
    }
  }

  return {
    bumpMap: new THREE.CanvasTexture(bumpC),
    roughnessMap: new THREE.CanvasTexture(roughC),
    colorMap: new THREE.CanvasTexture(colC),
  };
}

function createGlitter(): ProceduralTexturePack {
  const size = 512;
  const [bumpC, bctx] = makeCanvas(size);
  const [roughC, rctx] = makeCanvas(size);
  const [colC, cctx] = makeCanvas(size);

  bctx.fillStyle = '#555555';
  bctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#d0d0d0';
  rctx.fillRect(0, 0, size, size);
  cctx.fillStyle = '#dadada';
  cctx.fillRect(0, 0, size, size);

  const cell = 8;
  for (let y = 0; y < size; y += cell) {
    for (let x = 0; x < size; x += cell) {
      const rnd = Math.random();
      const bVal = Math.floor(rnd * 255);
      bctx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
      bctx.fillRect(x, y, cell - 1, cell - 1);

      const shiny = rnd > 0.62;
      const rVal = shiny ? Math.floor(15 + Math.random() * 45) : Math.floor(140 + Math.random() * 95);
      rctx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
      rctx.fillRect(x, y, cell - 1, cell - 1);

      const cVal = shiny ? 255 : Math.floor(175 + rnd * 65);
      cctx.fillStyle = `rgb(${cVal},${cVal},${cVal})`;
      cctx.fillRect(x, y, cell - 1, cell - 1);
    }
  }

  return {
    bumpMap: new THREE.CanvasTexture(bumpC),
    roughnessMap: new THREE.CanvasTexture(roughC),
    colorMap: new THREE.CanvasTexture(colC),
  };
}

function createWaterDrops(): ProceduralTexturePack {
  const size = 512;
  const [bumpC, bctx] = makeCanvas(size);
  const [roughC, rctx] = makeCanvas(size);

  bctx.fillStyle = '#404040';
  bctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#b0b0b0';
  rctx.fillRect(0, 0, size, size);

  // Deterministic pseudo-random droplets so pattern is rich and balanced
  let seed = 42;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 160; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const radius = 5 + Math.pow(rand(), 2) * 28;
    const elongation = 1 + rand() * 0.28;

    // Wrap around edges for seamless tiling
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        const px = cx + ox;
        const py = cy + oy;
        if (px < -radius * 2 || px > size + radius * 2 || py < -radius * 2 || py > size + radius * 2) {
          continue;
        }
        bctx.save();
        bctx.translate(px, py);
        bctx.scale(1, elongation);
        const grad = bctx.createRadialGradient(-radius * 0.2, -radius * 0.2, radius * 0.05, 0, 0, radius);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.65, '#d0d0d0');
        grad.addColorStop(0.92, '#707070');
        grad.addColorStop(1, 'rgba(64,64,64,0)');
        bctx.fillStyle = grad;
        bctx.beginPath();
        bctx.arc(0, 0, radius, 0, Math.PI * 2);
        bctx.fill();
        bctx.restore();

        rctx.save();
        rctx.translate(px, py);
        rctx.scale(1, elongation);
        rctx.fillStyle = '#181818'; // glossy wet droplets
        rctx.beginPath();
        rctx.arc(0, 0, radius * 0.9, 0, Math.PI * 2);
        rctx.fill();
        rctx.restore();
      }
    }
  }

  return {
    bumpMap: new THREE.CanvasTexture(bumpC),
    roughnessMap: new THREE.CanvasTexture(roughC),
    colorMap: null,
  };
}

function createDiamondPlate(): ProceduralTexturePack {
  const size = 512;
  const [bumpC, bctx] = makeCanvas(size);
  const [roughC, rctx] = makeCanvas(size);

  bctx.fillStyle = '#4a4a4a';
  bctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#909090';
  rctx.fillRect(0, 0, size, size);

  const step = 64;
  for (let row = 0; row < size / step; row++) {
    for (let col = 0; col < size / step; col++) {
      const cx = col * step + step * 0.5;
      const cy = row * step + step * 0.5;
      const angle = (row + col) % 2 === 0 ? Math.PI / 4 : -Math.PI / 4;

      const drawLug = (ctx: CanvasRenderingContext2D, fill: string | CanvasGradient, scale = 1) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(angle);
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.ellipse(0, 0, 22 * scale, 7.5 * scale, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };

      const grad = bctx.createRadialGradient(0, 0, 1, 0, 0, 22);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.75, '#c5c5c5');
      grad.addColorStop(1, '#505050');
      drawLug(bctx, grad, 1);
      drawLug(rctx, '#404040', 0.9);
    }
  }

  return {
    bumpMap: new THREE.CanvasTexture(bumpC),
    roughnessMap: new THREE.CanvasTexture(roughC),
    colorMap: null,
  };
}

function createIslamicGeometric(): ProceduralTexturePack {
  const size = 512;
  const [bumpC, bctx] = makeCanvas(size);
  const [roughC, rctx] = makeCanvas(size);
  const [colC, cctx] = makeCanvas(size);

  bctx.fillStyle = '#383838';
  bctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#9c9c9c';
  rctx.fillRect(0, 0, size, size);
  cctx.fillStyle = '#d4d4d4';
  cctx.fillRect(0, 0, size, size);

  const tiles = 4;
  const cell = size / tiles;

  const draw8Star = (
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    outerR: number,
    innerR: number
  ) => {
    ctx.beginPath();
    const pts = 16;
    for (let i = 0; i < pts; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (i * Math.PI) / 8;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  };

  for (let row = 0; row <= tiles; row++) {
    for (let col = 0; col <= tiles; col++) {
      const cx = col * cell;
      const cy = row * cell;
      const midX = cx + cell * 0.5;
      const midY = cy + cell * 0.5;

      // Primary 8-pointed Rub el Hizb star at tile centers
      const drawMotif = (x: number, y: number, rOut: number, rIn: number) => {
        bctx.strokeStyle = '#ffffff';
        bctx.lineWidth = 6;
        bctx.fillStyle = '#b8b8b8';
        draw8Star(bctx, x, y, rOut, rIn);
        bctx.fill();
        bctx.stroke();

        // Inner rosette
        bctx.strokeStyle = '#efefef';
        bctx.lineWidth = 3;
        draw8Star(bctx, x, y, rOut * 0.52, rIn * 0.45);
        bctx.stroke();

        cctx.strokeStyle = '#ffffff';
        cctx.lineWidth = 5;
        cctx.fillStyle = '#eaeaea';
        draw8Star(cctx, x, y, rOut, rIn);
        cctx.fill();
        cctx.stroke();

        rctx.strokeStyle = '#303030';
        rctx.lineWidth = 6;
        rctx.fillStyle = '#555555';
        draw8Star(rctx, x, y, rOut, rIn);
        rctx.fill();
        rctx.stroke();
      };

      drawMotif(midX, midY, cell * 0.44, cell * 0.24);
      drawMotif(cx, cy, cell * 0.32, cell * 0.17);
    }
  }

  // Interlacing geometric octagon web lines
  const drawWeb = (ctx: CanvasRenderingContext2D, stroke: string, width: number) => {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    for (let i = 0; i <= tiles; i++) {
      const pos = i * cell;
      ctx.beginPath();
      ctx.moveTo(pos, 0);
      ctx.lineTo(pos, size);
      ctx.moveTo(0, pos);
      ctx.lineTo(size, pos);
      ctx.stroke();
    }
  };
  drawWeb(bctx, '#d8d8d8', 3.5);
  drawWeb(rctx, '#404040', 3.5);
  drawWeb(cctx, '#f8f8f8', 3);

  return {
    bumpMap: new THREE.CanvasTexture(bumpC),
    roughnessMap: new THREE.CanvasTexture(roughC),
    colorMap: new THREE.CanvasTexture(colC),
  };
}

function createHammeredMetal(): ProceduralTexturePack {
  const size = 512;
  const [bumpC, bctx] = makeCanvas(size);
  const [roughC, rctx] = makeCanvas(size);

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#707070';
  rctx.fillRect(0, 0, size, size);

  let seed = 808;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 420; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const rad = 14 + rand() * 28;
    const bright = rand() > 0.45;
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        const px = cx + ox;
        const py = cy + oy;
        if (px < -rad || px > size + rad || py < -rad || py > size + rad) continue;
        const g = bctx.createRadialGradient(px, py, 2, px, py, rad);
        g.addColorStop(0, bright ? 'rgba(235,235,235,0.45)' : 'rgba(35,35,35,0.45)');
        g.addColorStop(0.75, 'rgba(130,130,130,0.18)');
        g.addColorStop(1, 'rgba(128,128,128,0)');
        bctx.fillStyle = g;
        bctx.beginPath();
        bctx.arc(px, py, rad, 0, Math.PI * 2);
        bctx.fill();

        const rv = bright ? 42 : 120;
        rctx.fillStyle = `rgba(${rv},${rv},${rv},0.28)`;
        rctx.beginPath();
        rctx.arc(px, py, rad * 0.75, 0, Math.PI * 2);
        rctx.fill();
      }
    }
  }

  return {
    bumpMap: new THREE.CanvasTexture(bumpC),
    roughnessMap: new THREE.CanvasTexture(roughC),
    colorMap: null,
  };
}

function createRoughStone(): ProceduralTexturePack {
  const size = 512;
  const [bumpC, bctx] = makeCanvas(size);
  const [roughC, rctx] = makeCanvas(size);
  const [colC, cctx] = makeCanvas(size);

  const bImg = bctx.createImageData(size, size);
  const rImg = rctx.createImageData(size, size);
  const cImg = cctx.createImageData(size, size);

  let seed = 2027;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < size * size; i++) {
    const n1 = rand();
    const n2 = rand();
    const grain = Math.floor((n1 * 0.65 + n2 * 0.35) * 255);
    const rough = Math.floor(155 + n1 * 95);
    const col = Math.floor(175 + grain * 0.31);
    const p = i * 4;
    bImg.data[p] = bImg.data[p + 1] = bImg.data[p + 2] = grain;
    bImg.data[p + 3] = 255;

    rImg.data[p] = rImg.data[p + 1] = rImg.data[p + 2] = rough;
    rImg.data[p + 3] = 255;

    cImg.data[p] = cImg.data[p + 1] = cImg.data[p + 2] = col;
    cImg.data[p + 3] = 255;
  }

  bctx.putImageData(bImg, 0, 0);
  rctx.putImageData(rImg, 0, 0);
  cctx.putImageData(cImg, 0, 0);

  // Add coarse stone pitting & rocky facets
  for (let k = 0; k < 220; k++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 4 + rand() * 20;
    const shade = Math.floor(40 + rand() * 190);
    bctx.fillStyle = `rgba(${shade},${shade},${shade},0.35)`;
    bctx.beginPath();
    bctx.arc(x, y, r, 0, Math.PI * 2);
    bctx.fill();
  }

  return {
    bumpMap: new THREE.CanvasTexture(bumpC),
    roughnessMap: new THREE.CanvasTexture(roughC),
    colorMap: new THREE.CanvasTexture(colC),
  };
}

function createLuxuryMarble(): ProceduralTexturePack {
  const size = 512;
  const [bumpC, bctx] = makeCanvas(size);
  const [roughC, rctx] = makeCanvas(size);
  const [colC, cctx] = makeCanvas(size);

  bctx.fillStyle = '#888888';
  bctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#404040';
  rctx.fillRect(0, 0, size, size);
  cctx.fillStyle = '#ebebeb';
  cctx.fillRect(0, 0, size, size);

  let seed = 919;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Soft cloudy marble patches
  for (let i = 0; i < 65; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 35 + rand() * 90;
    const g = cctx.createRadialGradient(x, y, 5, x, y, rad);
    const v = Math.floor(195 + rand() * 55);
    g.addColorStop(0, `rgba(${v},${v},${v},0.32)`);
    g.addColorStop(1, 'rgba(235,235,235,0)');
    cctx.fillStyle = g;
    cctx.beginPath();
    cctx.arc(x, y, rad, 0, Math.PI * 2);
    cctx.fill();
  }

  // Organic mineral veins
  for (let v = 0; v < 26; v++) {
    let x = rand() * size;
    let y = rand() * size;
    cctx.beginPath();
    bctx.beginPath();
    rctx.beginPath();
    cctx.moveTo(x, y);
    bctx.moveTo(x, y);
    rctx.moveTo(x, y);
    for (let s = 0; s < 16; s++) {
      x += (rand() - 0.35) * 65;
      y += (rand() - 0.5) * 55;
      cctx.lineTo(x, y);
      bctx.lineTo(x, y);
      rctx.lineTo(x, y);
    }
    const w = 0.8 + rand() * 2.8;
    cctx.strokeStyle = v % 3 === 0 ? 'rgba(255,255,255,0.65)' : 'rgba(130,130,135,0.45)';
    cctx.lineWidth = w;
    cctx.stroke();

    bctx.strokeStyle = 'rgba(230,230,230,0.45)';
    bctx.lineWidth = w;
    bctx.stroke();

    rctx.strokeStyle = 'rgba(120,120,120,0.45)';
    rctx.lineWidth = w;
    rctx.stroke();
  }

  return {
    bumpMap: new THREE.CanvasTexture(bumpC),
    roughnessMap: new THREE.CanvasTexture(roughC),
    colorMap: new THREE.CanvasTexture(colC),
  };
}

function createLuxuryWood(): ProceduralTexturePack {
  const size = 512;
  const [bumpC, bctx] = makeCanvas(size);
  const [roughC, rctx] = makeCanvas(size);
  const [colC, cctx] = makeCanvas(size);

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#9a9a9a';
  rctx.fillRect(0, 0, size, size);
  cctx.fillStyle = '#d4c3a3';
  cctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y++) {
    const wave =
      Math.sin(y * 0.08) * 18 +
      Math.sin(y * 0.23) * 9 +
      Math.cos(y * 0.03) * 24;
    const tone = Math.floor(180 + Math.sin((y + wave) * 0.16) * 52);
    cctx.fillStyle = `rgb(${tone}, ${Math.floor(tone * 0.92)}, ${Math.floor(tone * 0.82)})`;
    cctx.fillRect(0, y, size, 1.5);

    const bTone = Math.floor(128 + Math.sin((y + wave) * 0.16) * 85);
    bctx.fillStyle = `rgb(${bTone},${bTone},${bTone})`;
    bctx.fillRect(0, y, size, 1.5);

    const rTone = Math.floor(120 + Math.cos((y + wave) * 0.16) * 65);
    rctx.fillStyle = `rgb(${rTone},${rTone},${rTone})`;
    rctx.fillRect(0, y, size, 1.5);
  }

  return {
    bumpMap: new THREE.CanvasTexture(bumpC),
    roughnessMap: new THREE.CanvasTexture(roughC),
    colorMap: new THREE.CanvasTexture(colC),
  };
}

function createFineLeather(): ProceduralTexturePack {
  const size = 512;
  const [bumpC, bctx] = makeCanvas(size);
  const [roughC, rctx] = makeCanvas(size);

  bctx.fillStyle = '#404040';
  bctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#858585';
  rctx.fillRect(0, 0, size, size);

  const cell = 16;
  let seed = 777;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let y = 0; y < size; y += cell) {
    for (let x = 0; x < size; x += cell) {
      const cx = x + cell * 0.5 + (rand() - 0.5) * 4;
      const cy = y + cell * 0.5 + (rand() - 0.5) * 4;
      const r = cell * (0.38 + rand() * 0.14);
      const grad = bctx.createRadialGradient(cx, cy, 1, cx, cy, r);
      grad.addColorStop(0, '#f0f0f0');
      grad.addColorStop(0.75, '#b8b8b8');
      grad.addColorStop(1, '#303030');
      bctx.fillStyle = grad;
      bctx.beginPath();
      bctx.arc(cx, cy, r, 0, Math.PI * 2);
      bctx.fill();

      rctx.fillStyle = '#5a5a5a';
      rctx.beginPath();
      rctx.arc(cx, cy, r * 0.85, 0, Math.PI * 2);
      rctx.fill();
    }
  }

  return {
    bumpMap: new THREE.CanvasTexture(bumpC),
    roughnessMap: new THREE.CanvasTexture(roughC),
    colorMap: null,
  };
}

function createConcrete(): ProceduralTexturePack {
  const size = 512;
  const [bumpC, bctx] = makeCanvas(size);
  const [roughC, rctx] = makeCanvas(size);
  const [colC, cctx] = makeCanvas(size);
  bctx.fillStyle = '#7f7f7f'; bctx.fillRect(0,0,size,size);
  rctx.fillStyle = '#b8b8b8'; rctx.fillRect(0,0,size,size);
  cctx.fillStyle = '#cfcfcf'; cctx.fillRect(0,0,size,size);
  let seed = 303;
  const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  for (let i = 0; i < 7000; i++) {
    const x = rand() * size, y = rand() * size;
    const v = Math.floor(60 + rand() * 160);
    bctx.fillStyle = `rgba(${v},${v},${v},${0.08 + rand()*0.12})`;
    bctx.fillRect(x, y, 1 + rand()*2, 1 + rand()*2);
  }
  for (let i = 0; i < 18; i++) {
    const x = rand()*size, y = rand()*size, r = 20 + rand()*70;
    const g = cctx.createRadialGradient(x,y,2,x,y,r);
    const d = Math.floor(150 + rand()*70);
    g.addColorStop(0, `rgba(${d},${d},${d},0.25)`);
    g.addColorStop(1, 'rgba(200,200,200,0)');
    cctx.fillStyle = g; cctx.beginPath(); cctx.arc(x,y,r,0,Math.PI*2); cctx.fill();
  }
  for (let i = 0; i < 12; i++) {
    bctx.strokeStyle = 'rgba(40,40,40,0.35)'; bctx.lineWidth = 0.5 + rand()*1.2;
    bctx.beginPath(); let x=rand()*size, y=rand()*size; bctx.moveTo(x,y);
    for(let k=0;k<6;k++){ x+= (rand()-0.5)*60; y+= (rand()-0.5)*60; bctx.lineTo(x,y);} bctx.stroke();
  }
  return { bumpMap:new THREE.CanvasTexture(bumpC), roughnessMap:new THREE.CanvasTexture(roughC), colorMap:new THREE.CanvasTexture(colC) };
}

function createFabric(): ProceduralTexturePack {
  const size = 512;
  const [bumpC, bctx] = makeCanvas(size);
  const [roughC, rctx] = makeCanvas(size);
  bctx.fillStyle = '#7a7a7a'; bctx.fillRect(0,0,size,size);
  rctx.fillStyle = '#a8a8a8'; rctx.fillRect(0,0,size,size);
  const step = 6;
  for (let y=0;y<size;y+=step){
    for(let x=0;x<size;x+=step){
      const on = ((Math.floor(x/step)+Math.floor(y/step))%2===0);
      const v = on ? 175 : 95;
      bctx.fillStyle = `rgb(${v},${v},${v})`;
      bctx.fillRect(x,y,step-1,step-1);
      rctx.fillStyle = on ? '#b0b0b0' : '#8e8e8e';
      rctx.fillRect(x,y,step-1,step-1);
    }
  }
  // fine thread lines
  bctx.strokeStyle='rgba(255,255,255,0.08)'; bctx.lineWidth=0.5;
  for(let i=0;i<size;i+=step){ bctx.beginPath(); bctx.moveTo(i,0); bctx.lineTo(i,size); bctx.stroke(); bctx.beginPath(); bctx.moveTo(0,i); bctx.lineTo(size,i); bctx.stroke(); }
  return { bumpMap:new THREE.CanvasTexture(bumpC), roughnessMap:new THREE.CanvasTexture(roughC), colorMap:null };
}

function createCircuit(): ProceduralTexturePack {
  const size = 512;
  const [bumpC, bctx] = makeCanvas(size);
  const [roughC, rctx] = makeCanvas(size);
  const [colC, cctx] = makeCanvas(size);
  bctx.fillStyle='#404040'; bctx.fillRect(0,0,size,size);
  rctx.fillStyle='#8a8a8a'; rctx.fillRect(0,0,size,size);
  cctx.fillStyle='#a8a8a8'; cctx.fillRect(0,0,size,size);
  let seed=77; const rand=()=>{seed=(seed*16807)%2147483647; return (seed-1)/2147483646;};
  const grid=32;
  for(let i=0;i<120;i++){
    const x=Math.floor(rand()*(size/grid))*grid;
    const y=Math.floor(rand()*(size/grid))*grid;
    const len=(2+Math.floor(rand()*5))*grid;
    const horiz = rand()>0.5;
    [bctx,cctx].forEach((ctx,idx)=>{
      ctx.strokeStyle = idx===0 ? '#d8d8d8' : '#f0f0f0';
      ctx.lineWidth = idx===0 ? 4 : 3;
      ctx.beginPath(); ctx.moveTo(x,y);
      if(horiz) ctx.lineTo(x+len,y); else ctx.lineTo(x,y+len);
      ctx.stroke();
    });
    rctx.strokeStyle='#404040'; rctx.lineWidth=4; rctx.beginPath(); rctx.moveTo(x,y); if(horiz) rctx.lineTo(x+len,y); else rctx.lineTo(x,y+len); rctx.stroke();
    // node pads
    [bctx,cctx].forEach((ctx,idx)=>{
      ctx.fillStyle = idx===0 ? '#f5f5f5' : '#ffffff';
      ctx.beginPath(); ctx.arc(x,y,5,0,Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.arc(horiz?x+len:x, horiz?y:y+len,5,0,Math.PI*2); ctx.fill();
    });
  }
  // chip
  bctx.fillStyle='#bfbfbf'; bctx.fillRect(200,200,112,112); cctx.fillStyle='#e8e8e8'; cctx.fillRect(200,200,112,112);
  bctx.strokeStyle='#f2f2f2'; bctx.lineWidth=3; bctx.strokeRect(200,200,112,112);
  return { bumpMap:new THREE.CanvasTexture(bumpC), roughnessMap:new THREE.CanvasTexture(roughC), colorMap:new THREE.CanvasTexture(colC) };
}

function createDots(): ProceduralTexturePack {
  const size=512; const [bumpC,bctx]=makeCanvas(size); const [roughC,rctx]=makeCanvas(size);
  bctx.fillStyle='#666'; bctx.fillRect(0,0,size,size);
  rctx.fillStyle='#a0a0a0'; rctx.fillRect(0,0,size,size);
  const gap=18;
  for(let y=0;y<size+gap;y+=gap){
    for(let x=0;x<size+gap;x+=gap){
      const r=4.5;
      const g=bctx.createRadialGradient(x,y,1,x,y,r);
      g.addColorStop(0,'#f2f2f2'); g.addColorStop(1,'#555');
      bctx.fillStyle=g; bctx.beginPath(); bctx.arc(x,y,r,0,Math.PI*2); bctx.fill();
      rctx.fillStyle='#5a5a5a'; rctx.beginPath(); rctx.arc(x,y,r*0.9,0,Math.PI*2); rctx.fill();
    }
  }
  return { bumpMap:new THREE.CanvasTexture(bumpC), roughnessMap:new THREE.CanvasTexture(roughC), colorMap:null };
}

function createWaves(): ProceduralTexturePack {
  const size=512; const [bumpC,bctx]=makeCanvas(size); const [roughC,rctx]=makeCanvas(size);
  bctx.fillStyle='#808080'; bctx.fillRect(0,0,size,size);
  rctx.fillStyle='#a5a5a5'; rctx.fillRect(0,0,size,size);
  for(let y=-20;y<size+20;y+=10){
    bctx.beginPath();
    for(let x=0;x<=size;x+=4){
      const yy = y + Math.sin(x*0.04 + y*0.08)*6 + Math.sin(x*0.015)*10;
      if(x===0) bctx.moveTo(x,yy); else bctx.lineTo(x,yy);
    }
    const v = 120 + ((y/10)%2)*50;
    bctx.strokeStyle=`rgba(${v},${v},${v},0.55)`; bctx.lineWidth=2.2; bctx.stroke();
    rctx.beginPath();
    for(let x=0;x<=size;x+=4){
      const yy = y + Math.sin(x*0.04 + y*0.08)*6 + Math.sin(x*0.015)*10;
      if(x===0) rctx.moveTo(x,yy); else rctx.lineTo(x,yy);
    }
    rctx.strokeStyle='rgba(90,90,90,0.35)'; rctx.lineWidth=2; rctx.stroke();
  }
  return { bumpMap:new THREE.CanvasTexture(bumpC), roughnessMap:new THREE.CanvasTexture(roughC), colorMap:null };
}

function createScratches(): ProceduralTexturePack {
  const size=512; const [bumpC,bctx]=makeCanvas(size); const [roughC,rctx]=makeCanvas(size);
  bctx.fillStyle='#808080'; bctx.fillRect(0,0,size,size);
  rctx.fillStyle='#9a9a9a'; rctx.fillRect(0,0,size,size);
  let seed=909; const rand=()=>{seed=(seed*16807)%2147483647; return (seed-1)/2147483646;};
  for(let i=0;i<900;i++){
    const x=rand()*size, y=rand()*size;
    const len=20+rand()*160; const ang=rand()*Math.PI*2;
    const x2=x+Math.cos(ang)*len, y2=y+Math.sin(ang)*len;
    const v = rand()>0.5 ? 220 : 40;
    bctx.strokeStyle=`rgba(${v},${v},${v},${0.12+rand()*0.2})`; bctx.lineWidth=0.4+rand()*1.2;
    bctx.beginPath(); bctx.moveTo(x,y); bctx.lineTo(x2,y2); bctx.stroke();
    rctx.strokeStyle=`rgba(120,120,120,${0.08+rand()*0.12})`; rctx.lineWidth=bctx.lineWidth; rctx.beginPath(); rctx.moveTo(x,y); rctx.lineTo(x2,y2); rctx.stroke();
  }
  return { bumpMap:new THREE.CanvasTexture(bumpC), roughnessMap:new THREE.CanvasTexture(roughC), colorMap:null };
}

function createSnakeSkin(): ProceduralTexturePack {
  const size=512; const [bumpC,bctx]=makeCanvas(size); const [roughC,rctx]=makeCanvas(size); const [colC,cctx]=makeCanvas(size);
  bctx.fillStyle='#4a4a4a'; bctx.fillRect(0,0,size,size);
  rctx.fillStyle='#8a8a8a'; rctx.fillRect(0,0,size,size);
  cctx.fillStyle='#cfcfcf'; cctx.fillRect(0,0,size,size);
  const rw=34, rh=22;
  for(let row=-1; row<size/rh+2; row++){
    for(let col=-1; col<size/rw+2; col++){
      const cx = col*rw + ((row%2)*rw*0.5);
      const cy = row*rh;
      const grad=bctx.createRadialGradient(cx,cy,1,cx,cy,rw*0.55);
      grad.addColorStop(0,'#f0f0f0'); grad.addColorStop(0.7,'#9a9a9a'); grad.addColorStop(1,'#383838');
      bctx.fillStyle=grad; bctx.beginPath(); bctx.ellipse(cx,cy,rw*0.5,rh*0.52,0,0,Math.PI*2); bctx.fill();
      bctx.strokeStyle='#2a2a2a'; bctx.lineWidth=1.2; bctx.stroke();
      cctx.fillStyle = ((row+col)%3===0)?'#e8e8e8':'#bdbdbd';
      cctx.beginPath(); cctx.ellipse(cx,cy,rw*0.46,rh*0.46,0,0,Math.PI*2); cctx.fill();
      rctx.fillStyle='#4f4f4f'; rctx.beginPath(); rctx.ellipse(cx,cy,rw*0.46,rh*0.46,0,0,Math.PI*2); rctx.fill();
    }
  }
  return { bumpMap:new THREE.CanvasTexture(bumpC), roughnessMap:new THREE.CanvasTexture(roughC), colorMap:new THREE.CanvasTexture(colC) };
}

function createHoneycomb(): ProceduralTexturePack {
  const size=512; const [bumpC,bctx]=makeCanvas(size); const [roughC,rctx]=makeCanvas(size); const [colC,cctx]=makeCanvas(size);
  bctx.fillStyle='#2f2f2f'; bctx.fillRect(0,0,size,size);
  rctx.fillStyle='#b0b0b0'; rctx.fillRect(0,0,size,size);
  cctx.fillStyle='#c9c9c9'; cctx.fillRect(0,0,size,size);
  const r=20, dx=r*1.5, dy=r*Math.sqrt(3);
  for(let row=-1; row<size/dy+2; row++){
    for(let col=-1; col<size/dx+2; col++){
      const cx = col*dx; const cy=row*dy + ((col%2)?dy*0.5:0);
      const draw=(ctx:CanvasRenderingContext2D,rad:number)=>{ ctx.beginPath(); for(let k=0;k<6;k++){ const a=Math.PI/3*k; const px=cx+Math.cos(a)*rad; const py=cy+Math.sin(a)*rad; if(k===0)ctx.moveTo(px,py); else ctx.lineTo(px,py);} ctx.closePath(); };
      draw(bctx,r-1); bctx.strokeStyle='#f0f0f0'; bctx.lineWidth=3; bctx.stroke();
      const g=bctx.createRadialGradient(cx,cy,2,cx,cy,r-3); g.addColorStop(0,'#9a9a9a'); g.addColorStop(1,'#3a3a3a'); bctx.fillStyle=g; bctx.fill();
      draw(cctx,r-2); cctx.fillStyle='#d8d8d8'; cctx.fill(); cctx.strokeStyle='#ffffff'; cctx.lineWidth=2; cctx.stroke();
      draw(rctx,r-2); rctx.fillStyle='#7a7a7a'; rctx.fill(); rctx.strokeStyle='#4a4a4a'; rctx.lineWidth=2.5; rctx.stroke();
    }
  }
  return { bumpMap:new THREE.CanvasTexture(bumpC), roughnessMap:new THREE.CanvasTexture(roughC), colorMap:new THREE.CanvasTexture(colC) };
}

function createBricks(): ProceduralTexturePack {
  const size=512; const [bumpC,bctx]=makeCanvas(size); const [roughC,rctx]=makeCanvas(size); const [colC,cctx]=makeCanvas(size);
  bctx.fillStyle='#6b6b6b'; bctx.fillRect(0,0,size,size);
  rctx.fillStyle='#b5b5b5'; rctx.fillRect(0,0,size,size);
  cctx.fillStyle='#d2d2d2'; cctx.fillRect(0,0,size,size);
  const brickH=48, brickW=96, mortar=6;
  for(let row=0; row<size/brickH+1; row++){
    const offset = (row%2)* (brickW/2);
    for(let col=-1; col<size/brickW+2; col++){
      const x = col*brickW + offset + mortar/2;
      const y = row*brickH + mortar/2;
      const w = brickW - mortar;
      const h = brickH - mortar;
      const shade = 150 + ((row*7+col*13)%35);
      cctx.fillStyle=`rgb(${shade},${shade},${shade})`; cctx.fillRect(x,y,w,h);
      const gv = 130 + ((row*5+col*11)%50);
      bctx.fillStyle=`rgb(${gv},${gv},${gv})`; bctx.fillRect(x,y,w,h);
      bctx.strokeStyle='rgba(40,40,40,0.35)'; bctx.lineWidth=2; bctx.strokeRect(x,y,w,h);
      rctx.fillStyle='#9a9a9a'; rctx.fillRect(x,y,w,h);
    }
  }
  return { bumpMap:new THREE.CanvasTexture(bumpC), roughnessMap:new THREE.CanvasTexture(roughC), colorMap:new THREE.CanvasTexture(colC) };
}

function createDenim(): ProceduralTexturePack {
  const size=512; const [bumpC,bctx]=makeCanvas(size); const [roughC,rctx]=makeCanvas(size); const [colC,cctx]=makeCanvas(size);
  bctx.fillStyle='#6f6f6f'; bctx.fillRect(0,0,size,size);
  rctx.fillStyle='#a8a8a8'; rctx.fillRect(0,0,size,size);
  cctx.fillStyle='#bfc8d8'; cctx.fillRect(0,0,size,size);
  // diagonal twill
  for(let y=-size;y<size*2;y+=4){
    bctx.strokeStyle = ((Math.floor(y/4)%2)===0)?'#d8d8d8':'#5f5f5f';
    bctx.lineWidth=2;
    bctx.beginPath(); bctx.moveTo(0,y); bctx.lineTo(size,y+size); bctx.stroke();
    cctx.strokeStyle = ((Math.floor(y/4)%2)===0)?'#d7deea':'#9aa9c2';
    cctx.lineWidth=2;
    cctx.beginPath(); cctx.moveTo(0,y); cctx.lineTo(size,y+size); cctx.stroke();
  }
  // cross fibers
  for(let y=-size;y<size*2;y+=8){
    bctx.strokeStyle='rgba(255,255,255,0.06)'; bctx.lineWidth=1;
    bctx.beginPath(); bctx.moveTo(0,y+size); bctx.lineTo(size,y); bctx.stroke();
  }
  return { bumpMap:new THREE.CanvasTexture(bumpC), roughnessMap:new THREE.CanvasTexture(roughC), colorMap:new THREE.CanvasTexture(colC) };
}

export function getProceduralTexturePack(
  type: SurfaceTextureType,
  scale = 1
): ProceduralTexturePack {
  if (type === 'smooth') {
    return { bumpMap: null, roughnessMap: null, colorMap: null };
  }

  let base = packCache.get(type);
  if (!base) {
    switch (type) {
      case 'brushed':
        base = createBrushedMetal();
        break;
      case 'carbon':
        base = createCarbonHex();
        break;
      case 'glitter':
        base = createGlitter();
        break;
      case 'water':
        base = createWaterDrops();
        break;
      case 'diamond':
        base = createDiamondPlate();
        break;
      case 'islamic':
        base = createIslamicGeometric();
        break;
      case 'hammered':
        base = createHammeredMetal();
        break;
      case 'roughStone':
        base = createRoughStone();
        break;
      case 'marble':
        base = createLuxuryMarble();
        break;
      case 'wood':
        base = createLuxuryWood();
        break;
      case 'leather':
        base = createFineLeather();
        break;
      case 'concrete':
        base = createConcrete();
        break;
      case 'fabric':
        base = createFabric();
        break;
      case 'circuit':
        base = createCircuit();
        break;
      case 'dots':
        base = createDots();
        break;
      case 'waves':
        base = createWaves();
        break;
      case 'scratches':
        base = createScratches();
        break;
      case 'snakeSkin':
        base = createSnakeSkin();
        break;
      case 'honeycomb':
        base = createHoneycomb();
        break;
      case 'bricks':
        base = createBricks();
        break;
      case 'denim':
        base = createDenim();
        break;
      default:
        base = { bumpMap: null, roughnessMap: null, colorMap: null };
        break;
    }
    packCache.set(type, base);
  }

  // Clone lightweight texture wrappers with independent repeat scale
  const rep = Math.max(0.2, scale * 0.85);
  return {
    bumpMap: base.bumpMap ? configureRepeat(base.bumpMap.clone(), rep) : null,
    roughnessMap: base.roughnessMap ? configureRepeat(base.roughnessMap.clone(), rep) : null,
    colorMap: base.colorMap ? configureRepeat(base.colorMap.clone(), rep) : null,
  };
}
