import { useCallback, useEffect, useRef, useState } from 'react';
import { StudioDock } from './components/StudioDock';
import { VillageViewport } from './components/VillageViewport';
import {
  createUniformDinoStates,
  DEFAULT_STORY_SCENES,
  DINO_MAP,
} from './data/dinosaurs';
import { soundEngine } from './three/sound';
import {
  CameraPresetId,
  DinoAction,
  DinoId,
  DinoLocation,
  DinoRuntimeCommand,
  LightingMood,
  StoryScene,
  StudioController,
} from './types/studio';

const STORAGE_KEY = 'vila-croche-studio-scenes-v1';

function loadSavedScenes(): StoryScene[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STORY_SCENES;
    const parsed = JSON.parse(raw) as StoryScene[];
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
  } catch {
    // Fallback to default storyboard
  }
  return DEFAULT_STORY_SCENES;
}

export default function App() {
  const studioRef = useRef<StudioController | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);

  const [scenes, setScenes] = useState<StoryScene[]>(loadSavedScenes);
  const [activeSceneId, setActiveSceneId] = useState<string>(() => loadSavedScenes()[0].id);

  const initialScene = scenes[0] ?? DEFAULT_STORY_SCENES[0];

  const [selectedDinoId, setSelectedDinoId] = useState<DinoId>('tiranossauro');
  const [dinoStates, setDinoStates] = useState<Record<DinoId, DinoRuntimeCommand>>(
    () => initialScene.dinoStates
  );
  const [activeCamera, setActiveCamera] = useState<CameraPresetId>(initialScene.cameraPreset);
  const [mood, setMood] = useState<LightingMood>(initialScene.mood);
  const [partyLights, setPartyLights] = useState<boolean>(initialScene.partyLights);

  const [collapsed, setCollapsed] = useState(false);
  const [isPlayingStory, setIsPlayingStory] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [musicEnabled, setMusicEnabled] = useState(false);
  const [showSubtitles, setShowSubtitles] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(scenes));
    } catch {
      // Ignore storage quota errors
    }
  }, [scenes]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.key.toLowerCase() === 'h') {
        setCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      soundEngine.dispose();
    };
  }, []);

  const flashNotice = useCallback((msg: string) => {
    setNotice(msg);
    window.setTimeout(() => {
      setNotice((prev) => (prev === msg ? null : prev));
    }, 2600);
  }, []);

  const applyScene = useCallback((scene: StoryScene) => {
    setActiveSceneId(scene.id);
    setDinoStates(scene.dinoStates);
    setMood(scene.mood);
    setPartyLights(scene.partyLights);
    setActiveCamera(scene.cameraPreset);
    studioRef.current?.focusCamera(scene.cameraPreset, scene.focusDinoId);
  }, []);

  // Storyboard automatic playback timer
  useEffect(() => {
    if (!isPlayingStory) return;
    const currentIndex = scenes.findIndex((s) => s.id === activeSceneId);
    const currentScene = scenes[currentIndex] ?? scenes[0];
    if (!currentScene) return;

    const timer = window.setTimeout(() => {
      const nextIndex = (currentIndex + 1) % scenes.length;
      applyScene(scenes[nextIndex]);
    }, currentScene.durationSec * 1000);

    return () => window.clearTimeout(timer);
  }, [isPlayingStory, activeSceneId, scenes, applyScene]);

  const handleSelectDino = useCallback(
    (id: DinoId) => {
      setSelectedDinoId(id);
      if (activeCamera === 'focus-dino') {
        studioRef.current?.focusCamera('focus-dino', id);
      }
    },
    [activeCamera]
  );

  const handleSelectCamera = useCallback(
    (preset: CameraPresetId) => {
      setActiveCamera(preset);
      studioRef.current?.focusCamera(preset, selectedDinoId);
      soundEngine.playPop();
    },
    [selectedDinoId]
  );

  const handleUpdateDinoCommand = useCallback(
    (id: DinoId, patch: Partial<DinoRuntimeCommand>) => {
      setDinoStates((prev) => ({
        ...prev,
        [id]: {
          ...prev[id],
          ...patch,
        },
      }));
      studioRef.current?.triggerBounce(id);
    },
    []
  );

  const handleApplyAllDinos = useCallback((action: DinoAction, location: DinoLocation) => {
    setDinoStates(createUniformDinoStates(action, location));
    soundEngine.playPop();
    if (location === 'stage') {
      setPartyLights(true);
      setActiveCamera('stage');
      studioRef.current?.focusCamera('stage');
    } else if (location === 'park') {
      setActiveCamera('park');
      studioRef.current?.focusCamera('park');
    } else if (location === 'home') {
      setActiveCamera('overview');
      studioRef.current?.focusCamera('overview');
    }
  }, []);

  const handleSelectScene = useCallback(
    (sceneId: string) => {
      const found = scenes.find((s) => s.id === sceneId);
      if (found) {
        applyScene(found);
        soundEngine.playPop();
      }
    },
    [scenes, applyScene]
  );

  const handleAddScene = useCallback(() => {
    const newId = `scene-${Date.now()}`;
    const newScene: StoryScene = {
      id: newId,
      title: `Cena ${scenes.length + 1}`,
      subtitle: 'Nova cena da historinha na Vila Crochê!',
      durationSec: 6,
      cameraPreset: activeCamera,
      focusDinoId: selectedDinoId,
      mood,
      partyLights,
      dinoStates: { ...dinoStates },
    };
    setScenes((prev) => [...prev, newScene]);
    setActiveSceneId(newId);
    flashNotice('Nova cena adicionada ao roteiro');
  }, [scenes.length, activeCamera, selectedDinoId, mood, partyLights, dinoStates, flashNotice]);

  const handleUpdateSceneText = useCallback(
    (sceneId: string, patch: { title?: string; subtitle?: string; durationSec?: number }) => {
      setScenes((prev) => prev.map((sc) => (sc.id === sceneId ? { ...sc, ...patch } : sc)));
    },
    []
  );

  const handleSaveCurrentToScene = useCallback(
    (sceneId: string) => {
      setScenes((prev) =>
        prev.map((sc) =>
          sc.id === sceneId
            ? {
                ...sc,
                cameraPreset: activeCamera,
                focusDinoId: selectedDinoId,
                mood,
                partyLights,
                dinoStates: { ...dinoStates },
              }
            : sc
        )
      );
      soundEngine.playPop();
      flashNotice('Poses, câmera e luz salvas nesta cena');
    },
    [activeCamera, selectedDinoId, mood, partyLights, dinoStates, flashNotice]
  );

  const handleDeleteScene = useCallback(
    (sceneId: string) => {
      setScenes((prev) => {
        if (prev.length <= 1) return prev;
        const filtered = prev.filter((s) => s.id !== sceneId);
        if (activeSceneId === sceneId && filtered[0]) {
          applyScene(filtered[0]);
        }
        return filtered;
      });
    },
    [activeSceneId, applyScene]
  );

  const handleToggleMusic = useCallback(() => {
    setMusicEnabled((prev) => {
      const next = !prev;
      soundEngine.setMusicEnabled(next);
      return next;
    });
  }, []);

  const handleTakeSnapshot = useCallback(() => {
    const dataUrl = studioRef.current?.captureScreenshot();
    if (!dataUrl) return;
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `vila-croche-cena-${Date.now()}.png`;
    link.click();
    soundEngine.playPop();
    flashNotice('Foto PNG salva para o seu canal');
  }, [flashNotice]);

  const handleToggleRecord = useCallback(() => {
    if (isRecording) {
      recorderRef.current?.stop();
      setIsRecording(false);
      return;
    }

    const canvas = studioRef.current?.getCanvas();
    if (!canvas || typeof canvas.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
      flashNotice('Gravação direta não suportada neste navegador');
      return;
    }

    const stream = canvas.captureStream(30);
    const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9'
      : 'video/webm';

    const recorder = new MediaRecorder(stream, { mimeType });
    recordedChunksRef.current = [];

    recorder.ondataavailable = (ev) => {
      if (ev.data.size > 0) recordedChunksRef.current.push(ev.data);
    };
    recorder.onstop = () => {
      const blob = new Blob(recordedChunksRef.current, { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `vila-croche-episodio-${Date.now()}.webm`;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 5000);
      flashNotice('Vídeo WebM salvo com sucesso');
    };

    recorderRef.current = recorder;
    recorder.start(250);
    setIsRecording(true);
    flashNotice('Gravando vídeo da cena em 30 fps');
  }, [isRecording, flashNotice]);

  const activeScene = scenes.find((s) => s.id === activeSceneId) ?? scenes[0];
  const selectedDino = DINO_MAP[selectedDinoId];

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#2b1e15]">
      {/* Isolated Full-Viewport 3D Canvas */}
      <VillageViewport
        ref={studioRef}
        selectedDinoId={selectedDinoId}
        dinoStates={dinoStates}
        mood={mood}
        partyLights={partyLights}
        onSelectDino={handleSelectDino}
      />

      {/* Minimal Top-Left Studio Header (no pills, no backdrop blur) */}
      <header className="pointer-events-none fixed top-4 left-4 z-10 max-w-md rounded-xl border border-[#d6be96]/30 bg-[#291c14]/92 px-4 py-2.5 text-[#fbf2e1] shadow-lg">
        <h1 className="font-display text-lg font-semibold leading-tight tracking-tight text-balance">
          Vila Crochê — Estúdio Kids
        </h1>
        <p className="mt-0.5 text-xs text-[#d6be96]">
          <span>12 casas e parque na mesa</span>
          <span aria-hidden="true"> · </span>
          <span>Selecionado: {selectedDino.name}</span>
          {isRecording && (
            <>
              <span aria-hidden="true"> · </span>
              <span className="font-semibold text-[#ff8e7e]">Gravando vídeo</span>
            </>
          )}
        </p>
      </header>

      {/* Brief Save/Capture Notification */}
      {notice && (
        <div className="pointer-events-none fixed top-4 right-4 z-20 rounded-lg border border-[#e9b644]/50 bg-[#291c14]/95 px-3.5 py-2 text-xs font-semibold text-[#f9ebd2] shadow-lg">
          {notice}
        </div>
      )}

      {/* Kids Storybook Subtitle Bar */}
      {showSubtitles && activeScene?.subtitle && (
        <div
          className={`pointer-events-none fixed left-1/2 z-10 w-[min(680px,90vw)] -translate-x-1/2 rounded-xl border border-[#e7cf9e]/35 bg-[#291c14]/92 px-5 py-2.5 text-center shadow-lg transition-all duration-200 ${
            collapsed ? 'bottom-12' : 'bottom-[152px]'
          }`}
        >
          <p className="text-sm font-semibold leading-snug text-[#fff6e3] text-balance">
            {activeScene.subtitle}
          </p>
        </div>
      )}

      {/* Collapsible Unified Bottom Control Dock */}
      <StudioDock
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((prev) => !prev)}
        selectedDinoId={selectedDinoId}
        onSelectDino={handleSelectDino}
        dinoStates={dinoStates}
        onUpdateDinoCommand={handleUpdateDinoCommand}
        onApplyAllDinos={handleApplyAllDinos}
        activeCamera={activeCamera}
        onSelectCamera={handleSelectCamera}
        mood={mood}
        onChangeMood={setMood}
        partyLights={partyLights}
        onTogglePartyLights={() => setPartyLights((p) => !p)}
        musicEnabled={musicEnabled}
        onToggleMusic={handleToggleMusic}
        showSubtitles={showSubtitles}
        onToggleSubtitles={() => setShowSubtitles((s) => !s)}
        scenes={scenes}
        activeSceneId={activeSceneId}
        isPlayingStory={isPlayingStory}
        isRecording={isRecording}
        onSelectScene={handleSelectScene}
        onTogglePlayStory={() => setIsPlayingStory((p) => !p)}
        onAddScene={handleAddScene}
        onUpdateSceneText={handleUpdateSceneText}
        onSaveCurrentToScene={handleSaveCurrentToScene}
        onDeleteScene={handleDeleteScene}
        onTakeSnapshot={handleTakeSnapshot}
        onToggleRecord={handleToggleRecord}
      />
    </div>
  );
}
