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

export type DinoLocation = 'home' | 'park' | 'pond' | 'stage';

export type CameraPresetId =
  | 'overview'
  | 'village'
  | 'park'
  | 'pond'
  | 'playground'
  | 'stage'
  | 'table'
  | 'focus-dino';

export type LightingMood = 'morning' | 'golden' | 'party';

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

export interface StoryScene {
  id: string;
  title: string;
  subtitle: string;
  durationSec: number;
  cameraPreset: CameraPresetId;
  focusDinoId?: DinoId;
  mood: LightingMood;
  partyLights: boolean;
  dinoStates: Record<DinoId, DinoRuntimeCommand>;
}

export interface StudioController {
  focusCamera: (preset: CameraPresetId, dinoId?: DinoId) => void;
  triggerBounce: (dinoId: DinoId) => void;
  captureScreenshot: () => string | null;
  getCanvas: () => HTMLCanvasElement | null;
}
