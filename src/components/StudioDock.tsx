import { useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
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
} from 'lucide-react';
import { DINOSAURS, DINO_MAP } from '../data/dinosaurs';
import {
  CameraPresetId,
  DinoAction,
  DinoId,
  DinoLocation,
  DinoRuntimeCommand,
  LightingMood,
  StoryScene,
} from '../types/studio';

type DockTab = 'cameras' | 'dinos' | 'story' | 'stage';

interface StudioDockProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  selectedDinoId: DinoId;
  onSelectDino: (id: DinoId) => void;
  dinoStates: Record<DinoId, DinoRuntimeCommand>;
  onUpdateDinoCommand: (id: DinoId, patch: Partial<DinoRuntimeCommand>) => void;
  onApplyAllDinos: (action: DinoAction, location: DinoLocation) => void;
  activeCamera: CameraPresetId;
  onSelectCamera: (preset: CameraPresetId) => void;
  mood: LightingMood;
  onChangeMood: (mood: LightingMood) => void;
  partyLights: boolean;
  onTogglePartyLights: () => void;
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
  onUpdateSceneText: (sceneId: string, patch: { title?: string; subtitle?: string; durationSec?: number }) => void;
  onSaveCurrentToScene: (sceneId: string) => void;
  onDeleteScene: (sceneId: string) => void;
  onTakeSnapshot: () => void;
  onToggleRecord: () => void;
}

const CAMERA_PRESETS: Array<{ id: CameraPresetId; label: string }> = [
  { id: 'overview', label: 'Vila Geral' },
  { id: 'table', label: 'Mesa Inteira' },
  { id: 'park', label: 'Parque Central' },
  { id: 'pond', label: 'Lago dos Patos' },
  { id: 'playground', label: 'Brinquedos' },
  { id: 'stage', label: 'Palco da Festa' },
  { id: 'focus-dino', label: 'Focar Dino' },
];

const ACTIONS: Array<{ id: DinoAction; label: string }> = [
  { id: 'idle', label: 'Parado' },
  { id: 'wave', label: 'Acenando' },
  { id: 'jump', label: 'Pulando' },
  { id: 'dance', label: 'Dançando' },
  { id: 'walk', label: 'Passeando' },
];

const LOCATIONS: Array<{ id: DinoLocation; label: string }> = [
  { id: 'home', label: 'Sua Casa' },
  { id: 'park', label: 'Parque' },
  { id: 'pond', label: 'Lago' },
  { id: 'stage', label: 'Palco' },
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
  onSelectCamera,
  mood,
  onChangeMood,
  partyLights,
  onTogglePartyLights,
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
  onUpdateSceneText,
  onSaveCurrentToScene,
  onDeleteScene,
  onTakeSnapshot,
  onToggleRecord,
}: StudioDockProps) {
  const [tab, setTab] = useState<DockTab>('story');

  const selectedDino = DINO_MAP[selectedDinoId];
  const selectedState = dinoStates[selectedDinoId];
  const activeScene = scenes.find((s) => s.id === activeSceneId) ?? scenes[0];

  return (
    <div
      className={`pointer-events-none fixed inset-x-0 bottom-3 z-20 flex flex-col items-center px-3 transition-transform duration-200 ${
        collapsed ? 'translate-y-[calc(100%-34px)]' : 'translate-y-0'
      }`}
    >
      {/* Collapse / Expand Handle */}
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

      {/* Unified Bottom Control Dock */}
      <div className="pointer-events-auto w-full max-w-[960px] rounded-xl border border-[#d6be96]/35 bg-[#291c14]/96 text-[#fbf2e1] shadow-2xl">
        {/* Tab Row + Quick Capture Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d6be96]/20 px-3 py-2">
          <div className="flex items-center gap-1" role="tablist" aria-label="Controles do estúdio">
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
              aria-selected={tab === 'dinos'}
              onClick={() => setTab('dinos')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                tab === 'dinos'
                  ? 'bg-[#e9b644] text-[#291c14]'
                  : 'text-[#e3cfb0] hover:bg-[#3b291d] hover:text-white'
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              <span>12 Dinossauros</span>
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
              <span>Câmeras</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'stage'}
              onClick={() => setTab('stage')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                tab === 'stage'
                  ? 'bg-[#e9b644] text-[#291c14]'
                  : 'text-[#e3cfb0] hover:bg-[#3b291d] hover:text-white'
              }`}
            >
              <Sun className="h-3.5 w-3.5" />
              <span>Luz e Festa</span>
            </button>
          </div>

          {/* Recording & Playback Quick Strip */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onTogglePlayStory}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                isPlayingStory
                  ? 'bg-[#d65b4a] text-white hover:bg-[#c24d3d]'
                  : 'bg-[#4ea34b] text-white hover:bg-[#439140]'
              }`}
            >
              {isPlayingStory ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span>{isPlayingStory ? 'Pausar História' : 'Tocar História'}</span>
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

        {/* Tab Content */}
        <div className="px-3.5 py-2.5">
          {tab === 'cameras' && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {CAMERA_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onSelectCamera(preset.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                      activeCamera === preset.id
                        ? 'bg-[#f4dfb6] text-[#291c14]'
                        : 'bg-[#3b291d] text-[#ead7ba] hover:bg-[#4b3526]'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <p className="text-xs text-[#cbb593]">
                Arraste no 3D para girar · Roda do mouse para aproximar · Clique numa casa ou dinossauro
              </p>
            </div>
          )}

          {tab === 'dinos' && (
            <div className="space-y-2.5">
              {/* 12 Dinosaurs selector */}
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

              {/* Selected Dino Controls + Quick Ensemble */}
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-[#f2d08a]">
                    {selectedDino.name}:
                  </span>
                  <div className="flex items-center gap-1 rounded-lg bg-[#1f150f] p-0.5">
                    {ACTIONS.map((act) => (
                      <button
                        key={act.id}
                        type="button"
                        onClick={() => onUpdateDinoCommand(selectedDinoId, { action: act.id })}
                        className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                          selectedState.action === act.id
                            ? 'bg-[#e9b644] text-[#291c14]'
                            : 'text-[#d9c3a2] hover:text-white'
                        }`}
                      >
                        {act.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1 rounded-lg bg-[#1f150f] p-0.5">
                    {LOCATIONS.map((loc) => (
                      <button
                        key={loc.id}
                        type="button"
                        onClick={() => onUpdateDinoCommand(selectedDinoId, { location: loc.id })}
                        className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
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

                {/* Quick Group Presets */}
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onApplyAllDinos('wave', 'home')}
                    className="rounded-lg border border-[#d6be96]/25 bg-[#3a281c] px-2.5 py-1 text-xs font-semibold text-[#f3e1c2] whitespace-nowrap hover:bg-[#493324]"
                  >
                    Todos nas Casas
                  </button>
                  <button
                    type="button"
                    onClick={() => onApplyAllDinos('walk', 'park')}
                    className="rounded-lg border border-[#d6be96]/25 bg-[#3a281c] px-2.5 py-1 text-xs font-semibold text-[#f3e1c2] whitespace-nowrap hover:bg-[#493324]"
                  >
                    Todos no Parque
                  </button>
                  <button
                    type="button"
                    onClick={() => onApplyAllDinos('dance', 'stage')}
                    className="rounded-lg border border-[#e56a9c]/50 bg-[#5c2b43] px-2.5 py-1 text-xs font-semibold text-[#ffe6f1] whitespace-nowrap hover:bg-[#6e3551]"
                  >
                    Dança Final no Palco
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === 'story' && (
            <div className="space-y-2.5">
              {/* Scene Timeline Strip */}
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

              {/* Active Scene Editor */}
              {activeScene && (
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={activeScene.title}
                    onChange={(e) => onUpdateSceneText(activeScene.id, { title: e.target.value })}
                    aria-label="Título da cena"
                    placeholder="Título da cena"
                    className="w-44 rounded-lg border border-[#d6be96]/25 bg-[#1e140e] px-2.5 py-1.5 text-xs font-medium text-[#fbf2e1] focus:border-[#e9b644] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={activeScene.subtitle}
                    onChange={(e) => onUpdateSceneText(activeScene.id, { subtitle: e.target.value })}
                    aria-label="Texto da narração ou legenda"
                    placeholder="Legenda / narração da historinha..."
                    className="min-w-[240px] flex-1 rounded-lg border border-[#d6be96]/25 bg-[#1e140e] px-2.5 py-1.5 text-xs text-[#fbf2e1] focus:border-[#e9b644] focus:outline-none"
                  />
                  <label className="flex items-center gap-1.5 text-xs text-[#cbb593]">
                    <span>Duração</span>
                    <input
                      type="number"
                      min={2}
                      max={30}
                      value={activeScene.durationSec}
                      onChange={(e) =>
                        onUpdateSceneText(activeScene.id, {
                          durationSec: Math.max(2, Math.min(30, Number(e.target.value) || 5)),
                        })
                      }
                      className="w-12 rounded-lg border border-[#d6be96]/25 bg-[#1e140e] px-2 py-1 text-center text-xs tabular-nums text-[#fbf2e1] focus:border-[#e9b644] focus:outline-none"
                    />
                    <span>s</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => onSaveCurrentToScene(activeScene.id)}
                    className="rounded-lg bg-[#3c8fd0] px-2.5 py-1.5 text-xs font-semibold text-white whitespace-nowrap hover:bg-[#327db8]"
                  >
                    Gravar Poses na Cena
                  </button>
                  {scenes.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDeleteScene(activeScene.id)}
                      aria-label="Excluir cena"
                      className="rounded-lg border border-[#d6be96]/20 bg-[#3a281c] p-1.5 text-[#e59d93] hover:bg-[#522923]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {tab === 'stage' && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-[#cbb593]">Clima da Luz:</span>
                {(
                  [
                    { id: 'morning', label: 'Manhã na Mesa' },
                    { id: 'golden', label: 'Tarde Dourada' },
                    { id: 'party', label: 'Noite de Festa' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onChangeMood(m.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                      mood === m.id
                        ? 'bg-[#e9b644] text-[#291c14]'
                        : 'bg-[#3b291d] text-[#ead7ba] hover:bg-[#4b3526]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onTogglePartyLights}
                  className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                    partyLights
                      ? 'border-[#e56a9c] bg-[#6b2e4c] text-white'
                      : 'border-[#d6be96]/25 bg-[#3a281c] text-[#e8d4b7]'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{partyLights ? 'Luzes do Palco: Ligadas' : 'Luzes do Palco: Desligadas'}</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleMusic}
                  className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                    musicEnabled
                      ? 'border-[#4ea34b] bg-[#2e5f2c] text-white'
                      : 'border-[#d6be96]/25 bg-[#3a281c] text-[#e8d4b7]'
                  }`}
                >
                  <Music className="h-3.5 w-3.5" />
                  <span>{musicEnabled ? 'Música: Tocando' : 'Música: Desligada'}</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleSubtitles}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                    showSubtitles
                      ? 'border-[#e9b644] bg-[#4b3525] text-white'
                      : 'border-[#d6be96]/25 bg-[#3a281c] text-[#e8d4b7]'
                  }`}
                >
                  {showSubtitles ? 'Legendas: Visíveis' : 'Legendas: Ocultas'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
