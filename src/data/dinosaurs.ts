import { DinoId, DinoLocation, DinoPalette, DinoRuntimeCommand, StoryScene } from '../types/studio';

export const VILLAGE_RADII = {
  meadow: 19.6,
  houseRing: 15.8,
  road: 11.2,
  roadWidth: 2.0,
  parkOuter: 9.8,
  tableHalfSize: 22.5,
} as const;

export const DINOSAURS: DinoPalette[] = [
  {
    id: 'tiranossauro',
    name: 'Tiranossauro',
    primary: '#5aa83a',
    secondary: '#2f7a2e',
    accent: '#efe2c0',
    wallTint: '#d8ecc8',
    houseAngle: (0 * Math.PI * 2) / 12,
    bio: 'Adora dar pulinhos e contar piadas na praça.',
  },
  {
    id: 'braquiossauro',
    name: 'Braquiossauro',
    primary: '#3c8fd0',
    secondary: '#2b5fb0',
    accent: '#f1e6c6',
    wallTint: '#d2e7f7',
    houseAngle: (1 * Math.PI * 2) / 12,
    bio: 'Alcança as folhas mais altas da grande árvore.',
  },
  {
    id: 'triceratops',
    name: 'Triceratops',
    primary: '#7a4ab5',
    secondary: '#e87bb0',
    accent: '#efe4c8',
    wallTint: '#e5d8f5',
    houseAngle: (2 * Math.PI * 2) / 12,
    bio: 'Cuida das flores coloridas ao redor do lago.',
  },
  {
    id: 'espinossauro',
    name: 'Espinossauro',
    primary: '#f08a2a',
    secondary: '#d63c2a',
    accent: '#f3e0b8',
    wallTint: '#fce1c5',
    houseAngle: (3 * Math.PI * 2) / 12,
    bio: 'Gosta de observar os patinhos nadando no lago.',
  },
  {
    id: 'pteranodonte',
    name: 'Pteranodonte',
    primary: '#f2b828',
    secondary: '#d99216',
    accent: '#f6e7b8',
    wallTint: '#fbf0c8',
    houseAngle: (4 * Math.PI * 2) / 12,
    bio: 'Bate as asas para anunciar quando começa a festa.',
  },
  {
    id: 'estegossauro',
    name: 'Estegossauro',
    primary: '#7ab648',
    secondary: '#f28a2a',
    accent: '#f2e6b8',
    wallTint: '#e4f0cf',
    houseAngle: (5 * Math.PI * 2) / 12,
    bio: 'Prefere o balanço e a gangorra do parque central.',
  },
  {
    id: 'anquilossauro',
    name: 'Anquilossauro',
    primary: '#8b5a3a',
    secondary: '#c89a6a',
    accent: '#efdcb4',
    wallTint: '#ebdccb',
    houseAngle: (6 * Math.PI * 2) / 12,
    bio: 'Faz o ritmo da dança batendo o rabinho fofo.',
  },
  {
    id: 'velociraptor',
    name: 'Velociraptor',
    primary: '#2e5fc8',
    secondary: '#1f3f8f',
    accent: '#f1f1ee',
    wallTint: '#d4e1f8',
    houseAngle: (7 * Math.PI * 2) / 12,
    bio: 'Corre pela rua de lã entregando cartas nas caixinhas.',
  },
  {
    id: 'parassaurolofo',
    name: 'Parassaurolofo',
    primary: '#e56a9c',
    secondary: '#c43f7e',
    accent: '#f3e0c8',
    wallTint: '#f9d8e7',
    houseAngle: (8 * Math.PI * 2) / 12,
    bio: 'Canta melodias alegres no palco da vila.',
  },
  {
    id: 'estiracossauro',
    name: 'Estiracossauro',
    primary: '#4a98d2',
    secondary: '#2fb0aa',
    accent: '#f1e6c6',
    wallTint: '#d3ecf4',
    houseAngle: (9 * Math.PI * 2) / 12,
    bio: 'Adora escorregar no escorregador colorido.',
  },
  {
    id: 'carnotauro',
    name: 'Carnotauro',
    primary: '#c03232',
    secondary: '#8e1e1e',
    accent: '#efe0c0',
    wallTint: '#f6d4d4',
    houseAngle: (10 * Math.PI * 2) / 12,
    bio: 'Tem chifrinhos simpáticos e ama dançar em grupo.',
  },
  {
    id: 'plesiossauro',
    name: 'Plesiossauro',
    primary: '#25a99c',
    secondary: '#17756d',
    accent: '#f1e6c8',
    wallTint: '#cfeeea',
    houseAngle: (11 * Math.PI * 2) / 12,
    bio: 'Mergulha perto da fonte e conversa com os patos.',
  },
];

export const DINO_MAP: Record<DinoId, DinoPalette> = Object.fromEntries(
  DINOSAURS.map((d) => [d.id, d])
) as Record<DinoId, DinoPalette>;

export function getHomeYardPosition(index: number): { x: number; z: number; rotY: number } {
  const angle = (index * Math.PI * 2) / 12;
  const yardRadius = VILLAGE_RADII.houseRing - 2.35;
  const x = Math.sin(angle) * yardRadius;
  const z = Math.cos(angle) * yardRadius;
  const rotY = Math.atan2(-x, -z);
  return { x, z, rotY };
}

export function getHousePosition(index: number): { x: number; z: number; rotY: number } {
  const angle = (index * Math.PI * 2) / 12;
  const r = VILLAGE_RADII.houseRing;
  const x = Math.sin(angle) * r;
  const z = Math.cos(angle) * r;
  const rotY = Math.atan2(-x, -z);
  return { x, z, rotY };
}

export function getLocationPose(
  dinoIndex: number,
  location: DinoLocation
): { x: number; y: number; z: number; rotY: number } {
  if (location === 'home') {
    const home = getHomeYardPosition(dinoIndex);
    return { ...home, y: 0.04 };
  }
  if (location === 'pond') {
    const pondCenter = { x: -4.4, z: 2.2 };
    const a = (dinoIndex / 12) * Math.PI * 2 + 0.4;
    const r = 2.65;
    const x = pondCenter.x + Math.cos(a) * r;
    const z = pondCenter.z + Math.sin(a) * r;
    return { x, y: 0.04, z, rotY: Math.atan2(pondCenter.x - x, pondCenter.z - z) };
  }
  if (location === 'stage') {
    const stageCenter = { x: 0, z: 5.8 };
    const row = Math.floor(dinoIndex / 6);
    const col = dinoIndex % 6;
    const spreadX = (col - 2.5) * 0.72;
    const spreadZ = row === 0 ? -0.65 : 0.55;
    return {
      x: stageCenter.x + spreadX,
      y: 0.38,
      z: stageCenter.z + spreadZ,
      rotY: 0,
    };
  }
  // 'park' - spread nicely around the central park pathways and playground
  const parkSpots: Array<[number, number, number]> = [
    [-2.1, -1.3, 0.4],
    [2.0, -1.4, -0.5],
    [-2.3, 0.5, 1.1],
    [2.3, 0.8, -0.9],
    [-5.8, -1.2, 0.8],
    [5.8, -1.3, -0.8],
    [-1.4, -3.5, 0.2],
    [1.4, -3.5, -0.2],
    [-5.6, 4.4, 0.9],
    [5.6, 4.2, -0.9],
    [-2.8, 4.2, 0.3],
    [2.8, 4.2, -0.3],
  ];
  const [x, z, rotY] = parkSpots[dinoIndex % parkSpots.length];
  return { x, y: 0.04, z, rotY };
}

export function createUniformDinoStates(
  action: DinoRuntimeCommand['action'],
  location: DinoLocation
): Record<DinoId, DinoRuntimeCommand> {
  const result = {} as Record<DinoId, DinoRuntimeCommand>;
  for (const d of DINOSAURS) {
    result[d.id] = { action, location };
  }
  return result;
}

export const DEFAULT_STORY_SCENES: StoryScene[] = [
  {
    id: 'scene-1',
    title: 'Bom Dia na Vila Crochê',
    subtitle: 'O sol nasceu sobre a mesa da Vila Crochê e cada dinossauro saiu para dar bom dia na frente da sua casinha!',
    durationSec: 6,
    cameraPreset: 'overview',
    mood: 'morning',
    partyLights: false,
    dinoStates: createUniformDinoStates('wave', 'home'),
  },
  {
    id: 'scene-2',
    title: 'Encontro no Parque Central',
    subtitle: 'Pela rua circular de lã, todos foram brincar perto da grande árvore de crochê, do balanço e do escorregador!',
    durationSec: 6,
    cameraPreset: 'park',
    mood: 'morning',
    partyLights: false,
    dinoStates: createUniformDinoStates('walk', 'park'),
  },
  {
    id: 'scene-3',
    title: 'Patinhos no Lago Azul',
    subtitle: 'Espinossauro, Plesiossauro e os amigos foram visitar os patinhos de crochê e a fonte do parque.',
    durationSec: 6,
    cameraPreset: 'pond',
    mood: 'golden',
    partyLights: false,
    dinoStates: {
      ...createUniformDinoStates('idle', 'park'),
      espinossauro: { action: 'jump', location: 'pond' },
      plesiossauro: { action: 'wave', location: 'pond' },
      triceratops: { action: 'wave', location: 'pond' },
      braquiossauro: { action: 'idle', location: 'pond' },
    },
  },
  {
    id: 'scene-4',
    title: 'Grande Festa no Palco!',
    subtitle: 'As luzinhas da festa acenderam! Todos os 12 dinossauros subiram no palco para a grande dança final!',
    durationSec: 8,
    cameraPreset: 'stage',
    mood: 'party',
    partyLights: true,
    dinoStates: createUniformDinoStates('dance', 'stage'),
  },
];
