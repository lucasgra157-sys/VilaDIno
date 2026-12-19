import {
  CameraMotionId,
  CameraPresetId,
  CameraTargetId,
  DinoId,
  DinoLocation,
  DinoPalette,
  DinoRuntimeCommand,
  PropKey,
  PropVisibilityMap,
  StoryScene,
} from '../types/studio';

export type PropGroupLabel = 'Parque' | 'Transporte' | 'Festa' | 'Rua';

export const PROP_CATALOG: Array<{ key: PropKey; label: string; group: PropGroupLabel }> = [
  // Parque (área central além da árvore e do lago)
  { key: 'swings', label: 'Balanço', group: 'Parque' },
  { key: 'slide', label: 'Escorregador', group: 'Parque' },
  { key: 'seesaw', label: 'Gangorra', group: 'Parque' },
  { key: 'fountain', label: 'Fonte', group: 'Parque' },
  { key: 'benches', label: 'Bancos', group: 'Parque' },
  { key: 'flowers', label: 'Flores', group: 'Parque' },
  { key: 'mushrooms', label: 'Cogumelos', group: 'Parque' },
  { key: 'stage', label: 'Palco Festa', group: 'Parque' },
  { key: 'ball', label: 'Bola', group: 'Parque' },
  { key: 'ballPit', label: 'Piscina de Bolinhas', group: 'Parque' },
  { key: 'bridge', label: 'Pontezinha', group: 'Parque' },
  // Transporte
  { key: 'cart', label: 'Carrinho', group: 'Transporte' },
  { key: 'train', label: 'Trem (1–5)', group: 'Transporte' },
  { key: 'boat', label: 'Barco do Lago', group: 'Transporte' },
  { key: 'bike', label: 'Bicicleta', group: 'Transporte' },
  // Festa
  { key: 'cake', label: 'Bolo', group: 'Festa' },
  { key: 'gift', label: 'Presente Gigante', group: 'Festa' },
  { key: 'balloons', label: 'Balões', group: 'Festa' },
  { key: 'kite', label: 'Pipa', group: 'Festa' },
  // Casa & Rua
  { key: 'umbrella', label: 'Guarda-chuva', group: 'Rua' },
  { key: 'lanterns', label: 'Lanternas', group: 'Rua' },
  { key: 'iceCream', label: 'Sorvetes', group: 'Rua' },
];

export const DEFAULT_PROP_VISIBILITY: PropVisibilityMap = {
  swings: false,
  slide: false,
  seesaw: false,
  fountain: false,
  benches: false,
  flowers: false,
  mushrooms: false,
  stage: false,
  cart: false,
  train: false,
  boat: false,
  bridge: false,
  bike: false,
  ball: false,
  ballPit: false,
  cake: false,
  gift: false,
  balloons: false,
  kite: false,
  umbrella: false,
  lanterns: false,
  iceCream: false,
};

export const VILLAGE_RADII = {
  meadow: 19.6,
  houseRing: 15.8,
  road: 11.2,
  roadWidth: 2.0,
  parkOuter: 9.8,
  tableHalfSize: 22.5,
} as const;

export const CAMERA_SHOTS: Array<{ id: CameraPresetId; label: string; description: string }> = [
  { id: 'vila-aberta', label: 'Vila Aberta', description: 'Vila inteira sobre a mesa (Intro / Ending)' },
  { id: 'geral-parque', label: 'Geral Parque', description: 'Parque central e árvore grande' },
  { id: 'casa-porta', label: 'Casa & Porta', description: 'Porta, placa e caixa de correio' },
  { id: 'lago-ponte', label: 'Lago & Ponte', description: 'Patinhos, barquinho e pontezinha' },
  { id: 'brinquedos', label: 'Brinquedos', description: 'Balanço, escorregador, gangorra e bolinhas' },
  { id: 'palco-festa', label: 'Palco Festa', description: 'Palco, bolo, presente e balões' },
  { id: 'rua-carrinho', label: 'Rua & Carrinho', description: 'Plano baixo acompanhando carrinho e trem' },
  { id: 'foco-dino', label: 'Foco Dino', description: 'Close no dinossauro protagonista' },
];

export const CAMERA_TARGETS: Array<{ id: CameraTargetId; label: string }> = [
  { id: 'auto', label: 'Auto do Plano' },
  { id: 'vila', label: 'Centro da Vila' },
  { id: 'parque', label: 'Parque Central' },
  { id: 'dino', label: 'Protagonista' },
  { id: 'lago', label: 'Lago & Ponte' },
  { id: 'palco', label: 'Palco da Festa' },
  { id: 'carrinho', label: 'Carrinho' },
  { id: 'trem', label: 'Trem (1–5)' },
  { id: 'fonte', label: 'Fonte' },
  { id: 'sorvete', label: 'Sorvetes' },
];

export const CAMERA_MOTIONS: Array<{ id: CameraMotionId; label: string }> = [
  { id: 'estatico', label: 'Estático' },
  { id: 'subir', label: 'Subir' },
  { id: 'descer', label: 'Descer' },
  { id: 'orbitar', label: 'Orbitar' },
  { id: 'aproximar', label: 'Aproximar' },
  { id: 'afastar', label: 'Afastar' },
];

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
    const a = (dinoIndex / 12) * Math.PI * 2 + 0.55;
    const r = 2.85;
    const x = pondCenter.x + Math.cos(a) * r;
    const z = pondCenter.z + Math.sin(a) * r;
    return { x, y: 0.04, z, rotY: Math.atan2(pondCenter.x - x, pondCenter.z - z) };
  }
  if (location === 'sorvete') {
    const stand = { x: 8.4, z: 4.8 };
    const spread = (dinoIndex % 6 - 2.5) * 0.72;
    const row = Math.floor(dinoIndex / 6);
    return {
      x: stand.x - 1.3 - row * 0.85,
      y: 0.04,
      z: stand.z + spread * 0.55,
      rotY: Math.PI / 2,
    };
  }
  if (location === 'brinquedos') {
    const spots: Array<[number, number, number]> = [
      [-3.1, -3.5, 0.5],
      [3.1, -3.5, -0.5],
      [0.0, -3.6, 0.0],
      [-5.9, -3.8, 0.7],
      [5.9, -3.8, -0.7],
      [-1.5, -6.9, 0.1],
      [1.5, -6.9, -0.1],
      [-3.0, -6.5, 0.4],
      [3.0, -6.5, -0.4],
      [0.0, -7.2, 0.0],
      [-6.8, -2.0, 0.9],
      [6.8, -2.0, -0.9],
    ];
    const [x, z, rotY] = spots[dinoIndex % spots.length];
    return { x, y: 0.04, z, rotY };
  }
  if (location === 'stage') {
    const stageCenter = { x: 0, z: 5.8 };
    const row = Math.floor(dinoIndex / 6);
    const col = dinoIndex % 6;
    const spreadX = (col - 2.5) * 0.72;
    const spreadZ = row === 0 ? -0.6 : 0.58;
    return {
      x: stageCenter.x + spreadX,
      y: 0.38,
      z: stageCenter.z + spreadZ,
      rotY: 0,
    };
  }
  // 'park' — safe spots outside fountain, tree, pond, and toys
  const parkSpots: Array<[number, number, number]> = [
    [-2.2, -1.3, 0.4],
    [2.1, -1.3, -0.5],
    [-2.1, 0.7, 1.0],
    [2.2, 1.2, -0.8],
    [-6.6, -0.8, 0.8],
    [6.6, -0.8, -0.8],
    [-1.4, -3.1, 0.2],
    [1.4, -3.1, -0.2],
    [-6.4, 4.6, 0.9],
    [6.0, 3.6, -0.9],
    [-2.8, 4.4, 0.3],
    [2.9, 4.4, -0.3],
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
    id: 'scene-intro',
    title: 'Intro · Vila Aberta',
    subtitle: 'Bem-vindos à Vila Crochê! Doze amigos dinossauros moram ao redor da árvore e do lago de patinhos.',
    durationSec: 7,
    cameraPreset: 'vila-aberta',
    cameraTarget: 'dino',
    cameraMotion: 'descer',
    hardCut: false,
    focusDinoId: 'tiranossauro',
    mood: 'morning',
    partyLights: false,
    cartMode: 'off',
    cartHeadlights: false,
    trainRunning: false,
    visibleProps: {},
    dinoStates: createUniformDinoStates('wave', 'home'),
  },
  {
    id: 'scene-casa',
    title: 'Porta do Protagonista',
    subtitle: 'Tiranossauro sai pela portinha da casa dele, confere a caixa de correio e chama todos pela rua de lã!',
    durationSec: 6,
    cameraPreset: 'casa-porta',
    cameraTarget: 'dino',
    cameraMotion: 'aproximar',
    hardCut: true,
    focusDinoId: 'tiranossauro',
    mood: 'morning',
    partyLights: false,
    cartMode: 'push',
    cartHeadlights: true,
    trainRunning: false,
    visibleProps: { cart: true, lanterns: true },
    dinoStates: {
      ...createUniformDinoStates('wave', 'home'),
      tiranossauro: { action: 'jump', location: 'home' },
    },
  },
  {
    id: 'scene-trem',
    title: 'Trem da Contagem 1 a 5',
    subtitle: 'Pii-uí! Vamos contar os vagões do trenzinho colorido que passa pela rua circular de lã: 1, 2, 3, 4 e 5!',
    durationSec: 6,
    cameraPreset: 'rua-carrinho',
    cameraTarget: 'trem',
    cameraMotion: 'orbitar',
    hardCut: false,
    focusDinoId: 'velociraptor',
    mood: 'morning',
    partyLights: false,
    cartMode: 'ride',
    cartHeadlights: false,
    trainRunning: true,
    visibleProps: { train: true, cart: true },
    dinoStates: createUniformDinoStates('walk', 'park'),
  },
  {
    id: 'scene-lago',
    title: 'Lago, Barquinho & Ponte',
    subtitle: 'No parque central, o barquinho navega pertinho dos patinhos e da pontezinha de madeira.',
    durationSec: 6,
    cameraPreset: 'lago-ponte',
    cameraTarget: 'lago',
    cameraMotion: 'orbitar',
    hardCut: false,
    focusDinoId: 'plesiossauro',
    mood: 'golden',
    partyLights: false,
    cartMode: 'off',
    cartHeadlights: false,
    trainRunning: false,
    visibleProps: { boat: true, bridge: true, flowers: true },
    dinoStates: {
      ...createUniformDinoStates('idle', 'park'),
      espinossauro: { action: 'jump', location: 'pond' },
      plesiossauro: { action: 'wave', location: 'pond' },
      triceratops: { action: 'wave', location: 'pond' },
      braquiossauro: { action: 'idle', location: 'pond' },
    },
  },
  {
    id: 'scene-festa',
    title: 'Festa no Palco!',
    subtitle: 'Com bolo de aniversário, presente gigante, balões e pipa, todos dançam juntos no palco!',
    durationSec: 7,
    cameraPreset: 'palco-festa',
    cameraTarget: 'palco',
    cameraMotion: 'aproximar',
    hardCut: true,
    mood: 'party',
    partyLights: true,
    cartMode: 'off',
    cartHeadlights: true,
    trainRunning: false,
    visibleProps: { stage: true, cake: true, gift: true, balloons: true, lanterns: true },
    dinoStates: createUniformDinoStates('dance', 'stage'),
  },
  {
    id: 'scene-ending',
    title: 'Ending · Mente Mirim',
    subtitle: 'Até a próxima aventura na Vila Crochê! Um abraço do Incrível Mente Mirim!',
    durationSec: 8,
    cameraPreset: 'vila-aberta',
    cameraTarget: 'vila',
    cameraMotion: 'subir',
    hardCut: false,
    mood: 'golden',
    partyLights: true,
    cartMode: 'off',
    cartHeadlights: true,
    trainRunning: true,
    visibleProps: { stage: true, cake: true, gift: true, balloons: true, train: true, lanterns: true },
    dinoStates: createUniformDinoStates('dance', 'stage'),
  },
];
