import * as THREE from 'three';

let maxAnisotropy = 8;

export function setTextureAnisotropy(value: number) {
  maxAnisotropy = Math.max(1, value);
}

export function getTextureAnisotropy(): number {
  return maxAnisotropy;
}

// Slightly larger stitch scale so yarn texture reads clearly even from distant overview shots
const STITCH_W = 0.62;
const STITCHES = 5;

const stitchCanvas = (() => {
  const S = 256;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d')!;
  g.fillStyle = '#8b8b8b';
  g.fillRect(0, 0, S, S);
  const cw = S / STITCHES;
  g.lineCap = 'round';
  for (let r = 0; r < STITCHES; r++) {
    for (let i = 0; i < STITCHES; i++) {
      const cx = (i + (r % 2 ? 0.5 : 0)) * cw + cw / 2;
      const cy = r * cw + cw / 2;
      for (const dx of [-S, 0, S]) {
        for (const s of [-1, 1]) {
          g.beginPath();
          g.moveTo(cx + dx + s * cw * 0.36, cy - cw * 0.4);
          g.quadraticCurveTo(cx + dx + s * cw * 0.14, cy + cw * 0.04, cx + dx, cy + cw * 0.4);
          // Deeper shadow groove + bright yarn highlight for distance legibility while staying matte/flat
          g.strokeStyle = '#3f3f3f';
          g.lineWidth = cw * 0.42;
          g.stroke();
          g.strokeStyle = '#dcdcdc';
          g.lineWidth = cw * 0.3;
          g.stroke();
          g.strokeStyle = '#ffffff';
          g.lineWidth = cw * 0.12;
          g.stroke();
        }
      }
    }
  }
  return c;
})();

const texCache = new Map<string, THREE.CanvasTexture>();

export function stitchTex(rx: number, ry: number, srgb: boolean): THREE.CanvasTexture {
  const key = `${rx}x${ry}|${srgb ? 1 : 0}|${maxAnisotropy}`;
  const cached = texCache.get(key);
  if (cached) return cached;
  const t = new THREE.CanvasTexture(stitchCanvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = maxAnisotropy;
  texCache.set(key, t);
  return t;
}

const matCache = new Map<string, THREE.MeshPhysicalMaterial>();

export function yarn(color: string, rx = 3, ry = 2): THREE.MeshPhysicalMaterial {
  const key = `${color}|${rx}|${ry}`;
  const cached = matCache.get(key);
  if (cached) return cached;
  const col = new THREE.Color(color);
  // Vivid, crisp kids-channel yarn saturation directly in PBR color space (never CSS)
  col.offsetHSL(0, 0.16, 0.02);
  const mat = new THREE.MeshPhysicalMaterial({
    color: col.clone().multiplyScalar(2.22),
    map: stitchTex(rx, ry, true),
    bumpMap: stitchTex(rx, ry, false),
    bumpScale: 3.15,
    roughness: 0.92,
    metalness: 0.0,
    sheen: 1.0,
    sheenRoughness: 0.54,
    sheenColor: col.clone().lerp(new THREE.Color(1, 1, 1), 0.42),
  });
  matCache.set(key, mat);
  return mat;
}

export function woodMaterial(color: string, roughness = 0.74): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness: 0.02,
  });
}

export const threadMaterial = new THREE.MeshStandardMaterial({
  color: 0x1a1412,
  roughness: 0.9,
});

export const SPHERE_GEO = new THREE.SphereGeometry(1, 24, 18);
export const CONE_GEO = new THREE.ConeGeometry(1, 1, 14);
export const EYE_TORUS_GEO = new THREE.TorusGeometry(1, 0.2, 6, 16, Math.PI);
const ZV = new THREE.Vector3(0, 0, 1);

export function sh<T extends THREE.Object3D>(m: T): T {
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export function ell(
  parent: THREE.Object3D,
  color: string,
  pos: [number, number, number],
  rad: number | [number, number, number],
  rot: [number, number, number] = [0, 0, 0]
): THREE.Mesh {
  const [rx, ry, rz] = typeof rad === 'number' ? [rad, rad, rad] : rad;
  const rxT = Math.max(2, Math.round((2 * Math.PI * ((rx + rz) / 2)) / STITCH_W));
  const ryT = Math.max(1, Math.round((Math.PI * ry) / STITCH_W));
  const m = sh(new THREE.Mesh(SPHERE_GEO, yarn(color, rxT, ryT)));
  m.position.set(...pos);
  m.scale.set(rx, ry, rz);
  m.rotation.set(...rot);
  parent.add(m);
  return m;
}

export function cone(
  parent: THREE.Object3D,
  color: string,
  pos: [number, number, number],
  r: number,
  h: number,
  rot: [number, number, number] = [0, 0, 0]
): THREE.Mesh {
  const rxT = Math.max(2, Math.round((2 * Math.PI * r) / STITCH_W));
  const ryT = Math.max(1, Math.round(h / STITCH_W));
  const m = sh(new THREE.Mesh(CONE_GEO, yarn(color, rxT, ryT)));
  m.position.set(...pos);
  m.scale.set(r, h, r);
  m.rotation.set(...rot);
  parent.add(m);
  return m;
}

export type CurveWithRadius = THREE.CatmullRomCurve3 & {
  rAt: (t: number) => number;
};

export function chain(
  parent: THREE.Object3D,
  color: string,
  pts: [number, number, number][],
  r0: number,
  r1: number,
  n = 28
): CurveWithRadius {
  const curve = new THREE.CatmullRomCurve3(
    pts.map((p) => new THREE.Vector3(...p))
  ) as CurveWithRadius;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const p = curve.getPoint(t);
    const r = r0 + (r1 - r0) * t;
    ell(parent, color, [p.x, p.y, p.z], r);
  }
  curve.rAt = (t: number) => r0 + (r1 - r0) * t;
  return curve;
}

export function bands(
  parent: THREE.Object3D,
  curve: CurveWithRadius,
  color: string,
  ts: number[],
  grow = 1.06
) {
  for (const t of ts) {
    const p = curve.getPoint(t);
    const tg = curve.getTangent(t);
    const r = curve.rAt(t) * grow;
    const m = ell(parent, color, [p.x, p.y, p.z], [r, r, 0.055]);
    m.quaternion.setFromUnitVectors(ZV, tg);
  }
}

export function spot(
  parent: THREE.Object3D,
  color: string,
  center: [number, number, number],
  radii: [number, number, number],
  u: [number, number, number],
  sx: number,
  sy = sx,
  flat = 0.05
): THREE.Mesh {
  const v = new THREE.Vector3(...u).normalize();
  const p: [number, number, number] = [
    center[0] + v.x * radii[0],
    center[1] + v.y * radii[1],
    center[2] + v.z * radii[2],
  ];
  const n = new THREE.Vector3(v.x / radii[0], v.y / radii[1], v.z / radii[2]).normalize();
  const m = ell(parent, color, p, [sx, sy, flat]);
  m.quaternion.setFromUnitVectors(ZV, n);
  return m;
}

export function spotAt(
  parent: THREE.Object3D,
  color: string,
  pos: [number, number, number],
  normal: [number, number, number],
  sx: number,
  sy = sx
): THREE.Mesh {
  const m = ell(parent, color, pos, [sx, sy, 0.05]);
  m.quaternion.setFromUnitVectors(ZV, new THREE.Vector3(...normal).normalize());
  return m;
}

export interface FaceOptions {
  hr: number;
  eyeS?: number;
  ex?: number;
  ey?: number;
  ez?: number;
  eyeRot?: number;
  cx?: number;
  cy?: number;
  cz?: number;
  mw?: number;
  my?: number;
  mz?: number;
}

export function face(h: THREE.Object3D, o: FaceOptions) {
  const hr = o.hr;
  const es = o.eyeS ?? 1;
  for (const s of [-1, 1]) {
    const e = new THREE.Mesh(EYE_TORUS_GEO, threadMaterial);
    const sc = (0.085 * es * hr) / 0.5;
    e.scale.set(sc, sc, sc);
    e.position.set(s * (o.ex ?? 0.8 * hr), o.ey ?? 0.2 * hr, o.ez ?? 0.55 * hr);
    e.rotation.y = s * (o.eyeRot ?? 1.0);
    e.userData.isEye = true;
    e.userData.baseEyeScaleY = sc;
    h.add(e);
    ell(
      h,
      '#f4a0b4',
      [s * (o.cx ?? 0.82 * hr), o.cy ?? -0.2 * hr, o.cz ?? 0.5 * hr],
      [(0.11 * hr) / 0.5, (0.09 * hr) / 0.5, 0.03],
      [0, s * (o.eyeRot ?? 1.0) * 0.9, 0]
    );
  }
  const sm = new THREE.Mesh(EYE_TORUS_GEO, threadMaterial);
  const ms = ((0.1 * hr) / 0.5) * (o.mw ?? 1);
  sm.scale.set(ms, ms * 0.8, ms);
  sm.rotation.z = Math.PI;
  sm.position.set(0, o.my ?? -0.3 * hr, o.mz ?? 0.95 * hr);
  h.add(sm);
}

export function teeth(h: THREE.Object3D, y: number, z: number, n = 4, w = 0.3) {
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * ((w * 2) / n);
    cone(h, '#fbf6ea', [x, y, z - Math.abs(x) * 0.5], 0.04, 0.11, [Math.PI, 0, 0]);
  }
}

export function makeTableWoodTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const g = c.getContext('2d')!;
  g.fillStyle = '#8b5b36';
  g.fillRect(0, 0, 1024, 1024);
  for (let p = 0; p < 8; p++) {
    g.fillStyle = `hsl(${27 + (p % 3) * 2}, ${38 + (p % 2) * 5}%, ${30 + (p % 3) * 3}%)`;
    g.fillRect(0, p * 128, 1024, 128);
    for (let i = 0; i < 45; i++) {
      g.strokeStyle = `rgba(34, 16, 6, ${0.08 + (i % 5) * 0.035})`;
      g.lineWidth = 0.8 + (i % 3) * 0.7;
      const y = p * 128 + ((i * 23) % 124);
      g.beginPath();
      g.moveTo(0, y);
      g.bezierCurveTo(320, y + (i % 2 ? 4 : -4), 700, y + (i % 3 ? -3 : 3), 1024, y);
      g.stroke();
    }
    g.fillStyle = 'rgba(30, 14, 5, 0.42)';
    g.fillRect(0, p * 128, 1024, 2.5);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = maxAnisotropy;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 2);
  return t;
}

export function makeMeadowMatTexture(): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const g = c.getContext('2d')!;
  g.fillStyle = '#6ec24f';
  g.fillRect(0, 0, 1024, 1024);

  // Stronger concentric crochet grass loops so they stay crisp & readable from high overview angles
  for (let r = 508; r > 12; r -= 16) {
    const shade = 44 + Math.sin(r * 0.055) * 5;
    g.strokeStyle = `hsl(104, 58%, ${shade}%)`;
    g.lineWidth = 14;
    g.beginPath();
    g.arc(512, 512, r, 0, Math.PI * 2);
    g.stroke();

    g.strokeStyle = 'rgba(28, 72, 16, 0.36)';
    g.lineWidth = 2.6;
    const steps = Math.max(12, Math.floor(r / 3.8));
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      g.beginPath();
      g.moveTo(512 + Math.cos(a) * (r - 6.5), 512 + Math.sin(a) * (r - 6.5));
      g.lineTo(512 + Math.cos(a + 0.04) * (r + 6.5), 512 + Math.sin(a + 0.04) * (r + 6.5));
      g.stroke();
    }
  }

  // Braided cream crochet border around meadow perimeter
  g.strokeStyle = '#f2e4c2';
  g.lineWidth = 20;
  g.beginPath();
  g.arc(512, 512, 501, 0, Math.PI * 2);
  g.stroke();
  g.strokeStyle = '#cfa972';
  g.lineWidth = 4.5;
  g.beginPath();
  g.arc(512, 512, 491, 0, Math.PI * 2);
  g.stroke();

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const bump = new THREE.CanvasTexture(c);
  bump.colorSpace = THREE.NoColorSpace;
  bump.anisotropy = maxAnisotropy;
  return { map, bump };
}

export function makeWoolRoadTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = '#edd18f';
  g.fillRect(0, 0, 512, 128);

  const rows = 4;
  const rh = 128 / rows;
  for (let r = 0; r < rows; r++) {
    const cy = r * rh + rh / 2;
    g.fillStyle = r % 2 === 0 ? '#fae6b4' : '#e5c176';
    g.fillRect(0, r * rh + 2, 512, rh - 4);
    g.strokeStyle = '#9e7030';
    g.lineWidth = 4;
    for (let x = -16; x < 530; x += 22) {
      g.beginPath();
      g.moveTo(x, cy - rh * 0.36);
      g.quadraticCurveTo(x + 11, cy, x + 20, cy + rh * 0.36);
      g.stroke();
    }
  }
  g.fillStyle = '#bd9252';
  g.fillRect(0, 0, 512, 10);
  g.fillRect(0, 118, 512, 10);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(16, 1);
  t.anisotropy = maxAnisotropy;
  return t;
}

export function makeSignTexture(
  label: string,
  accentColor: string,
  bgColor = '#fff7e5'
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const g = c.getContext('2d')!;

  g.fillStyle = bgColor;
  g.fillRect(0, 0, 512, 160);

  g.strokeStyle = accentColor;
  g.lineWidth = 14;
  g.strokeRect(10, 10, 492, 140);

  g.fillStyle = '#3b2818';
  g.font = '700 50px "Plus Jakarta Sans", system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(label, 256, 84, 448);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = maxAnisotropy;
  return t;
}

export function makeNumberBadgeTexture(num: number, accentColor: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 160;
  const g = c.getContext('2d')!;

  g.fillStyle = '#fff8e8';
  g.fillRect(0, 0, 160, 160);
  g.strokeStyle = accentColor;
  g.lineWidth = 14;
  g.strokeRect(8, 8, 144, 144);

  g.fillStyle = '#2d1e12';
  g.font = '700 98px "Fraunces", Georgia, serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(String(num), 80, 86);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = maxAnisotropy;
  return t;
}

export function makeBackdropTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const g = c.getContext('2d')!;
  const grd = g.createLinearGradient(0, 0, 0, 512);
  grd.addColorStop(0, '#3d2c1f');
  grd.addColorStop(0.65, '#5c402a');
  grd.addColorStop(1, '#755236');
  g.fillStyle = grd;
  g.fillRect(0, 0, 1024, 512);

  g.filter = 'blur(14px)';
  const blob = (x: number, y: number, rx: number, ry: number, col: string) => {
    g.fillStyle = col;
    g.beginPath();
    g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    g.fill();
  };
  blob(140, 110, 130, 100, '#44703a');
  blob(80, 60, 80, 70, '#5d8e41');
  blob(240, 190, 80, 60, '#a6854c');
  blob(820, 95, 190, 45, '#895930');
  const bookCols = ['#c0392b', '#2e86c1', '#d4ac0d', '#27ae60', '#e67e22', '#8e44ad'];
  bookCols.forEach((col, i) => blob(720 + i * 32, 85, 14, 42, col));
  g.filter = 'blur(6px)';
  for (let i = 0; i < 24; i++) {
    blob(
      40 + ((i * 89) % 940),
      28 + ((i * 47) % 190),
      6 + (i % 4) * 2,
      6 + (i % 4) * 2,
      'rgba(255, 218, 138, 0.88)'
    );
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
