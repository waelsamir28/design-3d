import * as THREE from 'three';

export interface Point2D {
  x: number;
  y: number;
}

export interface ExtractedTextShapes {
  mainShapes: THREE.Shape[];
  rimShapes: THREE.Shape[];
  mainPolygons: Point2D[][];
  rimPolygons: Point2D[][];
  width: number;
  height: number;
}

// Memoization cache to keep slider/lighting/material updates instant (60fps)
const shapeCache = new Map<string, ExtractedTextShapes>();
const MAX_CACHE = 40;

function polygonSignedArea(pts: Point2D[]): number {
  let area = 0;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    area += (pts[j].x + pts[i].x) * (pts[j].y - pts[i].y);
  }
  return area * 0.5;
}

function pointInPolygon(p: Point2D, poly: Point2D[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;
    const intersect =
      yi > p.y !== yj > p.y && p.x < ((xj - xi) * (p.y - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function perpDistance(p: Point2D, a: Point2D, b: Point2D): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-10) {
    return Math.hypot(p.x - a.x, p.y - a.y);
  }
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq));
  const projX = a.x + t * dx;
  const projY = a.y + t * dy;
  return Math.hypot(p.x - projX, p.y - projY);
}

function simplifyRDP(pts: Point2D[], epsilon: number): Point2D[] {
  if (pts.length <= 3) return pts;
  let maxDist = 0;
  let maxIdx = 0;
  const first = pts[0];
  const last = pts[pts.length - 1];

  for (let i = 1; i < pts.length - 1; i++) {
    const d = perpDistance(pts[i], first, last);
    if (d > maxDist) {
      maxDist = d;
      maxIdx = i;
    }
  }

  if (maxDist > epsilon) {
    const left = simplifyRDP(pts.slice(0, maxIdx + 1), epsilon);
    const right = simplifyRDP(pts.slice(maxIdx), epsilon);
    return left.slice(0, -1).concat(right);
  }
  return [first, last];
}

function simplifyClosedPolygon(pts: Point2D[], epsilon: number): Point2D[] {
  if (pts.length < 5) return pts;
  // Split closed loop at the two farthest-apart points to avoid seam artifacts
  let maxD = -1;
  let splitIdx = Math.floor(pts.length / 2);
  const p0 = pts[0];
  for (let i = 1; i < pts.length; i++) {
    const d = (pts[i].x - p0.x) ** 2 + (pts[i].y - p0.y) ** 2;
    if (d > maxD) {
      maxD = d;
      splitIdx = i;
    }
  }
  const half1 = simplifyRDP(pts.slice(0, splitIdx + 1), epsilon);
  const half2 = simplifyRDP([...pts.slice(splitIdx), pts[0]], epsilon);
  const combined = [...half1.slice(0, -1), ...half2.slice(0, -1)];
  return combined.length >= 3 ? combined : pts;
}

// Corner-preserving gentle smoothing: rounds curved edges while keeping sharp corners (> 48 deg) crisp
function smoothPolygonPreserveCorners(pts: Point2D[], iterations = 2): Point2D[] {
  let current = pts;
  const n = current.length;
  if (n < 5) return current;

  for (let iter = 0; iter < iterations; iter++) {
    const next: Point2D[] = new Array(n);
    for (let i = 0; i < n; i++) {
      const prev = current[(i - 1 + n) % n];
      const curr = current[i];
      const nxt = current[(i + 1) % n];

      const v1x = curr.x - prev.x;
      const v1y = curr.y - prev.y;
      const v2x = nxt.x - curr.x;
      const v2y = nxt.y - curr.y;
      const l1 = Math.hypot(v1x, v1y) + 1e-8;
      const l2 = Math.hypot(v2x, v2y) + 1e-8;
      const cosAngle = (v1x * v2x + v1y * v2y) / (l1 * l2);

      // If sharp corner (dot < 0.65, ~49 deg turn), preserve vertex sharply
      if (cosAngle < 0.65) {
        next[i] = curr;
      } else {
        next[i] = {
          x: prev.x * 0.22 + curr.x * 0.56 + nxt.x * 0.22,
          y: prev.y * 0.22 + curr.y * 0.56 + nxt.y * 0.22,
        };
      }
    }
    current = next;
  }
  return current;
}

function extractContoursFromAlpha(
  alpha: Uint8Array,
  w: number,
  h: number,
  threshold = 127.5
): Point2D[][] {
  const interp = (v1: number, v2: number): number => {
    const denom = v2 - v1;
    if (Math.abs(denom) < 1e-6) return 0.5;
    return Math.max(0.001, Math.min(0.999, (threshold - v1) / denom));
  };

  interface Seg {
    x1: number;
    y1: number;
    x2: number;
    y2: number;
  }

  const segments: Seg[] = [];

  const getEdgePt = (
    edge: number,
    x: number,
    y: number,
    tl: number,
    tr: number,
    br: number,
    bl: number
  ): [number, number] => {
    switch (edge) {
      case 0:
        return [x + interp(tl, tr), y];
      case 1:
        return [x + 1, y + interp(tr, br)];
      case 2:
        return [x + interp(bl, br), y + 1];
      default:
        return [x, y + interp(tl, bl)];
    }
  };

  const addSeg = (
    eA: number,
    eB: number,
    x: number,
    y: number,
    tl: number,
    tr: number,
    br: number,
    bl: number
  ) => {
    const [x1, y1] = getEdgePt(eA, x, y, tl, tr, br, bl);
    const [x2, y2] = getEdgePt(eB, x, y, tl, tr, br, bl);
    segments.push({ x1, y1, x2, y2 });
  };

  for (let y = 0; y < h - 1; y++) {
    const row0 = y * w;
    const row1 = (y + 1) * w;
    for (let x = 0; x < w - 1; x++) {
      const tl = alpha[row0 + x];
      const tr = alpha[row0 + x + 1];
      const br = alpha[row1 + x + 1];
      const bl = alpha[row1 + x];

      const idx =
        (tl >= threshold ? 8 : 0) |
        (tr >= threshold ? 4 : 0) |
        (br >= threshold ? 2 : 0) |
        (bl >= threshold ? 1 : 0);

      if (idx === 0 || idx === 15) continue;

      switch (idx) {
        case 1:
          addSeg(2, 3, x, y, tl, tr, br, bl);
          break;
        case 2:
          addSeg(1, 2, x, y, tl, tr, br, bl);
          break;
        case 3:
          addSeg(1, 3, x, y, tl, tr, br, bl);
          break;
        case 4:
          addSeg(0, 1, x, y, tl, tr, br, bl);
          break;
        case 5: {
          const center = (tl + tr + br + bl) * 0.25;
          if (center >= threshold) {
            addSeg(0, 3, x, y, tl, tr, br, bl);
            addSeg(2, 1, x, y, tl, tr, br, bl);
          } else {
            addSeg(0, 1, x, y, tl, tr, br, bl);
            addSeg(2, 3, x, y, tl, tr, br, bl);
          }
          break;
        }
        case 6:
          addSeg(0, 2, x, y, tl, tr, br, bl);
          break;
        case 7:
          addSeg(0, 3, x, y, tl, tr, br, bl);
          break;
        case 8:
          addSeg(3, 0, x, y, tl, tr, br, bl);
          break;
        case 9:
          addSeg(2, 0, x, y, tl, tr, br, bl);
          break;
        case 10: {
          const center = (tl + tr + br + bl) * 0.25;
          if (center >= threshold) {
            addSeg(3, 2, x, y, tl, tr, br, bl);
            addSeg(1, 0, x, y, tl, tr, br, bl);
          } else {
            addSeg(3, 0, x, y, tl, tr, br, bl);
            addSeg(1, 2, x, y, tl, tr, br, bl);
          }
          break;
        }
        case 11:
          addSeg(1, 0, x, y, tl, tr, br, bl);
          break;
        case 12:
          addSeg(3, 1, x, y, tl, tr, br, bl);
          break;
        case 13:
          addSeg(2, 1, x, y, tl, tr, br, bl);
          break;
        case 14:
          addSeg(3, 2, x, y, tl, tr, br, bl);
          break;
      }
    }
  }

  // Chain segments into closed loops
  const keyOf = (x: number, y: number) => `${Math.round(x * 100)},${Math.round(y * 100)}`;
  const startMap = new Map<string, number[]>();
  for (let i = 0; i < segments.length; i++) {
    const k = keyOf(segments[i].x1, segments[i].y1);
    const arr = startMap.get(k);
    if (arr) arr.push(i);
    else startMap.set(k, [i]);
  }

  const visited = new Uint8Array(segments.length);
  const loops: Point2D[][] = [];

  for (let i = 0; i < segments.length; i++) {
    if (visited[i]) continue;
    const loop: Point2D[] = [];
    let currIdx = i;
    let safety = 0;

    while (currIdx !== -1 && !visited[currIdx] && safety < segments.length + 2) {
      safety++;
      visited[currIdx] = 1;
      const seg = segments[currIdx];
      loop.push({ x: seg.x1, y: seg.y1 });

      const nextKey = keyOf(seg.x2, seg.y2);
      const candidates = startMap.get(nextKey);
      currIdx = -1;
      if (candidates) {
        for (const c of candidates) {
          if (!visited[c]) {
            currIdx = c;
            break;
          }
        }
      }
    }

    if (loop.length >= 4) {
      loops.push(loop);
    }
  }

  return loops;
}

function polygonsToThreeShapes(
  rawLoops: Point2D[][],
  centerX: number,
  centerY: number,
  worldScale: number,
  simplifyEps: number
): { shapes: THREE.Shape[]; normalizedPolys: Point2D[][] } {
  // Smooth, simplify, and filter tiny dust artifacts
  const cleaned: { pts: Point2D[]; absArea: number }[] = [];

  for (const loop of rawLoops) {
    const smoothed = smoothPolygonPreserveCorners(loop, 2);
    const simplified = simplifyClosedPolygon(smoothed, simplifyEps);
    if (simplified.length < 3) continue;
    const area = Math.abs(polygonSignedArea(simplified));
    if (area < 9) continue; // ignore sub-pixel specks
    cleaned.push({ pts: simplified, absArea: area });
  }

  // Sort largest area first so parents always precede children
  cleaned.sort((a, b) => b.absArea - a.absArea);

  const n = cleaned.length;
  const parentIdx = new Int32Array(n).fill(-1);
  const depth = new Int32Array(n).fill(0);

  for (let i = 0; i < n; i++) {
    const testPt = cleaned[i].pts[0];
    // Find smallest enclosing polygon (closest ancestor)
    for (let j = i - 1; j >= 0; j--) {
      if (pointInPolygon(testPt, cleaned[j].pts)) {
        parentIdx[i] = j;
        depth[i] = depth[j] + 1;
        break;
      }
    }
  }

  // Convert to world space (Y flipped up, centered at 0,0)
  const toWorld = (pts: Point2D[], wantCCW: boolean): Point2D[] => {
    const mapped = pts.map((p) => ({
      x: (p.x - centerX) * worldScale,
      y: -(p.y - centerY) * worldScale,
    }));
    // In Y-up math, polygonSignedArea returns negative for CCW (due to j-i ordering check below)
    let signed = 0;
    for (let i = 0, j = mapped.length - 1; i < mapped.length; j = i++) {
      signed += mapped[j].x * mapped[i].y - mapped[i].x * mapped[j].y;
    }
    const isCCW = signed > 0;
    if (isCCW !== wantCCW) {
      mapped.reverse();
    }
    return mapped;
  };

  const shapeByIdx = new Map<number, THREE.Shape>();
  const shapes: THREE.Shape[] = [];
  const normalizedPolys: Point2D[][] = [];

  for (let i = 0; i < n; i++) {
    const isOuter = depth[i] % 2 === 0;
    if (isOuter) {
      const worldPts = toWorld(cleaned[i].pts, true);
      const shape = new THREE.Shape();
      shape.moveTo(worldPts[0].x, worldPts[0].y);
      for (let k = 1; k < worldPts.length; k++) {
        shape.lineTo(worldPts[k].x, worldPts[k].y);
      }
      shape.closePath();
      shapeByIdx.set(i, shape);
      shapes.push(shape);
      normalizedPolys.push(worldPts);
    } else {
      const pIdx = parentIdx[i];
      const parentShape = shapeByIdx.get(pIdx);
      if (parentShape) {
        const holePts = toWorld(cleaned[i].pts, false);
        const hole = new THREE.Path();
        hole.moveTo(holePts[0].x, holePts[0].y);
        for (let k = 1; k < holePts.length; k++) {
          hole.lineTo(holePts[k].x, holePts[k].y);
        }
        hole.closePath();
        parentShape.holes.push(hole);
        normalizedPolys.push(holePts);
      }
    }
  }

  return { shapes, normalizedPolys };
}

export function extractTextTo3DShapes(options: {
  text: string;
  fontFamily: string;
  fontWeight: number;
  letterSpacing?: number;
  outerRimEnabled: boolean;
  outerRimWidth: number;
}): ExtractedTextShapes {
  const trimmed = options.text.trim();
  if (!trimmed) {
    return { mainShapes: [], rimShapes: [], mainPolygons: [], rimPolygons: [], width: 0, height: 0 };
  }

  const cacheKey = [
    trimmed,
    options.fontFamily,
    options.fontWeight,
    options.letterSpacing ?? 0,
    options.outerRimEnabled ? 1 : 0,
    Math.round(options.outerRimWidth * 100),
  ].join('|');

  const cached = shapeCache.get(cacheKey);
  if (cached) return cached;

  const fontSize = 150;
  const fontSpec = `${options.fontWeight} ${fontSize}px "${options.fontFamily}", "Cairo", sans-serif`;

  const measureCanvas = document.createElement('canvas');
  const mctx = measureCanvas.getContext('2d')!;
  mctx.font = fontSpec;

  const isArabic = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/.test(trimmed);
  const metrics = mctx.measureText(trimmed);

  const rimPx = options.outerRimEnabled ? Math.max(6, Math.round(options.outerRimWidth * 130)) : 0;
  const pad = Math.max(40, rimPx + 24);

  const rawWidth = Math.ceil(metrics.width + (options.letterSpacing || 0) * trimmed.length * 10);
  const canvasW = Math.min(2600, Math.max(256, rawWidth + pad * 2 + 80));
  const canvasH = Math.min(900, Math.max(280, Math.ceil(fontSize * 2.1 + pad * 2)));

  const renderCanvas = document.createElement('canvas');
  renderCanvas.width = canvasW;
  renderCanvas.height = canvasH;
  const ctx = renderCanvas.getContext('2d', { willReadFrequently: true })!;

  const drawText = (mode: 'main' | 'rim') => {
    ctx.clearRect(0, 0, canvasW, canvasH);
    ctx.font = fontSpec;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.direction = isArabic ? 'rtl' : 'ltr';
    if ('letterSpacing' in ctx && !isArabic && options.letterSpacing) {
      (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${options.letterSpacing * 8}px`;
    }

    const cx = canvasW / 2;
    const cy = canvasH / 2 + fontSize * 0.04;

    if (mode === 'rim') {
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.miterLimit = 2;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = rimPx * 2;
      ctx.strokeText(trimmed, cx, cy);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(trimmed, cx, cy);
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.fillText(trimmed, cx, cy);
    }
  };

  // Helper to scan tight bounding box and copy alpha channel
  const grabAlphaBox = (
    box?: { minX: number; minY: number; maxX: number; maxY: number }
  ) => {
    const img = ctx.getImageData(0, 0, canvasW, canvasH).data;
    let minX = canvasW;
    let minY = canvasH;
    let maxX = 0;
    let maxY = 0;

    if (box) {
      minX = box.minX;
      minY = box.minY;
      maxX = box.maxX;
      maxY = box.maxY;
    } else {
      for (let y = 0; y < canvasH; y++) {
        const row = y * canvasW;
        for (let x = 0; x < canvasW; x++) {
          if (img[(row + x) * 4 + 3] > 20) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }
      if (minX >= maxX || minY >= maxY) {
        return null;
      }
      const margin = Math.max(8, rimPx + 8);
      minX = Math.max(0, minX - margin);
      minY = Math.max(0, minY - margin);
      maxX = Math.min(canvasW - 1, maxX + margin);
      maxY = Math.min(canvasH - 1, maxY + margin);
    }

    const bw = maxX - minX + 1 + 4; // 2px zero padding each side guarantees closed contours
    const bh = maxY - minY + 1 + 4;
    const alpha = new Uint8Array(bw * bh);

    for (let y = minY; y <= maxY; y++) {
      const srcRow = y * canvasW;
      const dstRow = (y - minY + 2) * bw;
      for (let x = minX; x <= maxX; x++) {
        alpha[dstRow + (x - minX + 2)] = img[(srcRow + x) * 4 + 3];
      }
    }

    return { alpha, bw, bh, minX, minY, maxX, maxY };
  };

  // 1. Render main text first
  drawText('main');
  const mainBox = grabAlphaBox();
  if (!mainBox) {
    return { mainShapes: [], rimShapes: [], mainPolygons: [], rimPolygons: [], width: 0, height: 0 };
  }

  // Unified center & scale for both main text and outer rim so they stay 100% concentric
  const centerX = mainBox.bw / 2;
  const centerY = mainBox.bh / 2;
  const worldScale = 2.0 / fontSize;

  const mainLoops = extractContoursFromAlpha(mainBox.alpha, mainBox.bw, mainBox.bh, 127.5);
  const { shapes: mainShapes, normalizedPolys: mainPolygons } = polygonsToThreeShapes(
    mainLoops,
    centerX,
    centerY,
    worldScale,
    0.45
  );

  // 2. Render Outer Rim / Double-Layered Casing using the exact same bounding box
  let rimShapes: THREE.Shape[] = [];
  let rimPolygons: Point2D[][] = [];
  if (options.outerRimEnabled && rimPx > 0) {
    drawText('rim');
    const rimBox = grabAlphaBox({
      minX: mainBox.minX,
      minY: mainBox.minY,
      maxX: mainBox.maxX,
      maxY: mainBox.maxY,
    });
    if (rimBox) {
      const rimLoops = extractContoursFromAlpha(rimBox.alpha, rimBox.bw, rimBox.bh, 127.5);
      const rimRes = polygonsToThreeShapes(rimLoops, centerX, centerY, worldScale, 0.55);
      rimShapes = rimRes.shapes;
      rimPolygons = rimRes.normalizedPolys;
    }
  }

  const result: ExtractedTextShapes = {
    mainShapes,
    rimShapes,
    mainPolygons,
    rimPolygons,
    width: (mainBox.maxX - mainBox.minX) * worldScale,
    height: (mainBox.maxY - mainBox.minY) * worldScale,
  };

  if (shapeCache.size >= MAX_CACHE) {
    const firstKey = shapeCache.keys().next().value;
    if (firstKey) shapeCache.delete(firstKey);
  }
  shapeCache.set(cacheKey, result);
  return result;
}

export function clearShapeCache() {
  shapeCache.clear();
}

export function polygonsToSvgPathData(polys: Point2D[][], scale = 100, offsetX = 0, offsetY = 0): string {
  return polys
    .map((poly) => {
      if (poly.length < 3) return '';
      const first = poly[0];
      let d = `M ${(first.x * scale + offsetX).toFixed(2)} ${(-first.y * scale + offsetY).toFixed(2)}`;
      for (let i = 1; i < poly.length; i++) {
        d += ` L ${(poly[i].x * scale + offsetX).toFixed(2)} ${(-poly[i].y * scale + offsetY).toFixed(2)}`;
      }
      d += ' Z';
      return d;
    })
    .filter(Boolean)
    .join(' ');
}
