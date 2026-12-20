import { DINOSAURS, getHomeYardPosition, getHousePosition, VILLAGE_RADII } from '../data/dinosaurs';
import { DinoLocation, NamedMarkId, PropKey } from '../types/studio';

export interface ObstacleZone {
  id: string;
  x: number;
  z: number;
  radius: number;
}

export interface Waypoint {
  name: string;
  x: number;
  y: number;
  z: number;
}

/**
 * Explicit exclusion radii so characters never clip through houses, the big tree,
 * the pond, the fountain, playground toys, the ice cream stand, or the stage rim.
 */
export const OBSTACLE_ZONES: ObstacleZone[] = [
  { id: 'arvore-central', x: 0, z: -0.4, radius: 1.55 },
  { id: 'lago', x: -4.4, z: 2.2, radius: 2.45 },
  { id: 'fonte', x: 4.4, z: 2.0, radius: 1.85 },
  { id: 'escorregador', x: -4.4, z: -3.2, radius: 1.45 },
  { id: 'balanco', x: 4.4, z: -3.2, radius: 1.55 },
  { id: 'gangorra', x: 0, z: -5.2, radius: 1.45 },
  { id: 'piscina-bolinhas', x: -7.1, z: -3.8, radius: 1.55 },
  { id: 'barraquinha-sorvete', x: 8.4, z: 4.8, radius: 1.35 },
  { id: 'palco-base', x: 0, z: 5.8, radius: 2.85 },
  ...DINOSAURS.map((_, idx) => {
    const h = getHousePosition(idx);
    return {
      id: `casa-${idx + 1}`,
      x: h.x,
      z: h.z,
      radius: 2.05,
    };
  }),
];

/**
 * Fixed world anchor coordinates for key story props so named marks and gaze targets stay exact.
 */
export const PROP_ANCHORS: Partial<Record<PropKey, { x: number; y: number; z: number }>> = {
  gift: { x: 3.45, y: 0.72, z: 5.95 },
  cake: { x: -3.35, y: 0.9, z: 5.95 },
  ball: { x: -1.9, y: 0.42, z: -2.5 },
  stage: { x: 0, y: 0.38, z: 5.8 },
  fountain: { x: 4.4, y: 0.95, z: 2.0 },
  iceCream: { x: 8.4, y: 1.15, z: 4.8 },
  ballPit: { x: -7.1, y: 0.45, z: -3.8 },
  swings: { x: 4.4, y: 1.0, z: -3.2 },
  slide: { x: -4.4, y: 0.9, z: -3.2 },
  seesaw: { x: 0, y: 0.7, z: -5.2 },
  bridge: { x: -2.6, y: 0.3, z: 2.2 },
  kite: { x: 4.5, y: 6.2, z: -3.5 },
  balloons: { x: 2.65, y: 3.2, z: 4.2 },
};

/**
 * Named landmark positions used for deterministic, zero-clipping storytelling paths.
 */
export const NAMED_MARKS = {
  parkEntryNorth: { name: 'entrada-norte', x: 0, y: 0.04, z: -9.8 },
  parkEntrySouth: { name: 'entrada-sul', x: 0, y: 0.04, z: 9.8 },
  parkEntryEast: { name: 'entrada-leste', x: 9.8, y: 0.04, z: 0 },
  parkEntryWest: { name: 'entrada-oeste', x: -9.8, y: 0.04, z: 0 },
  stageStop: { name: 'parada-borda-palco', x: 0, y: 0.04, z: 9.1 },
  stageStep: { name: 'degrau-palco', x: 0, y: 0.22, z: 8.3 },
  fountainDetourNorth: { name: 'volta-fonte-norte', x: 4.4, y: 0.04, z: -0.2 },
  fountainDetourSouth: { name: 'volta-fonte-sul', x: 4.4, y: 0.04, z: 4.15 },
  pondApproach: { name: 'margem-lago', x: -4.4, y: 0.04, z: 5.1 },
  iceCreamQueue: { name: 'frente-sorvete', x: 6.7, y: 0.04, z: 4.8 },
} as const;

export function getDoorMark(dinoIndex: number): Waypoint {
  const yard = getHomeYardPosition(dinoIndex);
  return {
    name: `porta-${DINOSAURS[dinoIndex].id}`,
    x: yard.x,
    y: 0.04,
    z: yard.z,
  };
}

export function getRoadMarkForAngle(angle: number, label = 'rua-la'): Waypoint {
  const r = VILLAGE_RADII.road;
  return {
    name: label,
    x: Math.sin(angle) * r,
    y: 0.055,
    z: Math.cos(angle) * r,
  };
}

/**
 * Resolves episode-level named marks ("frente-objeto", "ponto-encontro-1", etc.)
 * relative to the active protagonist and episode object. Characters face the object/camera naturally.
 */
export function getEpisodeMarkPose(
  mark: NamedMarkId,
  dinoIndex: number,
  protagonistIndex: number,
  objectKey?: PropKey
): { x: number; y: number; z: number; rotY: number; location: DinoLocation } {
  const obj = (objectKey && PROP_ANCHORS[objectKey]) || PROP_ANCHORS.gift!;
  const faceObj = (x: number, z: number) => Math.atan2(obj.x - x, obj.z - z);

  switch (mark) {
    case 'porta-protagonista': {
      const y = getHomeYardPosition(protagonistIndex);
      return { x: y.x, y: 0.04, z: y.z, rotY: y.rotY, location: 'home' };
    }
    case 'casa-amigo-1':
    case 'casa-amigo-2':
    case 'casa-amigo-3': {
      const y = getHomeYardPosition(dinoIndex);
      return { x: y.x, y: 0.04, z: y.z, rotY: y.rotY, location: 'home' };
    }
    case 'frente-objeto': {
      const x = obj.x;
      const z = obj.z + 1.95;
      return { x, y: 0.04, z, rotY: faceObj(x, z), location: 'park' };
    }
    case 'lado-objeto': {
      const side = dinoIndex % 2 === 0 ? -1.85 : 1.85;
      const x = obj.x + side;
      const z = obj.z + 0.9;
      return { x, y: 0.04, z, rotY: faceObj(x, z), location: 'park' };
    }
    case 'atras-objeto': {
      const x = obj.x;
      const z = obj.z - 1.75;
      return { x, y: 0.04, z, rotY: faceObj(x, z), location: 'park' };
    }
    case 'ponto-encontro-1': {
      const x = obj.x - 1.8;
      const z = obj.z + 1.75;
      return { x, y: 0.04, z, rotY: faceObj(x, z), location: 'park' };
    }
    case 'ponto-encontro-2': {
      const x = obj.x + 1.85;
      const z = obj.z + 1.75;
      return { x, y: 0.04, z, rotY: faceObj(x, z), location: 'park' };
    }
    case 'ponto-encontro-3': {
      const x = obj.x;
      const z = obj.z + 2.95;
      return { x, y: 0.04, z, rotY: faceObj(x, z), location: 'park' };
    }
    case 'volta-fonte': {
      const x = NAMED_MARKS.fountainDetourSouth.x;
      const z = NAMED_MARKS.fountainDetourSouth.z;
      return { x, y: 0.04, z, rotY: Math.atan2(4.4 - x, 2.0 - z), location: 'park' };
    }
    case 'frente-palco': {
      const spread = ((dinoIndex % 5) - 2) * 1.15;
      return { x: spread, y: 0.04, z: 9.05, rotY: Math.PI, location: 'park' };
    }
    case 'centro-palco': {
      const row = Math.floor(dinoIndex / 4);
      const col = dinoIndex % 4;
      const x = (col - 1.5) * 1.05;
      const z = 5.8 + (row === 0 ? -0.45 : 0.72);
      return { x, y: 0.38, z, rotY: 0, location: 'stage' };
    }
  }
}

function normalizeAngleDiff(from: number, to: number): number {
  let diff = ((to - from + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

/**
 * Push a waypoint outside of solid obstacle zones (unless the destination itself is the elevated stage).
 */
export function resolveObstacleClearance(
  x: number,
  z: number,
  allowStage = false,
  padding = 0.22
): { x: number; z: number } {
  let cx = x;
  let cz = z;
  for (let pass = 0; pass < 2; pass++) {
    for (const obs of OBSTACLE_ZONES) {
      if (allowStage && obs.id === 'palco-base') continue;
      const dx = cx - obs.x;
      const dz = cz - obs.z;
      const dist = Math.hypot(dx, dz);
      const minDist = obs.radius + padding;
      if (dist < minDist) {
        const nx = dist > 0.001 ? dx / dist : 0;
        const nz = dist > 0.001 ? dz / dist : 1;
        cx = obs.x + nx * minDist;
        cz = obs.z + nz * minDist;
      }
    }
  }
  return { x: cx, z: cz };
}

/**
 * Segment intersection check against a circle obstacle.
 */
function crossesCircle(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  cx: number,
  cz: number,
  r: number
): boolean {
  const abx = bx - ax;
  const abz = bz - az;
  const lenSq = abx * abx + abz * abz;
  if (lenSq < 0.001) return false;
  const t = Math.max(0, Math.min(1, ((cx - ax) * abx + (cz - az) * abz) / lenSq));
  const px = ax + abx * t;
  const pz = az + abz * t;
  return Math.hypot(px - cx, pz - cz) < r;
}

export function findObstacleCrossing(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  ignoreStage = false
): string | null {
  for (const obs of OBSTACLE_ZONES) {
    if (ignoreStage && obs.id === 'palco-base') continue;
    if (crossesCircle(ax, az, bx, bz, obs.x, obs.z, obs.radius - 0.15)) {
      return obs.id;
    }
  }
  return null;
}

/**
 * Plans a safe path from the dino's current world position to a destination pose:
 * 1) If starting inside a house yard, step out to the door -> circular wool road.
 * 2) Travel around the circular wool road via intermediate arc waypoints (never cutting across houses).
 * 3) Exit the road at the spoke closest to the destination (or front stop before the stage edge).
 * 4) Detour around the fountain and central tree if the straight segment would pass through them.
 */
export function buildSafePath(
  dinoIndex: number,
  startX: number,
  startY: number,
  startZ: number,
  targetLocation: DinoLocation,
  finalPose: { x: number; y: number; z: number }
): Waypoint[] {
  const points: Waypoint[] = [];
  const startR = Math.hypot(startX, startZ);
  const startAngle = Math.atan2(startX, startZ);
  const targetR = Math.hypot(finalPose.x, finalPose.z);
  const targetAngle = Math.atan2(finalPose.x, finalPose.z);

  // If currently standing on the elevated stage, step down cleanly to the front edge first
  if (startY > 0.25 && Math.hypot(startX, startZ - 5.8) < 2.9 && targetLocation !== 'stage') {
    points.push({ ...NAMED_MARKS.stageStep });
    points.push({ ...NAMED_MARKS.stageStop });
  }

  // If moving between house yards or between park and a house, always use the circular wool road!
  const needsRoad =
    startR > 8.6 ||
    targetR > 8.6 ||
    targetLocation === 'home' ||
    targetLocation === 'stage' ||
    targetLocation === 'sorvete';

  if (needsRoad) {
    let entryAngle = startAngle;
    if (startR > VILLAGE_RADII.road + 1.2) {
      const door = getDoorMark(dinoIndex);
      if (Math.hypot(startX - door.x, startZ - door.z) > 0.35) {
        points.push(door);
      }
      entryAngle = Math.atan2(door.x, door.z);
    }
    const roadEntry = getRoadMarkForAngle(entryAngle, 'entrada-rua-la');
    points.push(roadEntry);

    let exitAngle = targetAngle;
    if (targetLocation === 'stage') {
      exitAngle = 0;
    } else if (targetLocation === 'sorvete') {
      exitAngle = Math.atan2(NAMED_MARKS.iceCreamQueue.x, NAMED_MARKS.iceCreamQueue.z);
    } else if (targetLocation === 'pond') {
      exitAngle = Math.atan2(NAMED_MARKS.pondApproach.x, NAMED_MARKS.pondApproach.z);
    }

    const diff = normalizeAngleDiff(entryAngle, exitAngle);
    const steps = Math.max(1, Math.ceil(Math.abs(diff) / (Math.PI / 9)));
    for (let i = 1; i <= steps; i++) {
      const a = entryAngle + (diff * i) / steps;
      points.push(getRoadMarkForAngle(a, `rua-la-${i}`));
    }

    if (targetLocation === 'stage') {
      points.push({ ...NAMED_MARKS.stageStop });
      points.push({ ...NAMED_MARKS.stageStep });
    } else if (targetLocation === 'sorvete') {
      points.push({ ...NAMED_MARKS.iceCreamQueue });
    } else if (targetLocation === 'pond') {
      points.push({ ...NAMED_MARKS.pondApproach });
    } else if (targetLocation === 'home') {
      points.push(getDoorMark(dinoIndex));
    }
  } else {
    if (crossesCircle(startX, startZ, finalPose.x, finalPose.z, 4.4, 2.0, 2.05)) {
      points.push(
        startZ < 2.0 ? { ...NAMED_MARKS.fountainDetourNorth } : { ...NAMED_MARKS.fountainDetourSouth }
      );
    }
    if (crossesCircle(startX, startZ, finalPose.x, finalPose.z, 0, -0.4, 1.85)) {
      const sideX = startX >= 0 ? 2.25 : -2.25;
      points.push({ name: 'volta-arvore', x: sideX, y: 0.04, z: -0.4 });
    }
  }

  const safeEnd = resolveObstacleClearance(
    finalPose.x,
    finalPose.z,
    targetLocation === 'stage',
    0.18
  );
  points.push({
    name: `destino-${targetLocation}`,
    x: safeEnd.x,
    y: finalPose.y,
    z: safeEnd.z,
  });

  return points;
}
