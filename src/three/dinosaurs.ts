import * as THREE from 'three';
import { DINOSAURS, getLocationPose } from '../data/dinosaurs';
import {
  DinoAction,
  DinoEmotion,
  DinoId,
  DinoLocation,
  LookTargetId,
  NamedMarkId,
  PropKey,
} from '../types/studio';
import {
  bands,
  chain,
  cone,
  CurveWithRadius,
  ell,
  face,
  FaceOptions,
  sh,
  spot,
  spotAt,
  teeth,
  yarn,
} from './materials';
import { buildSafePath, getEpisodeMarkPose, Waypoint } from './navigation';

export interface DinoActor {
  id: DinoId;
  index: number;
  name: string;
  group: THREE.Group;
  baseScale: number;
  phase: number;
  excite: number;
  action: DinoAction;
  emotion: DinoEmotion;
  lookTarget: LookTargetId | null;
  actionDelaySec: number;
  actionTimer: number;
  location: DinoLocation;
  activeMark: NamedMarkId | null;
  targetX: number;
  targetY: number;
  targetZ: number;
  targetRotY: number;
  currentX: number;
  currentY: number;
  currentZ: number;
  currentRotY: number;
  waypoints: Waypoint[];
  head: THREE.Group | null;
  tails: THREE.Group[];
  necks: THREE.Group[];
  wings: Array<{ g: THREE.Group; s: number; base: number }>;
  arms: Array<{ g: THREE.Object3D; s: number; baseZ: number }>;
  eyes: Array<{ mesh: THREE.Object3D; baseY: number }>;
  blinkTimer: number;
  selectionRing: THREE.Mesh;
}

function makeContactShadow(): THREE.Mesh {
  const geo = new THREE.CircleGeometry(0.95, 24);
  const mat = new THREE.MeshBasicMaterial({
    color: 0x1a1008,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  });
  const m = new THREE.Mesh(geo, mat);
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.015;
  return m;
}

function makeSelectionRing(color: string): THREE.Mesh {
  const geo = new THREE.RingGeometry(1.02, 1.2, 36);
  const mat = new THREE.MeshBasicMaterial({
    color,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
  });
  const m = new THREE.Mesh(geo, mat);
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.028;
  m.visible = false;
  return m;
}

function tailPivot(d: DinoActor, pos: [number, number, number]): THREE.Group {
  const p = new THREE.Group();
  p.position.set(...pos);
  d.group.add(p);
  d.tails.push(p);
  return p;
}

function headAt(d: DinoActor, pos: [number, number, number]): THREE.Group {
  const h = new THREE.Group();
  h.position.set(...pos);
  d.group.add(h);
  d.head = h;
  return h;
}

interface BipedOptions {
  color: string;
  belly: string;
  hr?: number;
  body?: [number, number, number];
  sw?: number;
  sh?: number;
  sl?: number;
  hy?: number;
  hz?: number;
  tailLen?: number;
  tailR?: number;
  armL?: number;
  feet?: string;
  toe?: string;
  face?: Partial<FaceOptions>;
}

function biped(d: DinoActor, o: BipedOptions) {
  const g = d.group;
  const c = o.color;
  const bel = o.belly;
  const [bx, by, bz] = o.body || [0.55, 0.72, 0.52];
  const hr = o.hr || 0.5;

  ell(g, c, [0, 1.05, 0], [bx, by, bz]);
  ell(g, bel, [0, 1.0, bz * 0.55], [bx * 0.68, by * 0.85, bz * 0.62]);

  for (const s of [-1, 1]) {
    ell(g, c, [s * 0.36, 0.5, 0], [0.25, 0.42, 0.29]);
    ell(g, o.feet || c, [s * 0.36, 0.1, 0.14], [0.25, 0.11, 0.37]);
    for (let i = -1; i <= 1; i++) {
      ell(
        g,
        o.toe || bel,
        [s * 0.36 + i * 0.12, 0.1, 0.5 - Math.abs(i) * 0.03],
        [0.065, 0.06, 0.09]
      );
    }
    const al = o.armL || 0.3;
    const armPivot = new THREE.Group();
    armPivot.position.set(s * (bx + 0.02), 1.15, 0.22);
    g.add(armPivot);
    const arm = ell(armPivot, c, [0, 0, 0.08], [0.12, 0.12, al], [0.55, s * 0.18, 0]);
    for (let i = -1; i <= 1; i += 2) {
      cone(
        armPivot,
        '#fbf6ea',
        [s * 0.03 + i * 0.05, -0.15, 0.08 + al * 0.9],
        0.025,
        0.08,
        [Math.PI / 2 + 0.5, 0, 0]
      );
    }
    d.arms.push({ g: armPivot, s, baseZ: arm.rotation.z });
  }

  const h = new THREE.Group();
  h.position.set(0, o.hy ?? 1.88, o.hz ?? 0.22);
  g.add(h);
  d.head = h;

  ell(h, c, [0, 0, 0], [hr, hr * 0.95, hr]);
  const sw = o.sw ?? 0.34;
  const shh = o.sh ?? 0.28;
  const sl = o.sl ?? 0.45;
  ell(h, c, [0, -0.1, hr * 0.95 - 0.02 + sl * 0.2], [sw, shh, sl]);
  ell(h, bel, [0, -0.24, hr * 0.9 + sl * 0.12], [sw * 0.85, 0.13, sl * 0.85]);
  face(h, { hr, my: -0.17, mz: hr * 0.95 + sl * 0.62, ...(o.face || {}) });

  const tp = tailPivot(d, [0, 0.8, -bz * 0.6]);
  const tl = o.tailLen ?? 1.5;
  const curve = chain(
    tp,
    c,
    [
      [0, 0, 0],
      [0.05, -0.1, -tl * 0.35],
      [-0.08, -0.35, -tl * 0.7],
      [0.12, -0.52, -tl],
    ],
    o.tailR ?? 0.4,
    0.08
  );

  return { h, curve, tp, bx, by, bz, hr };
}

interface QuadOptions {
  color: string;
  belly: string;
  body: [number, number, number];
  y0?: number;
  tailLen?: number;
  tailR?: number;
  legC?: string;
  feet?: string;
  toe?: string;
}

function quad(d: DinoActor, o: QuadOptions): { curve: CurveWithRadius; tp: THREE.Group } {
  const g = d.group;
  const c = o.color;
  const bel = o.belly;
  const [bx, by, bz] = o.body;
  const y0 = o.y0 ?? 0.8;

  ell(g, c, [0, y0, 0], [bx, by, bz]);
  ell(g, bel, [0, y0 - by * 0.45, bz * 0.12], [bx * 0.78, by * 0.62, bz * 0.8]);

  for (const s of [-1, 1]) {
    for (const zf of [0.52, -0.5]) {
      ell(g, o.legC || c, [s * bx * 0.74, 0.34, zf * bz], [0.25, 0.36, 0.27]);
      ell(g, o.feet || bel, [s * bx * 0.74, 0.08, zf * bz + 0.1], [0.26, 0.1, 0.33]);
      for (let i = -1; i <= 1; i++) {
        ell(
          g,
          o.toe || bel,
          [s * bx * 0.74 + i * 0.1, 0.08, zf * bz + 0.43],
          [0.06, 0.055, 0.07]
        );
      }
    }
  }

  const tp = tailPivot(d, [0, y0 - 0.05, -bz * 0.8]);
  const tl = o.tailLen ?? 1.5;
  const curve = chain(
    tp,
    c,
    [
      [0, 0, 0],
      [0.04, -0.06, -tl * 0.4],
      [-0.1, -0.2, -tl * 0.75],
      [0.1, -0.3, -tl],
    ],
    o.tailR ?? 0.38,
    0.08
  );

  return { curve, tp };
}

interface CeratopsOptions {
  color: string;
  belly: string;
  beak: string;
  horn: string;
  frill: string;
  frillRim: string;
  rimCol: string;
  fw: number;
  fh: number;
  spotCol: string;
  feet: string;
  spikes?: boolean;
  noseH?: number;
  browH?: number;
  spots: Array<{ u: [number, number, number]; s: number }>;
}

function ceratops(d: DinoActor, o: CeratopsOptions) {
  const b = quad(d, {
    color: o.color,
    belly: o.belly,
    body: [0.66, 0.58, 0.95],
    y0: 0.78,
    tailLen: 1.4,
    feet: o.feet,
  });
  const h = headAt(d, [0, 0.88, 1.0]);
  const hr = 0.5;
  ell(h, o.color, [0, 0, 0], hr);
  ell(h, o.beak, [0, -0.12, 0.5], [0.22, 0.2, 0.3]);
  ell(h, o.color, [0, 0.38, -0.3], [o.fw, o.fh, 0.17], [-0.3, 0, 0]);
  ell(h, o.frillRim, [0, 0.36, -0.4], [o.fw + 0.1, o.fh + 0.1, 0.13], [-0.3, 0, 0]);
  ell(h, o.frill, [0, 0.38, -0.33], [o.fw - 0.12, o.fh - 0.1, 0.18], [-0.3, 0, 0]);

  const n = o.spikes ? 7 : 11;
  for (let i = 0; i < n; i++) {
    const a = -1.25 + (2.5 * i) / (n - 1);
    const px = Math.sin(a) * (o.fw + 0.05);
    const py = 0.4 + Math.cos(a) * (o.fh + 0.05) - 0.03;
    if (o.spikes) {
      cone(h, o.rimCol, [px, py, -0.48], 0.1, 0.34, [-0.3, 0, -Math.sin(a) * 1.0]);
    } else {
      ell(h, o.rimCol, [px, py, -0.42], 0.11);
    }
  }
  cone(h, o.horn, [0, 0.14, 0.78], 0.09, o.noseH ?? 0.28, [Math.PI / 2 - 0.5, 0, 0]);
  for (const s of [-1, 1]) {
    cone(h, o.horn, [s * 0.26, 0.48, 0.4], 0.075, o.browH ?? 0.38, [
      Math.PI / 2 - 0.9,
      0,
      -s * 0.15,
    ]);
  }
  face(h, { hr, mz: 0.7, my: -0.3, ex: 0.4, ey: 0.14, ez: 0.4, eyeRot: 0.9 });
  for (const sp of o.spots) {
    spot(d.group, o.spotCol, [0, 0.78, 0], [0.66, 0.58, 0.95], sp.u, sp.s);
  }
  spot(h, o.spotCol, [0, 0.38, -0.3], [o.fw - 0.15, o.fh - 0.12, 0.2], [-0.3, 0.2, 0.9], 0.11);
  spot(h, o.spotCol, [0, 0.38, -0.3], [o.fw - 0.15, o.fh - 0.12, 0.2], [0.4, -0.2, 0.9], 0.09);
  spot(h, o.spotCol, [0, 0.38, -0.3], [o.fw - 0.15, o.fh - 0.12, 0.2], [0.2, 0.4, 0.9], 0.08);
  return b;
}

function buildDinoGeometry(d: DinoActor) {
  switch (d.id) {
    case 'tiranossauro': {
      const b = biped(d, {
        color: '#5aa83a',
        belly: '#efe2c0',
        hr: 0.52,
        sw: 0.36,
        sh: 0.3,
        sl: 0.46,
        tailLen: 1.7,
      });
      teeth(b.h, -0.2, 0.52 + 0.46 * 0.9, 5, 0.3);
      for (let i = 0; i < 5; i++) {
        spot(
          d.group,
          '#2f7a2e',
          [0, 1.05, 0],
          [0.55, 0.72, 0.52],
          [0, 0.35 + i * 0.12, -0.9 + i * 0.02],
          0.26 - i * 0.015,
          0.06
        );
      }
      bands(b.tp, b.curve, '#2f7a2e', [0.12, 0.3, 0.48, 0.66, 0.82]);
      for (let i = 0; i < 4; i++) {
        spot(
          b.h,
          '#2f7a2e',
          [0, 0, 0],
          [0.52, 0.5, 0.52],
          [0, 0.7 - i * 0.04, -0.35 - i * 0.15],
          0.1,
          0.05
        );
      }
      break;
    }

    case 'braquiossauro': {
      const b = quad(d, {
        color: '#3c8fd0',
        belly: '#f1e6c6',
        body: [0.7, 0.62, 0.95],
        y0: 0.9,
        tailLen: 2.2,
        tailR: 0.44,
      });
      const neckG = new THREE.Group();
      d.group.add(neckG);
      d.necks.push(neckG);
      const npts: [number, number, number][] = [
        [0, 1.0, 0.7],
        [0, 1.7, 1.05],
        [0, 2.5, 1.15],
        [0, 3.2, 1.25],
      ];
      const nc = chain(neckG, '#3c8fd0', npts, 0.46, 0.3, 30);
      chain(
        neckG,
        '#f1e6c6',
        npts.map((p) => [p[0], p[1] - 0.05, p[2] + 0.26]),
        0.24,
        0.17,
        26
      );
      const h = new THREE.Group();
      h.position.set(0, 3.38, 1.38);
      neckG.add(h);
      d.head = h;
      ell(h, '#3c8fd0', [0, 0, 0], 0.46);
      ell(h, '#3c8fd0', [0, -0.1, 0.4], [0.3, 0.24, 0.36]);
      face(h, { hr: 0.46, my: -0.2, mz: 0.7 });
      for (const t of [0.15, 0.4, 0.65, 0.85]) {
        const p = nc.getPoint(t);
        const r = nc.rAt(t);
        for (const s of [-1, 1]) {
          spotAt(neckG, '#2b5fb0', [p.x + s * r * 0.95, p.y, p.z], [s, 0, 0], 0.14 + (1 - t) * 0.04, 0.14);
        }
      }
      for (const s of [-1, 1]) {
        for (const [y, z, r] of [
          [0.2, 0.3, 0.22],
          [-0.2, -0.2, 0.2],
          [0.35, -0.45, 0.16],
        ]) {
          spotAt(d.group, '#2b5fb0', [s * 0.7, 0.9 + y, z], [s, 0, 0], r);
        }
      }
      bands(b.tp, b.curve, '#2b5fb0', [0.2, 0.45, 0.7]);
      break;
    }

    case 'triceratops': {
      ceratops(d, {
        color: '#7a4ab5',
        belly: '#efe4c8',
        beak: '#f1e4c4',
        horn: '#f1e4c4',
        frill: '#8e5cc8',
        frillRim: '#efe4c8',
        rimCol: '#efe4c8',
        fw: 0.9,
        fh: 0.82,
        spotCol: '#e87bb0',
        feet: '#efe4c8',
        spots: [
          { u: [1, 0.4, 0.3], s: 0.14 },
          { u: [1, 0.1, -0.3], s: 0.16 },
          { u: [-1, 0.4, 0.2], s: 0.15 },
          { u: [-1, 0.1, -0.4], s: 0.13 },
          { u: [0.3, 1, -0.2], s: 0.15 },
          { u: [-0.4, 1, 0.3], s: 0.12 },
        ],
      });
      break;
    }

    case 'espinossauro': {
      const b = biped(d, {
        color: '#f08a2a',
        belly: '#f3e0b8',
        hr: 0.5,
        sw: 0.3,
        sh: 0.26,
        sl: 0.55,
        tailLen: 1.7,
      });
      const sail = new THREE.Group();
      d.group.add(sail);
      ell(sail, '#f4b53c', [0, 1.88, -0.32], [0.08, 0.76, 0.84]);
      ell(sail, '#d63c2a', [0, 1.85, -0.26], [0.11, 0.7, 0.78]);
      for (let i = 0; i < 7; i++) {
        const f = -0.95 + (1.9 * i) / 6;
        const a = f * 0.62;
        ell(
          sail,
          '#f2a32e',
          [0, 1.4 + Math.cos(a) * 0.5, -0.26 - Math.sin(a) * 0.5],
          [0.13, 0.5, 0.045],
          [-a, 0, 0]
        );
      }
      for (let i = 0; i < 4; i++) {
        spot(d.group, '#f2a32e', [0, 1.0, 0], [0.55, 0.72, 0.52], [0, 0.5 - i * 0.28, 0.95], 0.3, 0.05);
      }
      bands(b.tp, b.curve, '#d9741c', [0.2, 0.4, 0.6, 0.8]);
      break;
    }

    case 'pteranodonte': {
      const b = biped(d, {
        color: '#f2b828',
        belly: '#f6e7b8',
        hr: 0.44,
        body: [0.42, 0.62, 0.42],
        sw: 0.14,
        sh: 0.12,
        sl: 0.62,
        hy: 1.8,
        hz: 0.18,
        tailLen: 0.8,
        tailR: 0.25,
        feet: '#f2b828',
        toe: '#f6e7b8',
      });
      ell(b.h, '#f2b828', [0, 0.2, -0.55], [0.13, 0.15, 0.75], [-0.35, 0, 0]);
      ell(b.h, '#f2b828', [0, 0.28, -0.3], [0.2, 0.3, 0.4], [-0.3, 0, 0]);
      const shape = new THREE.Shape();
      shape.moveTo(0, 0.5);
      shape.lineTo(1.9, 1.0);
      shape.quadraticCurveTo(1.7, 0.25, 1.3, 0.2);
      shape.quadraticCurveTo(1.05, -0.35, 0.65, -0.05);
      shape.quadraticCurveTo(0.4, -0.4, 0, -0.25);
      shape.closePath();
      const wg = new THREE.ExtrudeGeometry(shape, {
        depth: 0.12,
        bevelEnabled: true,
        bevelThickness: 0.05,
        bevelSize: 0.05,
        bevelSegments: 2,
      });
      const wmat = yarn('#f1dcab', 2, 2);
      for (const s of [-1, 1]) {
        const piv = new THREE.Group();
        piv.position.set(s * 0.4, 1.3, -0.05);
        piv.rotation.y = s * -0.3;
        piv.rotation.z = s * 0.28;
        piv.scale.setScalar(0.78);
        d.group.add(piv);
        const w = sh(new THREE.Mesh(wg, wmat));
        w.scale.x = s;
        w.position.z = -0.06;
        piv.add(w);
        const rib = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0.5, 0),
          new THREE.Vector3(0.9, 0.74, 0.04),
          new THREE.Vector3(1.9, 1.0, 0.04),
        ]);
        for (let i = 0; i <= 10; i++) {
          const p = rib.getPoint(i / 10);
          ell(piv, '#f2b828', [s * p.x, p.y, 0.04], 0.07);
        }
        for (const [x, y] of [
          [1.3, 0.2],
          [0.65, -0.05],
        ]) {
          for (let i = 0; i <= 6; i++) {
            ell(
              piv,
              '#f2b828',
              [s * (0.1 + ((x - 0.1) * i) / 6), 0.5 + ((y - 0.5) * i) / 6, 0.04],
              0.055
            );
          }
        }
        d.wings.push({ g: piv, s, base: s * 0.28 });
      }
      for (let i = 0; i < 3; i++) {
        spot(d.group, '#f6e7b8', [0, 1.05, 0], [0.42, 0.62, 0.42], [0, 0.2 - i * 0.2, 0.95], 0.2, 0.05);
      }
      break;
    }

    case 'estegossauro': {
      const b = quad(d, {
        color: '#7ab648',
        belly: '#f2e6b8',
        body: [0.62, 0.52, 1.05],
        y0: 0.75,
        tailLen: 1.5,
        tailR: 0.36,
      });
      const h = headAt(d, [0, 0.7, 1.12]);
      ell(h, '#7ab648', [0, 0, 0], 0.45);
      ell(h, '#7ab648', [0, -0.1, 0.38], [0.26, 0.23, 0.33]);
      face(h, { hr: 0.45, my: -0.18, mz: 0.68 });
      for (let i = 0; i < 7; i++) {
        const f = i / 6;
        const z = 0.7 - f * 1.5;
        const s = 0.3 + Math.sin(f * Math.PI) * 0.18;
        const y = 0.75 + 0.52 * Math.sqrt(Math.max(0.05, 1 - (z / 1.05) ** 2)) - 0.04;
        const rot: [number, number, number] = [0.35, 0, (i % 2 ? 1 : -1) * 0.14];
        ell(d.group, '#f6c13a', [0, y + s * 0.65, z - 0.03], [0.07, s + 0.05, s * 0.85 + 0.05], rot);
        ell(d.group, '#f28a2a', [0, y + s * 0.65, z], [0.1, s, s * 0.85], rot);
      }
      for (const x of [0.2, -0.2]) {
        for (let i = 0; i < 2; i++) {
          cone(b.tp, '#f6ecd0', [x * (i + 0.6), -0.1, -1.45 - i * 0.07], 0.07, 0.34, [
            -Math.PI / 2 - 0.4,
            0,
            (x > 0 ? -1 : 1) * 0.5,
          ]);
        }
      }
      for (const s of [-1, 1]) {
        for (const [y, z, r] of [
          [0.22, 0.4, 0.16],
          [0.18, -0.3, 0.15],
          [-0.05, 0.05, 0.13],
        ]) {
          spotAt(d.group, '#efe6a8', [s * 0.62, 0.75 + y, z], [s, 0, 0], r);
        }
      }
      break;
    }

    case 'anquilossauro': {
      const b = quad(d, {
        color: '#8b5a3a',
        belly: '#efdcb4',
        body: [0.76, 0.5, 1.0],
        y0: 0.62,
        tailLen: 1.5,
        tailR: 0.34,
        legC: '#8b5a3a',
        feet: '#efdcb4',
      });
      const h = headAt(d, [0, 0.62, 1.1]);
      ell(h, '#8b5a3a', [0, 0, 0], 0.46);
      ell(h, '#8b5a3a', [0, -0.1, 0.36], [0.28, 0.24, 0.3]);
      for (const s of [-1, 1]) {
        ell(h, '#ecd9ac', [s * 0.26, 0.38, 0.0], 0.11);
      }
      ell(h, '#ecd9ac', [0, 0.46, 0.05], 0.1);
      face(h, { hr: 0.46, my: -0.18, mz: 0.62 });
      for (let r = 0; r < 5; r++) {
        for (let j = -2; j <= 2; j++) {
          const u = -0.72 + r * 0.36;
          const th = j * 0.36;
          const f = Math.sqrt(1 - u * u);
          ell(
            d.group,
            (r + j) % 2 ? '#ecd9ac' : '#c89a6a',
            [0.76 * f * Math.sin(th), 0.62 + 0.5 * f * Math.cos(th) + 0.02, 1.0 * u],
            [0.16 - Math.abs(j) * 0.015, 0.12, 0.16 - Math.abs(j) * 0.015]
          );
        }
      }
      const tc = b.curve.getPoint(1);
      ell(b.tp, '#ecd9ac', [tc.x, tc.y - 0.02, tc.z - 0.2], 0.4);
      for (let i = 0; i < 6; i++) {
        const a = i * 1.05;
        ell(b.tp, '#c89a6a', [tc.x + Math.cos(a) * 0.32, tc.y + Math.sin(a) * 0.3, tc.z - 0.22], 0.11);
      }
      break;
    }

    case 'velociraptor': {
      const b = biped(d, {
        color: '#2e5fc8',
        belly: '#f1f1ee',
        hr: 0.46,
        body: [0.46, 0.7, 0.42],
        sw: 0.24,
        sh: 0.2,
        sl: 0.58,
        tailLen: 1.9,
        tailR: 0.3,
        armL: 0.42,
        feet: '#2e5fc8',
        toe: '#f1f1ee',
      });
      for (let i = 0; i < 5; i++) {
        spot(d.group, '#f1f1ee', [0, 1.05, 0], [0.46, 0.7, 0.42], [0, 0.55 - i * 0.2, -0.95], 0.2, 0.05);
      }
      bands(b.tp, b.curve, '#f1f1ee', [0.12, 0.28, 0.44, 0.6, 0.76, 0.9]);
      for (let i = 0; i < 3; i++) {
        spot(b.h, '#f1f1ee', [0, 0, 0], [0.46, 0.44, 0.46], [0, 0.8 - i * 0.04, -0.2 - i * 0.2], 0.09, 0.05);
      }
      break;
    }

    case 'parassaurolofo': {
      const b = quad(d, {
        color: '#e56a9c',
        belly: '#f3e0c8',
        body: [0.6, 0.55, 0.9],
        y0: 0.82,
        tailLen: 1.7,
      });
      const h = headAt(d, [0, 1.35, 0.95]);
      ell(h, '#e56a9c', [0, 0, 0], 0.5);
      ell(h, '#e56a9c', [0, -0.12, 0.42], [0.3, 0.22, 0.38]);
      chain(
        d.group,
        '#e56a9c',
        [
          [0, 1.0, 0.55],
          [0, 1.2, 0.75],
        ],
        0.4,
        0.38,
        5
      );
      chain(
        h,
        '#e56a9c',
        [
          [0, 0.3, -0.05],
          [0, 0.5, -0.5],
          [0, 0.55, -1.0],
          [0, 0.35, -1.45],
        ],
        0.2,
        0.11,
        26
      );
      chain(
        h,
        '#f3a0c4',
        [
          [0, 0.45, -0.5],
          [0, 0.7, -0.9],
          [0, 0.68, -1.2],
        ],
        0.07,
        0.06,
        10
      );
      face(h, { hr: 0.5, my: -0.2, mz: 0.72 });
      for (const s of [-1, 1]) {
        for (const [y, z, r] of [
          [0.25, 0.35, 0.15],
          [0.2, -0.2, 0.17],
          [-0.1, 0.0, 0.13],
        ]) {
          spotAt(d.group, '#c43f7e', [s * 0.6, 0.82 + y, z], [s, 0, 0], r);
        }
      }
      for (let i = 0; i < 3; i++) {
        spot(d.group, '#c43f7e', [0, 0.82, 0], [0.6, 0.55, 0.9], [0, 1, -0.5 + i * 0.5], 0.16);
      }
      bands(b.tp, b.curve, '#c43f7e', [0.2, 0.4, 0.6]);
      break;
    }

    case 'estiracossauro': {
      ceratops(d, {
        color: '#4a98d2',
        belly: '#f1e6c6',
        beak: '#f1e6c6',
        horn: '#f6edd4',
        frill: '#7cc2ec',
        frillRim: '#f1e6c6',
        rimCol: '#f6edd4',
        fw: 0.72,
        fh: 0.66,
        spotCol: '#2fb0aa',
        spikes: true,
        noseH: 0.4,
        browH: 0.22,
        feet: '#f1e6c6',
        spots: [
          { u: [1, 0.4, 0.3], s: 0.17 },
          { u: [1, 0.1, -0.35], s: 0.2 },
          { u: [-1, 0.45, 0.2], s: 0.16 },
          { u: [-1, 0, -0.4], s: 0.15 },
          { u: [0.3, 1, 0], s: 0.18 },
          { u: [-0.4, 1, -0.4], s: 0.14 },
        ],
      });
      break;
    }

    case 'carnotauro': {
      const b = biped(d, {
        color: '#c03232',
        belly: '#efe0c0',
        hr: 0.52,
        body: [0.56, 0.66, 0.52],
        sw: 0.36,
        sh: 0.3,
        sl: 0.36,
        tailLen: 1.5,
        armL: 0.26,
        feet: '#a02828',
        toe: '#efe0c0',
        face: { mw: 1.1 },
      });
      for (const s of [-1, 1]) {
        cone(b.h, '#f1e4c4', [s * 0.22, 0.48, 0.18], 0.07, 0.25, [0.1, 0, -s * 0.35]);
      }
      for (let i = 0; i < 4; i++) {
        spot(
          d.group,
          '#f1e4c4',
          [0, 1.05, 0],
          [0.56, 0.66, 0.52],
          [0, 0.55 - i * 0.22, 0.95],
          0.32 - i * 0.02,
          0.05
        );
      }
      for (let i = 0; i < 4; i++) {
        spot(d.group, '#f1e4c4', [0, 1.05, 0], [0.56, 0.66, 0.52], [0, 0.55 - i * 0.2, -0.95], 0.26, 0.05);
      }
      bands(b.tp, b.curve, '#f1e4c4', [0.2, 0.4, 0.6, 0.8]);
      break;
    }

    case 'plesiossauro': {
      quad(d, {
        color: '#25a99c',
        belly: '#f1e6c8',
        body: [0.66, 0.42, 1.0],
        y0: 0.5,
        tailLen: 1.2,
        tailR: 0.3,
        legC: '#25a99c',
      });
      d.group.children.forEach((ch) => {
        if (ch instanceof THREE.Mesh && ch.position.y < 0.45 && Math.abs(ch.position.x) > 0.3) {
          ch.visible = false;
        }
      });
      const neckG = new THREE.Group();
      d.group.add(neckG);
      d.necks.push(neckG);
      chain(
        neckG,
        '#25a99c',
        [
          [0, 0.65, 0.75],
          [0, 1.1, 1.15],
          [0.1, 1.7, 1.3],
          [0.15, 2.3, 1.15],
        ],
        0.34,
        0.26,
        30
      );
      const h = new THREE.Group();
      h.position.set(0.15, 2.45, 1.3);
      neckG.add(h);
      d.head = h;
      ell(h, '#25a99c', [0, 0, 0], 0.45);
      ell(h, '#25a99c', [0, -0.1, 0.4], [0.28, 0.22, 0.34]);
      face(h, { hr: 0.45, my: -0.18, mz: 0.68 });
      for (const s of [-1, 1]) {
        ell(d.group, '#1a8c83', [s * 0.86, 0.3, 0.55], [0.55, 0.09, 0.26], [0, s * 0.5, s * -0.12]);
        ell(d.group, '#1a8c83', [s * 0.8, 0.28, -0.55], [0.5, 0.09, 0.24], [0, s * -0.5, s * -0.1]);
        for (const [y, z, r] of [
          [0.22, 0.3, 0.15],
          [0.2, -0.3, 0.14],
        ]) {
          spotAt(d.group, '#f1e6c8', [s * 0.66, 0.5 + y, z], [s, 0.3, 0], r);
        }
      }
      for (let i = 0; i < 4; i++) {
        spot(
          d.group,
          '#f1e6c8',
          [0, 0.5, 0],
          [0.66, 0.42, 1.0],
          [0.3 * (i % 2 ? -1 : 1), 1, -0.5 + i * 0.35],
          0.14
        );
      }
      break;
    }
  }
}

export function createAllDinosaurs(scene: THREE.Scene): DinoActor[] {
  const actors: DinoActor[] = [];

  DINOSAURS.forEach((palette, index) => {
    const pose = getLocationPose(index, 'home');
    const group = new THREE.Group();
    const baseScale = palette.id === 'braquiossauro' ? 0.58 : 0.66;

    group.position.set(pose.x, pose.y, pose.z);
    group.rotation.y = pose.rotY;
    group.scale.setScalar(baseScale);

    const shadow = makeContactShadow();
    group.add(shadow);

    const selectionRing = makeSelectionRing(palette.primary);
    group.add(selectionRing);

    const actor: DinoActor = {
      id: palette.id,
      index,
      name: palette.name,
      group,
      baseScale,
      phase: index * 0.65,
      excite: 0,
      action: 'idle',
      emotion: 'neutro',
      lookTarget: null,
      actionDelaySec: 0,
      actionTimer: 0,
      location: 'home',
      activeMark: null,
      targetX: pose.x,
      targetY: pose.y,
      targetZ: pose.z,
      targetRotY: pose.rotY,
      currentX: pose.x,
      currentY: pose.y,
      currentZ: pose.z,
      currentRotY: pose.rotY,
      waypoints: [],
      head: null,
      tails: [],
      necks: [],
      wings: [],
      arms: [],
      eyes: [],
      blinkTimer: 1.4 + (index % 5) * 0.72,
      selectionRing,
    };

    buildDinoGeometry(actor);

    group.traverse((obj) => {
      obj.userData.dinoId = palette.id;
      if (obj.userData.isEye) {
        actor.eyes.push({
          mesh: obj,
          baseY: typeof obj.userData.baseEyeScaleY === 'number' ? obj.userData.baseEyeScaleY : obj.scale.y,
        });
      }
    });

    scene.add(group);
    actors.push(actor);
  });

  return actors;
}

function lerpAngle(current: number, target: number, alpha: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * alpha;
}

export function assignActorLocation(
  actor: DinoActor,
  location: DinoLocation
) {
  actor.activeMark = null;
  if (actor.location === location) return;
  actor.location = location;
  const pose = getLocationPose(actor.index, location);
  actor.targetX = pose.x;
  actor.targetY = pose.y;
  actor.targetZ = pose.z;
  actor.targetRotY = pose.rotY;
  actor.waypoints = buildSafePath(
    actor.index,
    actor.currentX,
    actor.currentY,
    actor.currentZ,
    location,
    pose
  );
}

export function assignActorMark(
  actor: DinoActor,
  mark: NamedMarkId,
  protagonistIndex: number,
  objectKey?: PropKey
) {
  if (actor.activeMark === mark) return;
  actor.activeMark = mark;
  const pose = getEpisodeMarkPose(mark, actor.index, protagonistIndex, objectKey);
  actor.location = pose.location;
  actor.targetX = pose.x;
  actor.targetY = pose.y;
  actor.targetZ = pose.z;
  actor.targetRotY = pose.rotY;
  actor.waypoints = buildSafePath(
    actor.index,
    actor.currentX,
    actor.currentY,
    actor.currentZ,
    pose.location,
    pose
  );
}

const _cartWorldPos = new THREE.Vector3();

export function updateDinoActors(
  actors: DinoActor[],
  dt: number,
  t: number,
  selectedId: DinoId | null,
  reduceMotion: boolean,
  cartBind?: {
    mode: 'off' | 'push' | 'ride';
    driverId: DinoId;
    seatAnchor: THREE.Object3D;
    pushAnchor: THREE.Object3D;
    cartYaw: number;
  },
  lookContext?: {
    cameraPos: THREE.Vector3;
    friendPos?: THREE.Vector3;
    objectPos?: THREE.Vector3;
    doorPos?: THREE.Vector3;
    getAnchorPos?: (target: LookTargetId) => THREE.Vector3 | null;
  }
) {
  const m = reduceMotion ? 0 : 1;
  const baseWalkSpeed = 4.6;
  const rotAlpha = 1 - Math.exp(-6.8 * dt);

  for (const d of actors) {
    d.excite = Math.max(0, d.excite - dt * 0.85);
    d.actionTimer += dt;
    d.selectionRing.visible = d.id === selectedId;

    const isCartBound =
      cartBind && cartBind.mode !== 'off' && cartBind.driverId === d.id;

    // Speed modulation based on movement action
    let walkSpeed = baseWalkSpeed;
    if (d.action === 'correr-curto') walkSpeed = 6.2;
    else if (d.action === 'andar-devagarinho' || d.action === 'andar-na-ponta') walkSpeed = 2.6;

    let moving = false;

    if (isCartBound && cartBind) {
      const anchor = cartBind.mode === 'ride' ? cartBind.seatAnchor : cartBind.pushAnchor;
      anchor.getWorldPosition(_cartWorldPos);
      d.currentX = _cartWorldPos.x;
      d.currentY = _cartWorldPos.y;
      d.currentZ = _cartWorldPos.z;
      d.currentRotY = cartBind.cartYaw;
      d.waypoints.length = 0;
      moving = cartBind.mode === 'push';
    } else if (d.waypoints.length > 0) {
      const wp = d.waypoints[0];
      const dx = wp.x - d.currentX;
      const dz = wp.z - d.currentZ;
      const dist = Math.hypot(dx, dz);
      const step = walkSpeed * dt;

      if (dist <= Math.max(0.16, step)) {
        d.currentX = wp.x;
        d.currentZ = wp.z;
        d.currentY = wp.y;
        d.waypoints.shift();
      } else {
        d.currentX += (dx / dist) * step;
        d.currentZ += (dz / dist) * step;
        d.currentY = THREE.MathUtils.lerp(d.currentY, wp.y, 1 - Math.exp(-8 * dt));
        const walkYaw = Math.atan2(dx, dz);
        d.currentRotY = lerpAngle(d.currentRotY, walkYaw, rotAlpha);
        moving = true;
      }
    } else {
      const dx = d.targetX - d.currentX;
      const dz = d.targetZ - d.currentZ;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.1) {
        const step = walkSpeed * dt;
        d.currentX += (dx / dist) * Math.min(step, dist);
        d.currentZ += (dz / dist) * Math.min(step, dist);
        d.currentY = THREE.MathUtils.lerp(d.currentY, d.targetY, rotAlpha);
        d.currentRotY = lerpAngle(d.currentRotY, Math.atan2(dx, dz), rotAlpha);
        moving = true;
      } else {
        d.currentX = d.targetX;
        d.currentZ = d.targetZ;
        d.currentY = THREE.MathUtils.lerp(d.currentY, d.targetY, rotAlpha);
        d.currentRotY = lerpAngle(d.currentRotY, d.targetRotY, rotAlpha);
      }
    }

    const ph = d.phase;
    const k = d.excite;
    const ridingCart = isCartBound && cartBind?.mode === 'ride';
    const actActive = d.actionTimer >= d.actionDelaySec;
    const at = Math.max(0, d.actionTimer - d.actionDelaySec);
    const movingHop = moving ? Math.abs(Math.sin(t * 11 + ph)) * 0.22 * m : 0;

    // Amplified LIVING IDLE (readable at 1920x1080 without jitter!)
    let actionHop = 0;
    let actionRotY = Math.sin(t * 1.15 + ph) * 0.045 * m;
    let actionTiltZ = Math.sin(t * 1.6 + ph) * 0.028 * m;
    let actionTiltX = 0;
    let headBob = Math.sin(t * 2.1 + ph) * 0.055 * m;
    let headYawBias = Math.sin(t * 1.05 + ph) * 0.14 * m;
    let headRoll = 0;
    let tailSpeed = 2.4;
    let tailAmp = 0.2;
    let wingBoost = 0.04;
    let armWave = 0;
    let eyeScaleBoost = 1.0;
    let scaleYOffset = 0;

    const effAction = actActive ? d.action : 'idle';

    switch (effAction) {
      case 'jump':
      case 'pular':
        actionHop = Math.abs(Math.sin(t * 6.5 + ph)) * 0.56 * m;
        headBob = Math.sin(t * 6.5 + ph) * 0.14 * m;
        tailSpeed = 6;
        tailAmp = 0.28;
        break;
      case 'alegria-pulinho': {
        const beat = (at * 2.2) % 2.4;
        actionHop = beat < 1.3 ? Math.abs(Math.sin(beat * Math.PI * 1.6)) * 0.42 * m : 0;
        armWave = 0.6 * m;
        tailSpeed = 7.5;
        tailAmp = 0.34;
        break;
      }
      case 'dance':
      case 'dancinha':
        actionHop = Math.abs(Math.sin(t * 7.2 + ph)) * 0.24 * m;
        actionRotY = Math.sin(t * 4.5 + ph) * 0.38 * m;
        actionTiltZ = Math.sin(t * 4.5 + ph) * 0.1 * m;
        headBob = Math.sin(t * 9 + ph) * 0.15 * m;
        tailSpeed = 8;
        tailAmp = 0.34;
        wingBoost = 0.3;
        armWave = Math.sin(t * 9 + ph) * 0.58 * m;
        break;
      case 'comemorar-grupo':
        actionHop = Math.abs(Math.sin(t * 7.8 + ph * 1.5)) * 0.48 * m;
        actionRotY = Math.sin(t * 5.2 + ph) * 0.26 * m;
        armWave = (0.75 + Math.sin(t * 11 + ph) * 0.42) * m;
        tailSpeed = 9;
        tailAmp = 0.36;
        wingBoost = 0.35;
        break;
      case 'wave':
      case 'acenar':
      case 'chamar':
        headBob = Math.sin(t * 3.5 + ph) * 0.12 * m;
        actionRotY = Math.sin(t * 2.5 + ph) * 0.16 * m;
        armWave = (0.68 + Math.sin(t * 8.5 + ph) * 0.48) * m;
        tailSpeed = 4.2;
        tailAmp = 0.25;
        break;
      case 'walk':
      case 'andar-alegre':
      case 'desfile':
        actionHop = Math.abs(Math.sin(t * 8 + ph)) * 0.18 * m;
        actionRotY = Math.sin(t * 4 + ph) * 0.16 * m;
        actionTiltZ = Math.sin(t * 8 + ph) * 0.06 * m;
        tailSpeed = 5;
        tailAmp = 0.24;
        break;
      case 'correr-curto':
        actionHop = Math.abs(Math.sin(t * 12 + ph)) * 0.26 * m;
        actionTiltX = 0.16 * m;
        tailSpeed = 9;
        tailAmp = 0.28;
        break;
      case 'andar-devagarinho':
      case 'andar-na-ponta':
        actionHop = Math.abs(Math.sin(t * 4.2 + ph)) * 0.11 * m;
        actionTiltX = 0.09 * m;
        tailSpeed = 2.0;
        tailAmp = 0.14;
        break;
      case 'olhar-surpreso':
        headBob = -0.22 * m;
        actionTiltX = -0.1 * m;
        eyeScaleBoost = 1.42;
        actionHop = at < 0.45 ? Math.sin((at / 0.45) * Math.PI) * 0.2 * m : 0;
        break;
      case 'espanto':
        actionHop = at < 0.5 ? Math.sin((at / 0.5) * Math.PI) * 0.36 * m : 0;
        actionTiltX = -0.18 * m;
        armWave = 0.88 * m;
        eyeScaleBoost = 1.5;
        tailSpeed = 6.5;
        break;
      case 'apontar':
        armWave = 0.92 * m;
        actionTiltX = 0.08 * m;
        headBob = -0.06 * m;
        tailSpeed = 3.2;
        break;
      case 'inclinar-cabeca':
        headRoll = 0.34 * m;
        headYawBias = Math.sin(t * 1.2 + ph) * 0.08 * m;
        break;
      case 'escutar':
        headRoll = -0.32 * m;
        actionTiltZ = -0.08 * m;
        actionTiltX = 0.1 * m;
        tailSpeed = 1.2;
        break;
      case 'procurar':
        headYawBias = Math.sin(t * 2.6 + ph) * 0.62 * m;
        actionRotY = Math.sin(t * 1.3 + ph) * 0.3 * m;
        break;
      case 'farejar':
        headBob = 0.14 + Math.sin(t * 7.5 + ph) * 0.12 * m;
        actionTiltX = 0.18 * m;
        break;
      case 'pensar':
        headBob = -0.18 * m;
        headRoll = 0.22 * m;
        actionRotY = Math.sin(t * 1.1 + ph) * 0.14 * m;
        armWave = 0.38 * m;
        break;
      case 'rir':
        actionHop = Math.abs(Math.sin(t * 9.5 + ph)) * 0.14 * m;
        headBob = Math.sin(t * 11 + ph) * 0.18 * m;
        actionTiltZ = Math.sin(t * 6.5 + ph) * 0.09 * m;
        tailSpeed = 10;
        tailAmp = 0.34;
        break;
      case 'orgulho':
        actionTiltX = -0.12 * m;
        headBob = -0.16 * m;
        scaleYOffset = 0.04;
        tailSpeed = 3.8;
        break;
      case 'vergonha-fofa':
        headBob = 0.26 * m;
        actionRotY = Math.sin(t * 3.6 + ph) * 0.25 * m;
        actionTiltZ = Math.sin(t * 3.6 + ph) * 0.09 * m;
        break;
      case 'cansado':
        headBob = 0.22 * m;
        actionTiltX = 0.16 * m;
        tailSpeed = 0.9;
        tailAmp = 0.08;
        scaleYOffset = -0.05;
        break;
      case 'medo-de-mentira':
        actionTiltX = -0.14 * m;
        headYawBias = Math.sin(t * 9) * 0.12 * m;
        actionTiltZ = Math.sin(t * 12) * 0.045 * m;
        eyeScaleBoost = 1.35;
        break;
      case 'apaixonado-pelo-objeto':
        actionTiltZ = Math.sin(t * 3.2 + ph) * 0.11 * m;
        armWave = 0.52 * m;
        eyeScaleBoost = 1.25;
        tailSpeed = 7;
        tailAmp = 0.32;
        break;
      case 'cumprimentar':
      case 'reverencia':
        actionTiltX = Math.max(0, Math.sin(at * 2.2)) * 0.36 * m;
        headBob = Math.max(0, Math.sin(at * 2.2)) * 0.24 * m;
        break;
      case 'abracar-amigo':
        actionTiltX = 0.14 * m;
        armWave = 0.72 * m;
        actionTiltZ = Math.sin(t * 3.4 + ph) * 0.08 * m;
        break;
      case 'esperar-ansioso':
        actionHop = Math.abs(Math.sin(t * 5.8 + ph)) * 0.22 * m;
        tailSpeed = 7;
        tailAmp = 0.28;
        break;
      case 'empurrar':
      case 'puxar':
        actionTiltX = (effAction === 'empurrar' ? 0.24 : -0.2) * m;
        actionHop = Math.abs(Math.sin(t * 5 + ph)) * 0.08 * m;
        armWave = 0.6 * m;
        break;
      case 'abrir-tampa':
      case 'desamarrar-laco':
      case 'bater-de-leve':
        armWave = (0.45 + Math.sin(t * 9 + ph) * 0.38) * m;
        actionTiltX = 0.14 * m;
        headBob = Math.sin(t * 6 + ph) * 0.1 * m;
        break;
      case 'tocar-com-focinho':
        actionTiltX = 0.22 * m;
        headBob = Math.sin(t * 4.8 + ph) * 0.14 * m;
        break;
      case 'soprar':
        actionTiltX = 0.22 * m;
        headBob = Math.sin(at * 3.5) * 0.14 * m;
        scaleYOffset = Math.sin(at * 3.5) * 0.03;
        break;
      case 'chutar-bola':
      case 'cabecear-bola':
        actionHop = Math.abs(Math.sin(t * 6.2 + ph)) * 0.28 * m;
        actionTiltX = Math.sin(t * 6.2 + ph) * 0.2 * m;
        break;
      case 'tropecar-fofo': {
        const cyc = at % 2.5;
        if (cyc < 0.7) {
          actionTiltZ = Math.sin((cyc / 0.7) * Math.PI) * 0.35 * m;
          actionTiltX = Math.sin((cyc / 0.7) * Math.PI) * 0.28 * m;
        } else {
          // Recovers laughing!
          actionHop = Math.abs(Math.sin(t * 8 + ph)) * 0.14 * m;
          tailSpeed = 8;
        }
        break;
      }
      case 'girar':
      case 'girar-em-volta':
        actionRotY = t * 4.2 * m;
        break;
      case 'sentar':
        scaleYOffset = -0.14;
        break;
      default:
        break;
    }

    // Emotion tint boosts readability
    if (d.emotion === 'espanto') eyeScaleBoost = Math.max(eyeScaleBoost, 1.38);
    if (d.emotion === 'alegria' || d.emotion === 'festa') tailSpeed = Math.max(tailSpeed, 6.2);

    const exciteHop = Math.abs(Math.sin(t * 10 + ph)) * 0.42 * k;
    const scaleMult = ridingCart ? 0.72 : 1.0;
    d.group.position.set(
      d.currentX,
      d.currentY + (ridingCart ? 0.03 : movingHop + actionHop) + exciteHop,
      d.currentZ
    );
    d.group.rotation.y =
      d.currentRotY + (ridingCart ? 0 : actionRotY) + Math.sin(t * 13) * 0.14 * k;
    d.group.rotation.z = ridingCart ? 0 : actionTiltZ;
    d.group.rotation.x = ridingCart ? 0 : actionTiltX;

    // Visible breathing cycle
    const breathe = 1 + Math.sin(t * 2.2 + ph) * 0.03 * m + scaleYOffset;
    const finalScale = d.baseScale * scaleMult;
    d.group.scale.set(finalScale, finalScale * breathe, finalScale);

    // Directed gaze (head tracks world position of lookTarget!)
    let targetHeadYaw = headYawBias;
    let targetHeadPitch = headBob;
    if (d.lookTarget && lookContext) {
      if (d.lookTarget === 'cima') {
        targetHeadPitch = -0.45;
      } else if (d.lookTarget === 'baixo') {
        targetHeadPitch = 0.36;
      } else {
        const worldPos =
          (lookContext.getAnchorPos && lookContext.getAnchorPos(d.lookTarget)) ||
          (d.lookTarget === 'camera'
            ? lookContext.cameraPos
            : d.lookTarget === 'amigo'
            ? lookContext.friendPos
            : d.lookTarget === 'objeto'
            ? lookContext.objectPos
            : d.lookTarget === 'porta'
            ? lookContext.doorPos
            : null);

        if (worldPos) {
          const dx = worldPos.x - d.currentX;
          const dz = worldPos.z - d.currentZ;
          const dy = worldPos.y - (d.currentY + 1.15);
          const worldYaw = Math.atan2(dx, dz);
          let relYaw = ((worldYaw - d.currentRotY + Math.PI) % (Math.PI * 2)) - Math.PI;
          if (relYaw < -Math.PI) relYaw += Math.PI * 2;
          targetHeadYaw = THREE.MathUtils.clamp(relYaw, -0.85, 0.85);
          const horiz = Math.max(0.5, Math.hypot(dx, dz));
          targetHeadPitch = THREE.MathUtils.clamp(-Math.atan2(dy, horiz) * 0.65, -0.42, 0.35) + headBob * 0.5;
        }
      }
    }

    if (d.head) {
      const hAlpha = 1 - Math.exp(-7 * dt);
      d.head.rotation.x = THREE.MathUtils.lerp(
        d.head.rotation.x,
        targetHeadPitch + Math.sin(t * 14) * 0.18 * k,
        hAlpha
      );
      d.head.rotation.y = THREE.MathUtils.lerp(d.head.rotation.y, targetHeadYaw, hAlpha);
      d.head.rotation.z = THREE.MathUtils.lerp(d.head.rotation.z, headRoll, hAlpha);
    }

    // Staggered natural blinking on tagged thread eyes
    d.blinkTimer -= dt;
    let blinkFactor = 1.0;
    if (d.blinkTimer <= 0) {
      d.blinkTimer = 2.4 + ((d.index * 1.37 + Math.sin(t + ph)) % 2.1);
    } else if (d.blinkTimer < 0.14) {
      blinkFactor = 0.15;
    }
    for (const eye of d.eyes) {
      eye.mesh.scale.y = eye.baseY * blinkFactor * eyeScaleBoost;
    }

    for (const tp of d.tails) {
      tp.rotation.y = Math.sin(t * tailSpeed + ph) * tailAmp * m + Math.sin(t * 16) * 0.35 * k;
    }
    for (const n of d.necks) {
      n.rotation.y = Math.sin(t * 0.9 + ph) * 0.06 * m + Math.sin(t * 9) * 0.08 * k;
      n.rotation.x =
        effAction === 'dance' || effAction === 'dancinha'
          ? Math.sin(t * 4.5 + ph) * 0.08 * m
          : 0;
    }
    for (const w of d.wings) {
      w.g.rotation.z =
        w.base + w.s * (Math.sin(t * 2.6 + ph) * (0.06 + wingBoost) * m + Math.sin(t * 18) * 0.5 * k);
    }
    for (const arm of d.arms) {
      arm.g.rotation.z = arm.baseZ + arm.s * armWave;
    }
  }
}
