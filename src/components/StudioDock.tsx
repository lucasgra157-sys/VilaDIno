import { useState } from 'react';
import {
  Boxes,
  Camera,
  ChevronDown,
  ChevronUp,
  Clapperboard,
  Film,
  Music,
  Pause,
  Play,
  Plus,
  Sparkles,
  Square,
  Sun,
  Trash2,
  Users,
  Video,
  Volume2,
} from 'lucide-react';
import { DirectorPanel } from './DirectorPanel';
import {
  CAMERA_MOTIONS,
  CAMERA_SHOTS,
  CAMERA_TARGETS,
  DINOSAURS,
  DINO_MAP,
  PROP_CATALOG,
  PropGroupLabel,
} from '../data/dinosaurs';
import {
  CameraMotionId,
  CameraPresetId,
  CameraTargetId,
  CartConfig,
  CartMode,
  DinoAction,
  DinoId,
  DinoLocation,
  DinoRuntimeCommand,
  DirectorEpisode,
  LightingMood,
  PropKey,
  PropVisibilityMap,
  StoryScene,
} from '../types/studio';

type DockTab = 'director' | 'story' | 'dinos' | 'cameras' | 'acervo' | 'props';

interface StudioDockProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  selectedDinoId: DinoId;
  onSelectDino: (id: DinoId) => void;
  dinoStates: Record<DinoId, DinoRuntimeCommand>;
  onUpdateDinoCommand: (id: DinoId, patch: Partial<DinoRuntimeCommand>) => void;
  onApplyAllDinos: (action: DinoAction, location: DinoLocation) => void;
  activeCamera: CameraPresetId;
  activeTarget: CameraTargetId;
  activeMotion: CameraMotionId;
  onApplyCameraPreset: (preset: CameraPresetId, motion?: CameraMotionId, hardCut?: boolean) => void;
  onChangeCameraTarget: (target: CameraTargetId) => void;
  onChangeCameraMotion: (motion: CameraMotionId) => void;
  mood: LightingMood;
  onChangeMood: (mood: LightingMood) => void;
  partyLights: boolean;
  onTogglePartyLights: () => void;
  cartConfig: CartConfig;
  onUpdateCartConfig: (patch: Partial<CartConfig>) => void;
  onHonkCart: () => void;
  trainRunning: boolean;
  onToggleTrain: () => void;
  onTootTrain: () => void;
  musicEnabled: boolean;
  onToggleMusic: () => void;
  showSubtitles: boolean;
  onToggleSubtitles: () => void;
  scenes: StoryScene[];
  activeSceneId: string;
  isPlayingStory: boolean;
  isRecording: boolean;
  onSelectScene: (sceneId: string) => void;
  onTogglePlayStory: () => void;
  onAddScene: () => void;
  onUpdateScene: (sceneId: string, patch: Partial<StoryScene>) => void;
  onSaveCurrentToScene: (sceneId: string) => void;
  onDeleteScene: (sceneId: string) => void;
  onTakeSnapshot: () => void;
  onToggleRecord: () => void;
  visibleProps: PropVisibilityMap;
  onToggleProp: (key: PropKey) => void;
  onApplyPropPreset: (preset: 'clean' | 'park' | 'party' | 'all') => void;
  episode: DirectorEpisode;
  activeMicroIdx: number;
  isPlayingDirector: boolean;
  onSelectMicroScene: (index: number) => void;
  onTogglePlayDirector: () => void;
  onImportEpisode: (episode: DirectorEpisode) => void;
}

const ACTIONS: Array<{ id: DinoAction; label: string }> = [
  { id: 'idle', label: 'Parado' },
  { id: 'wave', label: 'Acenando' },
  { id: 'jump', label: 'Pulando' },
  { id: 'dance', label: 'Dançando' },
  { id: 'walk', label: 'Passeando' },
];

const LOCATIONS: Array<{ id: DinoLocation; label: string }> = [
  { id: 'home', label: 'Casa' },
  { id: 'park', label: 'Parque' },
  { id: 'pond', label: 'Lago' },
  { id: 'brinquedos', label: 'Brinquedos' },
  { id: 'sorvete', label: 'Sorvetes' },
  { id: 'stage', label: 'Palco' },
];

const CART_MODES: Array<{ id: CartMode; label: string }> = [
  { id: 'off', label: 'Livre' },
  { id: 'push', label: 'Empurrar' },
  { id: 'ride', label: 'Andar nele' },
];

export function StudioDock({
  collapsed,
  onToggleCollapse,
  selectedDinoId,
  onSelectDino,
  dinoStates,
  onUpdateDinoCommand,
  onApplyAllDinos,
  activeCamera,
  activeTarget,
  activeMotion,
  onApplyCameraPreset,
  onChangeCameraTarget,
  onChangeCameraMotion,
  mood,
  onChangeMood,
  partyLights,
  onTogglePartyLights,
  cartConfig,
  onUpdateCartConfig,
  onHonkCart,
  trainRunning,
  onToggleTrain,
  onTootTrain,
  musicEnabled,
  onToggleMusic,
  showSubtitles,
  onToggleSubtitles,
  scenes,
  activeSceneId,
  isPlayingStory,
  isRecording,
  onSelectScene,
  onTogglePlayStory,
  onAddScene,
  onUpdateScene,
  onSaveCurrentToScene,
  onDeleteScene,
  onTakeSnapshot,
  onToggleRecord,
  visibleProps,
  onToggleProp,
  onApplyPropPreset,
  episode,
  activeMicroIdx,
  isPlayingDirector,
  onSelectMicroScene,
  onTogglePlayDirector,
  onImportEpisode,
}: StudioDockProps) {
  const [tab, setTab] = useState<DockTab>('director');

  const selectedDino = DINO_MAP[selectedDinoId];
  const selectedState = dinoStates[selectedDinoId];
  const activeScene = scenes.find((s) => s.id === activeSceneId) ?? scenes[0];
  const activePropCount = PROP_CATALOG.filter((p) => visibleProps[p.key]).length;

  return (
    <div
      className={`pointer-events-none fixed inset-x-0 bottom-3 z-20 flex flex-col items-center px-3 transition-transform duration-200 ${
        collapsed ? 'translate-y-[calc(100%-34px)]' : 'translate-y-0'
      }`}
    >
      <button
        type="button"
        onClick={onToggleCollapse}
        className="pointer-events-auto mb-1.5 flex items-center gap-1.5 rounded-t-lg border border-b-0 border-[#d6be96]/40 bg-[#2c1e15]/95 px-3.5 py-1 text-xs font-semibold text-[#f9ebd2] shadow-sm transition-colors hover:bg-[#3a281c] focus-visible:outline-2 focus-visible:outline-[#f2b828]"
        title="Atalho: tecla H"
      >
        {collapsed ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        <span className="whitespace-nowrap">
          {collapsed ? 'Mostrar Estúdio (H)' : 'Modo Cinema (H)'}
        </span>
      </button>

      <div className="pointer-events-auto w-full max-w-[1040px] rounded-xl border border-[#d6be96]/35 bg-[#291c14]/96 text-[#fbf2e1] shadow-2xl">
        {/* Top Row: Tabs + Playback & Export */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d6be96]/20 px-3 py-2">
          <div className="flex items-center gap-1 overflow-x-auto" role="tablist" aria-label="Controles do estúdio">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'director'}
              onClick={() => setTab('director')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                tab === 'director'
                  ? 'bg-[#e9b644] text-[#291c14]'
                  : 'text-[#e3cfb0] hover:bg-[#3b291d] hover:text-white'
              }`}
            >
              <Clapperboard className="h-3.5 w-3.5" />
              <span>Diretor</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'story'}
              onClick={() => setTab('story')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                tab === 'story'
                  ? 'bg-[#e9b644] text-[#291c14]'
                  : 'text-[#e3cfb0] hover:bg-[#3b291d] hover:text-white'
              }`}
            >
              <Film className="h-3.5 w-3.5" />
              <span>Historinha</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'cameras'}
              onClick={() => setTab('cameras')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                tab === 'cameras'
                  ? 'bg-[#e9b644] text-[#291c14]'
                  : 'text-[#e3cfb0] hover:bg-[#3b291d] hover:text-white'
              }`}
            >
              <Camera className="h-3.5 w-3.5" />
              <span>8 Planos</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'dinos'}
              onClick={() => setTab('dinos')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                tab === 'dinos'
                  ? 'bg-[#e9b644] text-[#291c14]'
                  : 'text-[#e3cfb0] hover:bg-[#3b291d] hover:text-white'
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              <span>12 Dinos</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'acervo'}
              onClick={() => setTab('acervo')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                tab === 'acervo'
                  ? 'bg-[#e9b644] text-[#291c14]'
                  : 'text-[#e3cfb0] hover:bg-[#3b291d] hover:text-white'
              }`}
            >
              <Boxes className="h-3.5 w-3.5" />
              <span>Objetos ({activePropCount}/{PROP_CATALOG.length})</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'props'}
              onClick={() => setTab('props')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                tab === 'props'
                  ? 'bg-[#e9b644] text-[#291c14]'
                  : 'text-[#e3cfb0] hover:bg-[#3b291d] hover:text-white'
              }`}
            >
              <Sun className="h-3.5 w-3.5" />
              <span>Veículos & Luz</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={tab === 'director' ? onTogglePlayDirector : onTogglePlayStory}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                (tab === 'director' ? isPlayingDirector : isPlayingStory)
                  ? 'bg-[#d65b4a] text-white hover:bg-[#c24d3d]'
                  : 'bg-[#4ea34b] text-white hover:bg-[#439140]'
              }`}
            >
              {(tab === 'director' ? isPlayingDirector : isPlayingStory) ? (
                <Pause className="h-3.5 w-3.5" />
              ) : (
                <Play className="h-3.5 w-3.5" />
              )}
              <span>
                {tab === 'director'
                  ? isPlayingDirector
                    ? 'Pausar Episódio'
                    : 'Tocar Episódio'
                  : isPlayingStory
                    ? 'Pausar História'
                    : 'Tocar História'}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleRecord}
              className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                isRecording
                  ? 'border-[#e05244] bg-[#c93b2e] text-white'
                  : 'border-[#d6be96]/30 bg-[#3a281c] text-[#f9ebd2] hover:bg-[#493324]'
              }`}
            >
              {isRecording ? <Square className="h-3.5 w-3.5" /> : <Video className="h-3.5 w-3.5" />}
              <span>{isRecording ? 'Parar Vídeo' : 'Gravar Vídeo'}</span>
            </button>

            <button
              type="button"
              onClick={onTakeSnapshot}
              className="flex items-center gap-1.5 rounded-lg border border-[#d6be96]/30 bg-[#3a281c] px-3 py-1.5 text-xs font-semibold text-[#f9ebd2] whitespace-nowrap transition-colors hover:bg-[#493324]"
            >
              <Camera className="h-3.5 w-3.5" />
              <span>Foto PNG</span>
            </button>
          </div>
        </div>

        {/* Tab Body */}
        <div className="px-3.5 py-2.5">
          {tab === 'director' && (
            <DirectorPanel
              episode={episode}
              activeIndex={activeMicroIdx}
              isPlayingDirector={isPlayingDirector}
              onSelectMicroScene={onSelectMicroScene}
              onTogglePlayDirector={onTogglePlayDirector}
              onImportEpisode={onImportEpisode}
            />
          )}

          {tab === 'story' && activeScene && (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                {scenes.map((sc, idx) => {
                  const isCurrent = sc.id === activeSceneId;
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => onSelectScene(sc.id)}
                      className={`flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold whitespace-nowrap transition-colors ${
                        isCurrent
                          ? 'border-[#e9b644] bg-[#4b3525] text-white'
                          : 'border-[#d6be96]/20 bg-[#36251a] text-[#dcc7a8] hover:bg-[#442f21]'
                      }`}
                    >
                      <span className="tabular-nums text-[#e9b644]">{idx + 1}.</span>
                      <span className="max-w-[140px] truncate">{sc.title}</span>
                      <span className="tabular-nums text-[11px] text-[#b89f7d]">{sc.durationSec}s</span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={onAddScene}
                  className="flex shrink-0 items-center gap-1 rounded-lg border border-dashed border-[#d6be96]/40 px-2.5 py-1 text-xs font-semibold text-[#f2d08a] whitespace-nowrap hover:bg-[#3a281c]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Nova Cena</span>
                </button>
              </div>

              {/* Declarative Camera Row per Scene */}
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <select
                  aria-label="Plano de câmera da cena"
                  value={activeScene.cameraPreset}
                  onChange={(e) => {
                    const p = e.target.value as CameraPresetId;
                    onUpdateScene(activeScene.id, { cameraPreset: p });
                    onApplyCameraPreset(p, activeScene.cameraMotion, activeScene.hardCut);
                  }}
                  className="rounded-lg border border-[#d6be96]/25 bg-[#1e140e] px-2 py-1 text-xs text-[#fbf2e1] focus:border-[#e9b644] focus:outline-none"
                >
                  {CAMERA_SHOTS.map((s) => (
                    <option key={s.id} value={s.id}>
                      Plano: {s.label}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Alvo da câmera da cena"
                  value={activeScene.cameraTarget}
                  onChange={(e) => {
                    const tg = e.target.value as CameraTargetId;
                    onUpdateScene(activeScene.id, { cameraTarget: tg });
                    onChangeCameraTarget(tg);
                  }}
                  className="rounded-lg border border-[#d6be96]/25 bg-[#1e140e] px-2 py-1 text-xs text-[#fbf2e1] focus:border-[#e9b644] focus:outline-none"
                >
                  {CAMERA_TARGETS.map((t) => (
                    <option key={t.id} value={t.id}>
                      Alvo: {t.label}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Movimento da câmera da cena"
                  value={activeScene.cameraMotion}
                  onChange={(e) => {
                    const m = e.target.value as CameraMotionId;
                    onUpdateScene(activeScene.id, { cameraMotion: m });
                    onChangeCameraMotion(m);
                  }}
                  className="rounded-lg border border-[#d6be96]/25 bg-[#1e140e] px-2 py-1 text-xs text-[#fbf2e1] focus:border-[#e9b644] focus:outline-none"
                >
                  {CAMERA_MOTIONS.map((m) => (
                    <option key={m.id} value={m.id}>
                      Mov: {m.label}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => onUpdateScene(activeScene.id, { hardCut: !activeScene.hardCut })}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-semibold whitespace-nowrap transition-colors ${
                    activeScene.hardCut
                      ? 'border-[#e9b644] bg-[#5c4020] text-[#fff2cc]'
                      : 'border-[#d6be96]/20 bg-[#36251a] text-[#d6be96]'
                  }`}
                >
                  {activeScene.hardCut ? 'Corte seco: Sim' : 'Corte seco: Não'}
                </button>

                <label className="flex items-center gap-1 text-[#cbb593]">
                  <span>Dur.</span>
                  <input
                    type="number"
                    min={2}
                    max={30}
                    value={activeScene.durationSec}
                    onChange={(e) =>
                      onUpdateScene(activeScene.id, {
                        durationSec: Math.max(2, Math.min(30, Number(e.target.value) || 6)),
                      })
                    }
                    className="w-11 rounded-lg border border-[#d6be96]/25 bg-[#1e140e] px-1.5 py-1 text-center tabular-nums text-[#fbf2e1]"
                  />
                  <span>s</span>
                </label>

                <button
                  type="button"
                  onClick={() => onSaveCurrentToScene(activeScene.id)}
                  className="rounded-lg bg-[#3c8fd0] px-2.5 py-1 text-xs font-semibold text-white whitespace-nowrap hover:bg-[#327db8]"
                >
                  Salvar Cena
                </button>
                {scenes.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onDeleteScene(activeScene.id)}
                    aria-label="Excluir cena"
                    className="rounded-lg border border-[#d6be96]/20 bg-[#3a281c] p-1 text-[#e59d93] hover:bg-[#522923]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={activeScene.title}
                  onChange={(e) => onUpdateScene(activeScene.id, { title: e.target.value })}
                  aria-label="Título da cena"
                  className="w-44 rounded-lg border border-[#d6be96]/25 bg-[#1e140e] px-2.5 py-1 text-xs font-medium text-[#fbf2e1] focus:border-[#e9b644] focus:outline-none"
                />
                <input
                  type="text"
                  value={activeScene.subtitle}
                  onChange={(e) => onUpdateScene(activeScene.id, { subtitle: e.target.value })}
                  aria-label="Legenda da cena"
                  className="min-w-[200px] flex-1 rounded-lg border border-[#d6be96]/25 bg-[#1e140e] px-2.5 py-1 text-xs text-[#fbf2e1] focus:border-[#e9b644] focus:outline-none"
                />
              </div>
            </div>
          )}

          {tab === 'cameras' && (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {CAMERA_SHOTS.map((shot) => (
                  <button
                    key={shot.id}
                    type="button"
                    onClick={() => onApplyCameraPreset(shot.id, activeMotion, false)}
                    title={shot.description}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                      activeCamera === shot.id
                        ? 'bg-[#f4dfb6] text-[#291c14]'
                        : 'bg-[#3b291d] text-[#ead7ba] hover:bg-[#4b3526]'
                    }`}
                  >
                    {shot.label}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[#cbb593]">Movimento:</span>
                  {CAMERA_MOTIONS.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onChangeCameraMotion(m.id)}
                      className={`rounded-md px-2 py-1 text-xs font-medium whitespace-nowrap ${
                        activeMotion === m.id
                          ? 'bg-[#e9b644] text-[#291c14]'
                          : 'bg-[#1f150f] text-[#dcc7a8] hover:text-white'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[#cbb593]">Alvo:</span>
                  <select
                    aria-label="Alvo da câmera"
                    value={activeTarget}
                    onChange={(e) => onChangeCameraTarget(e.target.value as CameraTargetId)}
                    className="rounded-md border border-[#d6be96]/25 bg-[#1e140e] px-2 py-1 text-xs text-[#fbf2e1]"
                  >
                    {CAMERA_TARGETS.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          {tab === 'dinos' && (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {DINOSAURS.map((d) => {
                  const active = d.id === selectedDinoId;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => onSelectDino(d.id)}
                      className={`flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold whitespace-nowrap transition-colors ${
                        active
                          ? 'border-[#f2b828] bg-[#4a3425] text-white'
                          : 'border-[#d6be96]/15 bg-[#36251a] text-[#dfcbb0] hover:bg-[#432e20]'
                      }`}
                    >
                      <span
                        className="inline-block h-2.5 w-2.5 shrink-0 rounded-sm"
                        style={{ backgroundColor: d.primary }}
                      />
                      <span>{d.name}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-[#f2d08a]">{selectedDino.name}:</span>
                  <div className="flex items-center gap-0.5 rounded-lg bg-[#1f150f] p-0.5">
                    {ACTIONS.map((act) => (
                      <button
                        key={act.id}
                        type="button"
                        onClick={() => onUpdateDinoCommand(selectedDinoId, { action: act.id })}
                        className={`rounded-md px-2 py-1 text-xs font-medium whitespace-nowrap ${
                          selectedState.action === act.id
                            ? 'bg-[#e9b644] text-[#291c14]'
                            : 'text-[#d9c3a2] hover:text-white'
                        }`}
                      >
                        {act.label}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-0.5 rounded-lg bg-[#1f150f] p-0.5">
                    {LOCATIONS.map((loc) => (
                      <button
                        key={loc.id}
                        type="button"
                        onClick={() => onUpdateDinoCommand(selectedDinoId, { location: loc.id })}
                        className={`rounded-md px-2 py-1 text-xs font-medium whitespace-nowrap ${
                          selectedState.location === loc.id
                            ? 'bg-[#5aa83a] text-white'
                            : 'text-[#d9c3a2] hover:text-white'
                        }`}
                      >
                        {loc.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onApplyAllDinos('wave', 'home')}
                    className="rounded-lg border border-[#d6be96]/25 bg-[#3a281c] px-2.5 py-1 text-xs font-semibold text-[#f3e1c2] whitespace-nowrap hover:bg-[#493324]"
                  >
                    Casas
                  </button>
                  <button
                    type="button"
                    onClick={() => onApplyAllDinos('walk', 'park')}
                    className="rounded-lg border border-[#d6be96]/25 bg-[#3a281c] px-2.5 py-1 text-xs font-semibold text-[#f3e1c2] whitespace-nowrap hover:bg-[#493324]"
                  >
                    Parque
                  </button>
                  <button
                    type="button"
                    onClick={() => onApplyAllDinos('dance', 'stage')}
                    className="rounded-lg border border-[#e56a9c]/50 bg-[#5c2b43] px-2.5 py-1 text-xs font-semibold text-[#ffe6f1] whitespace-nowrap hover:bg-[#6e3551]"
                  >
                    Festa no Palco
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === 'acervo' && (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-[#cbb593]">
                  Árvore e lago de patinhos ficam sempre visíveis. Mostre ou guarde os demais quando precisar:
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onApplyPropPreset('clean')}
                    className="rounded-lg border border-[#d6be96]/30 bg-[#3a281c] px-2.5 py-1 text-xs font-semibold text-[#f9ebd2] whitespace-nowrap hover:bg-[#493324]"
                  >
                    Só Árvore e Lago
                  </button>
                  <button
                    type="button"
                    onClick={() => onApplyPropPreset('park')}
                    className="rounded-lg border border-[#5aa83a]/50 bg-[#274624] px-2.5 py-1 text-xs font-semibold text-[#e6f7df] whitespace-nowrap hover:bg-[#32592e]"
                  >
                    Mostrar Parque
                  </button>
                  <button
                    type="button"
                    onClick={() => onApplyPropPreset('party')}
                    className="rounded-lg border border-[#e56a9c]/50 bg-[#52243b] px-2.5 py-1 text-xs font-semibold text-[#ffe6f1] whitespace-nowrap hover:bg-[#662f4a]"
                  >
                    Mostrar Festa
                  </button>
                  <button
                    type="button"
                    onClick={() => onApplyPropPreset('all')}
                    className="rounded-lg border border-[#e9b644]/50 bg-[#5a421b] px-2.5 py-1 text-xs font-semibold text-[#fff3cf] whitespace-nowrap hover:bg-[#705323]"
                  >
                    Mostrar Tudo
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-4">
                {(['Parque', 'Transporte', 'Festa', 'Rua'] as PropGroupLabel[]).map((group) => {
                  const items = PROP_CATALOG.filter((item) => item.group === group);
                  return (
                    <div
                      key={group}
                      className="rounded-lg border border-[#d6be96]/15 bg-[#1e140e]/85 p-1.5"
                    >
                      <div className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-[#c8b08a]">
                        {group}
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {items.map((item) => {
                          const on = visibleProps[item.key];
                          return (
                            <button
                              key={item.key}
                              type="button"
                              onClick={() => onToggleProp(item.key)}
                              className={`rounded-md px-2 py-0.5 text-[11px] font-medium whitespace-nowrap transition-colors ${
                                on
                                  ? 'bg-[#4ea34b] text-white hover:bg-[#439140]'
                                  : 'bg-[#36251a] text-[#ccb595] hover:bg-[#463022] hover:text-white'
                              }`}
                            >
                              {item.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'props' && (
            <div className="space-y-2">
              {/* Row 1: Carrinho + Trem da contagem */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-semibold text-[#f2d08a]">Carrinho:</span>
                  <div className="flex items-center gap-0.5 rounded-lg bg-[#1f150f] p-0.5">
                    {CART_MODES.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() =>
                          onUpdateCartConfig({ mode: m.id, driverId: selectedDinoId })
                        }
                        className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
                          cartConfig.mode === m.id
                            ? 'bg-[#e9b644] text-[#291c14]'
                            : 'text-[#d9c3a2] hover:text-white'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => onUpdateCartConfig({ moving: !cartConfig.moving })}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${
                      cartConfig.moving
                        ? 'border-[#5aa83a] bg-[#2e5f2c] text-white'
                        : 'border-[#d6be96]/25 bg-[#3a281c] text-[#e8d4b7]'
                    }`}
                  >
                    {cartConfig.moving ? 'Rodando' : 'Parado'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateCartConfig({ headlights: !cartConfig.headlights })}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${
                      cartConfig.headlights
                        ? 'border-[#f2b828] bg-[#664b19] text-[#fff3cf]'
                        : 'border-[#d6be96]/25 bg-[#3a281c] text-[#e8d4b7]'
                    }`}
                  >
                    {cartConfig.headlights ? 'Farol: Ligado' : 'Farol: Desligado'}
                  </button>
                  <button
                    type="button"
                    onClick={onHonkCart}
                    className="flex items-center gap-1 rounded-lg bg-[#e56a9c] px-2.5 py-1 text-xs font-semibold text-white whitespace-nowrap hover:bg-[#cf588a]"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>Buzina</span>
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold text-[#f2d08a]">Trem 1–5:</span>
                  <button
                    type="button"
                    onClick={onToggleTrain}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${
                      trainRunning
                        ? 'border-[#5aa83a] bg-[#2e5f2c] text-white'
                        : 'border-[#d6be96]/25 bg-[#3a281c] text-[#e8d4b7]'
                    }`}
                  >
                    {trainRunning ? 'Andando' : 'Parado'}
                  </button>
                  <button
                    type="button"
                    onClick={onTootTrain}
                    className="rounded-lg bg-[#3c8fd0] px-2.5 py-1 text-xs font-semibold text-white whitespace-nowrap hover:bg-[#327db8]"
                  >
                    Apito Pii-uí
                  </button>
                </div>
              </div>

              {/* Row 2: Luz, Festa, Música, Legendas */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-semibold text-[#cbb593]">Luz:</span>
                  {(
                    [
                      { id: 'morning', label: 'Manhã' },
                      { id: 'golden', label: 'Tarde Dourada' },
                      { id: 'party', label: 'Noite de Festa' },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onChangeMood(m.id)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${
                        mood === m.id
                          ? 'bg-[#e9b644] text-[#291c14]'
                          : 'bg-[#3b291d] text-[#ead7ba] hover:bg-[#4b3526]'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={onTogglePartyLights}
                    className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${
                      partyLights
                        ? 'border-[#e56a9c] bg-[#6b2e4c] text-white'
                        : 'border-[#d6be96]/25 bg-[#3a281c] text-[#e8d4b7]'
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>{partyLights ? 'Festa: Ligada' : 'Festa: Desligada'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onToggleMusic}
                    className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${
                      musicEnabled
                        ? 'border-[#4ea34b] bg-[#2e5f2c] text-white'
                        : 'border-[#d6be96]/25 bg-[#3a281c] text-[#e8d4b7]'
                    }`}
                  >
                    <Music className="h-3.5 w-3.5" />
                    <span>{musicEnabled ? 'Música: On' : 'Música: Off'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onToggleSubtitles}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${
                      showSubtitles
                        ? 'border-[#e9b644] bg-[#4b3525] text-white'
                        : 'border-[#d6be96]/25 bg-[#3a281c] text-[#e8d4b7]'
                    }`}
                  >
                    {showSubtitles ? 'Legendas: On' : 'Legendas: Off'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
