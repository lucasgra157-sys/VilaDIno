export type DinoId =
  | 'tiranossauro'
  | 'braquiossauro'
  | 'triceratops'
  | 'espinossauro'
  | 'pteranodonte'
  | 'estegossauro'
  | 'anquilossauro'
  | 'velociraptor'
  | 'parassaurolofo'
  | 'estiracossauro'
  | 'carnotauro'
  | 'plesiossauro';

export type DinoAction = 'idle' | 'jump' | 'dance' | 'wave' | 'walk';

export type DinoLocation = 'home' | 'park' | 'pond' | 'stage' | 'sorvete' | 'brinquedos';

export type CameraPresetId =
  | 'vila-aberta'
  | 'geral-parque'
  | 'casa-porta'
  | 'lago-ponte'
  | 'brinquedos'
  | 'palco-festa'
  | 'rua-carrinho'
  | 'foco-dino';

export type CameraTargetId =
  | 'auto'
  | 'vila'
  | 'parque'
  | 'dino'
  | 'lago'
  | 'palco'
  | 'carrinho'
  | 'trem'
  | 'fonte'
  | 'sorvete';

export type CameraMotionId =
  | 'estatico'
  | 'subir'
  | 'descer'
  | 'orbitar'
  | 'aproximar'
  | 'afastar';

export type LightingMood = 'morning' | 'golden' | 'party';

export type CartMode = 'off' | 'push' | 'ride';

export interface DinoPalette {
  id: DinoId;
  name: string;
  primary: string;
  secondary: string;
  accent: string;
  wallTint: string;
  houseAngle: number;
  bio: string;
}

export interface DinoRuntimeCommand {
  action: DinoAction;
  location: DinoLocation;
}

export interface CartConfig {
  mode: CartMode;
  driverId: DinoId;
  moving: boolean;
  headlights: boolean;
}

export type PropKey =
  | 'swings'
  | 'slide'
  | 'seesaw'
  | 'fountain'
  | 'benches'
  | 'flowers'
  | 'mushrooms'
  | 'stage'
  | 'cart'
  | 'train'
  | 'boat'
  | 'bridge'
  | 'bike'
  | 'ball'
  | 'ballPit'
  | 'cake'
  | 'gift'
  | 'balloons'
  | 'kite'
  | 'umbrella'
  | 'lanterns'
  | 'iceCream';

export type PropVisibilityMap = Record<PropKey, boolean>;

export interface StoryScene {
  id: string;
  title: string;
  subtitle: string;
  durationSec: number;
  cameraPreset: CameraPresetId;
  cameraTarget: CameraTargetId;
  cameraMotion: CameraMotionId;
  hardCut: boolean;
  focusDinoId?: DinoId;
  mood: LightingMood;
  partyLights: boolean;
  cartMode?: CartMode;
  cartHeadlights?: boolean;
  trainRunning?: boolean;
  visibleProps?: Partial<PropVisibilityMap>;
  dinoStates: Record<DinoId, DinoRuntimeCommand>;
}

export interface StudioController {
  applyCameraSpec: (spec: {
    preset: CameraPresetId;
    target?: CameraTargetId;
    motion?: CameraMotionId;
    hardCut?: boolean;
    durationSec?: number;
    dinoId?: DinoId;
  }) => void;
  triggerBounce: (dinoId: DinoId) => void;
  honkCart: () => void;
  tootTrain: () => void;
  captureScreenshot: () => string | null;
  getCompositeStream: (fps?: number) => MediaStream | null;
}
