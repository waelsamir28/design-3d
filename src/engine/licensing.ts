// Design 3D Studio PRO — Deterministic Device Code & Activation Verification Engine
// Uses a pure synchronous 128-bit multi-round cryptographic mixer so it works identically
// across Web, Desktop Portable .exe, HTTPS, and standalone offline file:// Developer Keygen.

const DEVICE_STORAGE_KEY = 'd3ds_device_code_v1';
const LICENSE_STORAGE_KEY = 'd3ds_pro_license_v1';

// Shared secret signature between Design 3D Studio & Developer Keygen (م / وائل الجمال)
const STUDIO_SECRET = 'WAEL-ALGAMMAL-D3DS-PRO-2026-2027-01222355769';
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 32 unambiguous chars (no 0/O/1/I)

function rotl32(x: number, r: number): number {
  return ((x << r) | (x >>> (32 - r))) >>> 0;
}

function mixBlock(str: string, seed: number): number {
  let h = (0x811c9dc5 ^ seed) >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
    h = rotl32(h, 13);
    h = (Math.imul(h, 0x9e3779b1) + (i * 0x85ebca6b)) >>> 0;
  }
  // Avalanche finalizer
  h ^= h >>> 16;
  h = Math.imul(h, 0x7feb352d) >>> 0;
  h ^= h >>> 15;
  h = Math.imul(h, 0x846ca68b) >>> 0;
  h ^= h >>> 16;
  return h >>> 0;
}

function encodeChunk(val: number, len = 4): string {
  let out = '';
  let v = val >>> 0;
  for (let i = 0; i < len; i++) {
    out += ALPHABET[v & 31];
    v = (v >>> 5) ^ ((val >>> ((i + 1) * 3)) & 31);
  }
  return out;
}

export function normalizeCode(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9-]/g, '').trim();
}

export function getOrCreateDeviceCode(): string {
  try {
    const existing = localStorage.getItem(DEVICE_STORAGE_KEY);
    if (existing && /^D3DS-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(existing)) {
      return existing;
    }
  } catch {
    // ignore storage errors
  }

  // Gather stable browser/hardware hints + install entropy
  const hw = [
    navigator.userAgent || 'UA',
    navigator.language || 'AR',
    String(navigator.hardwareConcurrency || 4),
    `${screen.width}x${screen.height}x${screen.colorDepth}`,
    Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
    String(Date.now()),
    String(Math.random()),
  ].join('|');

  const p1 = encodeChunk(mixBlock(hw, 0x13579bdf), 4);
  const p2 = encodeChunk(mixBlock(hw + '#B', 0x2468ace0), 4);
  const p3 = encodeChunk(mixBlock(hw + '#C', 0x55aa33cc), 4);
  const code = `D3DS-${p1}-${p2}-${p3}`;

  try {
    localStorage.setItem(DEVICE_STORAGE_KEY, code);
  } catch {
    // ignore
  }
  return code;
}

export function computeExpectedActivationKey(deviceCodeRaw: string): string {
  const dc = normalizeCode(deviceCodeRaw);
  const base = `${dc}::${STUDIO_SECRET}`;
  const s1 = mixBlock(base + ':K1', 0x4a7c159b);
  const s2 = mixBlock(base + ':K2:' + s1.toString(16), 0x8b3e29d1);
  const s3 = mixBlock(base + ':K3:' + s2.toString(16), 0xc1f47e63);
  const s4 = mixBlock(base + ':K4:' + s3.toString(16), 0x6d92a4b7);
  return `PRO-${encodeChunk(s1, 4)}-${encodeChunk(s2, 4)}-${encodeChunk(s3, 4)}-${encodeChunk(s4, 4)}`;
}

export function verifyActivationKey(deviceCode: string, enteredKey: string): boolean {
  const cleanEntered = normalizeCode(enteredKey);
  if (!cleanEntered || cleanEntered.length < 16) return false;
  const expected = computeExpectedActivationKey(deviceCode);
  return cleanEntered === expected;
}

export interface StoredLicense {
  activated: boolean;
  deviceCode: string;
  activationKey: string;
  activatedAt: string;
}

export function loadStoredLicense(deviceCode: string): StoredLicense | null {
  try {
    const raw = localStorage.getItem(LICENSE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredLicense;
    if (
      parsed &&
      parsed.activated &&
      parsed.deviceCode === deviceCode &&
      verifyActivationKey(deviceCode, parsed.activationKey)
    ) {
      return parsed;
    }
  } catch {
    // ignore
  }
  return null;
}

export function saveLicense(deviceCode: string, activationKey: string): StoredLicense {
  const lic: StoredLicense = {
    activated: true,
    deviceCode: normalizeCode(deviceCode),
    activationKey: normalizeCode(activationKey),
    activatedAt: new Date().toISOString(),
  };
  try {
    localStorage.setItem(LICENSE_STORAGE_KEY, JSON.stringify(lic));
  } catch {
    // ignore
  }
  return lic;
}

export function clearLicense(): void {
  try {
    localStorage.removeItem(LICENSE_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export const PRO_TEXTURES = new Set([
  'islamic',
  'diamond',
  'water',
  'hammered',
  'marble',
  'leather',
]);

export const PRO_WARPS = new Set(['twist', 'flag', 'bulge']);
