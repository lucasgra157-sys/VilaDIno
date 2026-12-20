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

export type LegacyDinoAction = 'idle' | 'jump' | 'dance' | 'wave' | 'walk';

export type DirectorDinoAction =
  // Atenção e descoberta
  | 'olhar-surpreso'
  | 'apontar'
  | 'inclinar-cabeca'
  | 'escutar'
  | 'procurar'
  | 'farejar'
  | 'pensar'
  // Emoção e reação
  | 'alegria-pulinho'
  | 'espanto'
  | 'rir'
  | 'orgulho'
  | 'vergonha-fofa'
  | 'cansado'
  | 'medo-de-mentira'
  | 'apaixonado-pelo-objeto'
  // Interação social
  | 'acenar'
  | 'cumprimentar'
  | 'abracar-amigo'
  | 'chamar'
  | 'esperar-ansioso'
  | 'comemorar-grupo'
  | 'reverencia'
  | 'dancinha'
  // Interação com objeto
  | 'pegar'
  | 'soltar'
  | 'empurrar'
  | 'puxar'
  | 'abrir-tampa'
  | 'desamarrar-laco'
  | 'tocar-com-focinho'
  | 'bater-de-leve'
  | 'soprar'
  | 'chutar-bola'
  | 'cabecear-bola'
  | 'segurar-balao'
  | 'subir-no-objeto'
  | 'descer-do-objeto'
  | 'sentar'
  | 'levantar'
  | 'esconder-atras'
  | 'espiar-de-tras'
  | 'girar-em-volta'
  | 'seguir-objeto-com-olhos'
  // Movimento
  | 'andar-alegre'
  | 'correr-curto'
  | 'andar-devagarinho'
  | 'andar-na-ponta'
  | 'parar-e-olhar'
  | 'virar-para-alvo'
  | 'pular'
  | 'girar'
  | 'escorregar'
  | 'tropecar-fofo'
  | 'desfile';

export type DinoAction = LegacyDinoAction | DirectorDinoAction;

export type DinoEmotion =
  | 'neutro'
  | 'alegria'
  | 'espanto'
  | 'duvida'
  | 'carinho'
  | 'orgulho'
  | 'cansaco'
  | 'timidez'
  | 'festa';

export type LookTargetId =
  | 'objeto'
  | 'amigo'
  | 'camera'
  | 'porta'
  | 'cima'
  | 'baixo'
  | 'caminho'
  | 'presente'
  | 'bolo'
  | 'bola'
  | 'lago'
  | 'palco'
  | 'trem'
  | 'carrinho'
  | 'fonte';

export type NamedMarkId =
  | 'porta-protagonista'
  | 'frente-objeto'
  | 'lado-objeto'
  | 'atras-objeto'
  | 'ponto-encontro-1'
  | 'ponto-encontro-2'
  | 'ponto-encontro-3'
  | 'volta-fonte'
  | 'frente-palco'
  | 'centro-palco'
  | 'casa-amigo-1'
  | 'casa-amigo-2'
  | 'casa-amigo-3';

export type DinoLocation = 'home' | 'park' | 'pond' | 'stage' | 'sorvete' | 'brinquedos';

export type CameraPresetId =
  | 'vila-aberta'
  | 'geral-parque'
  | 'casa-porta'
  | 'lago-ponte'
  | 'brinquedos'
  | 'palco-festa'
  | 'rua-carrinho'
  | 'foco-dino'
  // Fine director shots
  | 'casa-protagonista'
  | 'medio-protagonista'
  | 'close-protagonista'
  | 'close-encontro'
  | 'detalhe-objeto'
  | 'mao-objeto'
  | 'grupo-acao'
  | 'seguindo-personagem'
  | 'seguindo-objeto'
  | 'reacao-grupo'
  | 'detalhe-lugar';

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
  | 'sorvete'
  | 'presente'
  | 'bolo'
  | 'bola'
  | 'baloes'
  | 'pipa';

export type CameraMotionId =
  | 'estatico'
  | 'subir'
  | 'descer'
  | 'orbitar'
  | 'aproximar'
  | 'afastar'
  // Director motion library
  | 'corte'
  | 'acompanhar'
  | 'aproxima'
  | 'afasta'
  | 'pan'
  | 'tilt'
  | 'orbita-curta'
  | 'empurra-rapido'
  | 'parado-vivo';

export type LightingMood = 'morning' | 'golden' | 'party';

export type CartMode = 'off' | 'push' | 'ride';

export type ObjectStateId =
  | 'fechado'
  | 'fechado-balancando'
  | 'abrindo'
  | 'aberto'
  | 'quicando'
  | 'aceso'
  | 'velas-apagadas'
  | 'andando'
  | 'parado';

export type FoleySoundId =
  | 'toc-toc'
  | 'buzina'
  | 'apito'
  | 'quique'
  | 'abrir'
  | 'sopro'
  | 'risadinha'
  | 'pop'
  | 'comemorar';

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
  olharPara?: LookTargetId;
  emocao?: DinoEmotion;
  marca?: NamedMarkId;
  atrasoSeg?: number;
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

export interface MicroSceneCharacter {
  id: DinoId;
  marca?: NamedMarkId;
  location?: DinoLocation;
  acao: DinoAction;
  olharPara?: LookTargetId;
  emocao?: DinoEmotion;
  atrasoSeg?: number;
}

export interface MicroSceneObject {
  id: PropKey;
  estado: ObjectStateId;
  som?: FoleySoundId;
  somEm?: number;
}

export interface MicroSceneSpeech {
  clip: string;
  texto: string;
  entraEm: number;
  palavraGatilho: string;
  alvoVisual: string;
  contagemEsperada?: number;
}

export interface MicroScene {
  id: string;
  ato: number;
  titulo: string;
  duracao: number;
  alvoCamera: string;
  plano: CameraPresetId;
  movimentoCamera: CameraMotionId;
  corteEntrada: 'corte' | 'fade-curto' | 'suave';
  protagonistaId: DinoId;
  amigoId?: DinoId;
  objetoPrincipal?: PropKey;
  mood?: LightingMood;
  partyLights?: boolean;
  personagens: MicroSceneCharacter[];
  objetos: MicroSceneObject[];
  fala?: MicroSceneSpeech;
  recompensa: string;
}

export interface DirectorValidationIssue {
  severity: 'error' | 'warn';
  microSceneId?: string;
  rule: string;
  message: string;
}

export interface DirectorEpisode {
  id: string;
  titulo: string;
  protagonistaId: DinoId;
  objetoEpisodio: PropKey;
  duracaoAlvoSeg: number;
  microcenas: MicroScene[];
}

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

export interface DirectorCameraSpec {
  preset: CameraPresetId;
  target?: CameraTargetId;
  motion?: CameraMotionId;
  hardCut?: boolean;
  durationSec?: number;
  dinoId?: DinoId;
  friendId?: DinoId;
  objectKey?: PropKey;
}

export interface StudioController {
  applyCameraSpec: (spec: DirectorCameraSpec) => void;
  triggerBounce: (dinoId: DinoId) => void;
  playFoley: (sound: FoleySoundId) => void;
  honkCart: () => void;
  tootTrain: () => void;
  captureScreenshot: () => string | null;
  getCompositeStream: (fps?: number) => MediaStream | null;
}
