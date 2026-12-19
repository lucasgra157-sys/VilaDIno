import { useCallback, useEffect, useRef, useState } from 'react';
import { StudioDock } from './components/StudioDock';
import { VillageViewport } from './components/VillageViewport';
import {
  createUniformDinoStates,
  DEFAULT_PROP_VISIBILITY,
  DEFAULT_STORY_SCENES,
  DINO_MAP,
} from './data/dinosaurs';
import { soundEngine } from './three/sound';
import {
  CameraMotionId,
  CameraPresetId,
  CameraTargetId,
  CartConfig,
  DinoAction,
  DinoId,
  DinoLocation,
  DinoRuntimeCommand,
  LightingMood,
  PropKey,
  PropVisibilityMap,
  StoryScene,
  StudioController,
} from './types/studio';

const STORAGE_KEY = 'vila-croche-studio-scenes-v3';

function loadSavedScenes(): StoryScene[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STORY_SCENES;
    const parsed = JSON.parse(raw) as StoryScene[];
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
  } catch {
    // Fallback to defaults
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

  const [selectedDinoId, setSelectedDinoId] = useState<DinoId>(
    initialScene.focusDinoId ?? 'tiranossauro'
  );
  const [dinoStates, setDinoStates] = useState<Record<DinoId, DinoRuntimeCommand>>(
    () => initialScene.dinoStates
  );
  const [activeCamera, setActiveCamera] = useState<CameraPresetId>(initialScene.cameraPreset);
  const [activeTarget, setActiveTarget] = useState<CameraTargetId>(initialScene.cameraTarget);
  const [activeMotion, setActiveMotion] = useState<CameraMotionId>(initialScene.cameraMotion);
  const [mood, setMood] = useState<LightingMood>(initialScene.mood);
  const [partyLights, setPartyLights] = useState<boolean>(initialScene.partyLights);

  const [cartConfig, setCartConfig] = useState<CartConfig>({
    mode: initialScene.cartMode ?? 'off',
    driverId: initialScene.focusDinoId ?? 'tiranossauro',
    moving: true,
    headlights: initialScene.cartHeadlights ?? false,
  });
  const [trainRunning, setTrainRunning] = useState<boolean>(initialScene.trainRunning ?? false);
  const [visibleProps, setVisibleProps] = useState<PropVisibilityMap>(() => ({
    ...DEFAULT_PROP_VISIBILITY,
    ...(initialScene.visibleProps ?? {}),
  }));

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
      // Ignore storage quota issues
    }
  }, [scenes]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) return;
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
    setActiveTarget(scene.cameraTarget);
    setActiveMotion(scene.cameraMotion);
    if (scene.focusDinoId) {
      setSelectedDinoId(scene.focusDinoId);
    }
    if (scene.cartMode !== undefined || scene.cartHeadlights !== undefined) {
      setCartConfig((prev) => ({
        ...prev,
        mode: scene.cartMode ?? prev.mode,
        headlights: scene.cartHeadlights ?? prev.headlights,
        driverId: scene.focusDinoId ?? prev.driverId,
      }));
    }
    if (scene.trainRunning !== undefined) {
      setTrainRunning(scene.trainRunning);
    }
    setVisibleProps({
      ...DEFAULT_PROP_VISIBILITY,
      ...(scene.visibleProps ?? {}),
    });
    studioRef.current?.applyCameraSpec({
      preset: scene.cameraPreset,
      target: scene.cameraTarget,
      motion: scene.cameraMotion,
      hardCut: scene.hardCut,
      durationSec: scene.durationSec,
      dinoId: scene.focusDinoId,
    });
  }, []);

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
      setCartConfig((prev) => ({ ...prev, driverId: id }));
      if (activeCamera === 'foco-dino' || activeCamera === 'casa-porta') {
        studioRef.current?.applyCameraSpec({
          preset: activeCamera,
          target: activeTarget,
          motion: activeMotion,
          hardCut: false,
          durationSec: 5,
          dinoId: id,
        });
      }
    },
    [activeCamera, activeTarget, activeMotion]
  );

  const handleApplyCameraPreset = useCallback(
    (preset: CameraPresetId, motion?: CameraMotionId, hardCut = false) => {
      const nextMotion = motion ?? activeMotion;
      setActiveCamera(preset);
      setActiveMotion(nextMotion);
      studioRef.current?.applyCameraSpec({
        preset,
        target: activeTarget,
        motion: nextMotion,
        hardCut,
        durationSec: 6,
        dinoId: selectedDinoId,
      });
      soundEngine.playPop();
    },
    [activeMotion, activeTarget, selectedDinoId]
  );

  const handleChangeCameraTarget = useCallback(
    (target: CameraTargetId) => {
      setActiveTarget(target);
      studioRef.current?.applyCameraSpec({
        preset: activeCamera,
        target,
        motion: activeMotion,
        hardCut: false,
        durationSec: 6,
        dinoId: selectedDinoId,
      });
    },
    [activeCamera, activeMotion, selectedDinoId]
  );

  const handleChangeCameraMotion = useCallback(
    (motion: CameraMotionId) => {
      setActiveMotion(motion);
      studioRef.current?.applyCameraSpec({
        preset: activeCamera,
        target: activeTarget,
        motion,
        hardCut: false,
        durationSec: 6,
        dinoId: selectedDinoId,
      });
    },
    [activeCamera, activeTarget, selectedDinoId]
  );

  const handleUpdateDinoCommand = useCallback(
    (id: DinoId, patch: Partial<DinoRuntimeCommand>) => {
      // Release dino from cart if explicitly commanded to walk somewhere else
      if (patch.location && cartConfig.mode !== 'off' && cartConfig.driverId === id) {
        setCartConfig((prev) => ({ ...prev, mode: 'off' }));
      }
      setDinoStates((prev) => ({
        ...prev,
        [id]: {
          ...prev[id],
          ...patch,
        },
      }));
      studioRef.current?.triggerBounce(id);
    },
    [cartConfig]
  );

  const handleApplyAllDinos = useCallback((action: DinoAction, location: DinoLocation) => {
    setCartConfig((prev) => ({ ...prev, mode: 'off' }));
    setDinoStates(createUniformDinoStates(action, location));
    soundEngine.playPop();
    if (location === 'stage') {
      setVisibleProps((prev) => ({ ...prev, stage: true }));
      setPartyLights(true);
      setActiveCamera('palco-festa');
      studioRef.current?.applyCameraSpec({
        preset: 'palco-festa',
        target: 'palco',
        motion: 'aproximar',
        durationSec: 6,
      });
    } else if (location === 'park') {
      setActiveCamera('geral-parque');
      studioRef.current?.applyCameraSpec({
        preset: 'geral-parque',
        target: 'parque',
        motion: 'orbitar',
        durationSec: 6,
      });
    } else if (location === 'home') {
      setActiveCamera('vila-aberta');
      studioRef.current?.applyCameraSpec({
        preset: 'vila-aberta',
        target: 'vila',
        motion: 'descer',
        durationSec: 6,
      });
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
      subtitle: 'Nova cena na Vila Crochê — Incrível Mente Mirim!',
      durationSec: 6,
      cameraPreset: activeCamera,
      cameraTarget: activeTarget,
      cameraMotion: activeMotion,
      hardCut: false,
      focusDinoId: selectedDinoId,
      mood,
      partyLights,
      cartMode: cartConfig.mode,
      cartHeadlights: cartConfig.headlights,
      trainRunning,
      visibleProps: { ...visibleProps },
      dinoStates: { ...dinoStates },
    };
    setScenes((prev) => [...prev, newScene]);
    setActiveSceneId(newId);
    flashNotice('Nova cena adicionada ao roteiro');
  }, [
    scenes.length,
    activeCamera,
    activeTarget,
    activeMotion,
    selectedDinoId,
    mood,
    partyLights,
    cartConfig,
    trainRunning,
    visibleProps,
    dinoStates,
    flashNotice,
  ]);

  const handleUpdateScene = useCallback((sceneId: string, patch: Partial<StoryScene>) => {
    setScenes((prev) => prev.map((sc) => (sc.id === sceneId ? { ...sc, ...patch } : sc)));
  }, []);

  const handleSaveCurrentToScene = useCallback(
    (sceneId: string) => {
      setScenes((prev) =>
        prev.map((sc) =>
          sc.id === sceneId
            ? {
                ...sc,
                cameraPreset: activeCamera,
                cameraTarget: activeTarget,
                cameraMotion: activeMotion,
                focusDinoId: selectedDinoId,
                mood,
                partyLights,
                cartMode: cartConfig.mode,
                cartHeadlights: cartConfig.headlights,
                trainRunning,
                visibleProps: { ...visibleProps },
                dinoStates: { ...dinoStates },
              }
            : sc
        )
      );
      soundEngine.playPop();
      flashNotice('Poses, câmera, objetos e veículos salvos nesta cena');
    },
    [
      activeCamera,
      activeTarget,
      activeMotion,
      selectedDinoId,
      mood,
      partyLights,
      cartConfig,
      trainRunning,
      visibleProps,
      dinoStates,
      flashNotice,
    ]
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
    link.download = `vila-croche-mente-mirim-${Date.now()}.png`;
    link.click();
    soundEngine.playPop();
    flashNotice('Foto PNG salva (com cor realçada no canvas)');
  }, [flashNotice]);

  const handleToggleRecord = useCallback(() => {
    if (isRecording) {
      recorderRef.current?.stop();
      setIsRecording(false);
      return;
    }

    const stream = studioRef.current?.getCompositeStream(30);
    if (!stream || typeof MediaRecorder === 'undefined') {
      flashNotice('Gravação direta não suportada neste navegador');
      return;
    }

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
      a.download = `incrivel-mente-mirim-vila-${Date.now()}.webm`;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 5000);
      flashNotice('Vídeo WebM salvo com saturação extra na gravação');
    };

    recorderRef.current = recorder;
    recorder.start(250);
    setIsRecording(true);
    flashNotice('Gravando vídeo (30 fps · saturação no canvas)');
  }, [isRecording, flashNotice]);

  const handleToggleProp = useCallback((key: PropKey) => {
    setVisibleProps((prev) => {
      const nextVal = !prev[key];
      if (!nextVal && key === 'cart') {
        setCartConfig((c) => ({ ...c, mode: 'off' }));
      }
      if (!nextVal && key === 'train') {
        setTrainRunning(false);
      }
      return { ...prev, [key]: nextVal };
    });
    soundEngine.playPop();
  }, []);

  const handleApplyPropPreset = useCallback(
    (preset: 'clean' | 'park' | 'party' | 'all') => {
      if (preset === 'clean') {
        setVisibleProps({ ...DEFAULT_PROP_VISIBILITY });
        setCartConfig((c) => ({ ...c, mode: 'off' }));
        setTrainRunning(false);
        flashNotice('Centro limpo: só a árvore e o lago de patinhos');
      } else if (preset === 'park') {
        setVisibleProps({
          ...DEFAULT_PROP_VISIBILITY,
          swings: true,
          slide: true,
          seesaw: true,
          fountain: true,
          benches: true,
          flowers: true,
          mushrooms: true,
          ball: true,
          ballPit: true,
          bridge: true,
        });
        flashNotice('Objetos do parque central exibidos');
      } else if (preset === 'party') {
        setVisibleProps({
          ...DEFAULT_PROP_VISIBILITY,
          stage: true,
          cake: true,
          gift: true,
          balloons: true,
          lanterns: true,
          kite: true,
        });
        flashNotice('Objetos de festa exibidos');
      } else {
        const allOn = { ...DEFAULT_PROP_VISIBILITY };
        (Object.keys(allOn) as PropKey[]).forEach((k) => {
          allOn[k] = true;
        });
        setVisibleProps(allOn);
        flashNotice('Todos os objetos guardados estão visíveis');
      }
      soundEngine.playPop();
    },
    [flashNotice]
  );

  const handleUpdateCartConfig = useCallback((patch: Partial<CartConfig>) => {
    if (patch.mode === 'push' || patch.mode === 'ride' || patch.headlights === true || patch.moving === true) {
      setVisibleProps((prev) => (prev.cart ? prev : { ...prev, cart: true }));
    }
    setCartConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleToggleTrain = useCallback(() => {
    setTrainRunning((r) => {
      const next = !r;
      if (next) {
        setVisibleProps((prev) => (prev.train ? prev : { ...prev, train: true }));
      }
      return next;
    });
  }, []);

  const activeScene = scenes.find((s) => s.id === activeSceneId) ?? scenes[0];
  const selectedDino = DINO_MAP[selectedDinoId];

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#2b1e15]">
      <VillageViewport
        ref={studioRef}
        selectedDinoId={selectedDinoId}
        dinoStates={dinoStates}
        mood={mood}
        partyLights={partyLights}
        cartConfig={cartConfig}
        trainRunning={trainRunning}
        visibleProps={visibleProps}
        onSelectDino={handleSelectDino}
      />

      <header className="pointer-events-none fixed top-4 left-4 z-10 max-w-md rounded-xl border border-[#d6be96]/30 bg-[#291c14]/92 px-4 py-2.5 text-[#fbf2e1] shadow-lg">
        <h1 className="font-display text-lg font-semibold leading-tight tracking-tight text-balance">
          Vila Crochê — Incrível Mente Mirim
        </h1>
        <p className="mt-0.5 text-xs text-[#d6be96]">
          <span>Protagonista: {selectedDino.name}</span>
          <span aria-hidden="true"> · </span>
          <span>Plano: {activeCamera}</span>
          {isRecording && (
            <>
              <span aria-hidden="true"> · </span>
              <span className="font-semibold text-[#ff8e7e]">Gravando vídeo</span>
            </>
          )}
        </p>
      </header>

      {notice && (
        <div className="pointer-events-none fixed top-4 right-4 z-20 rounded-lg border border-[#e9b644]/50 bg-[#291c14]/95 px-3.5 py-2 text-xs font-semibold text-[#f9ebd2] shadow-lg">
          {notice}
        </div>
      )}

      {showSubtitles && activeScene?.subtitle && (
        <div
          className={`pointer-events-none fixed left-1/2 z-10 w-[min(700px,90vw)] -translate-x-1/2 rounded-xl border border-[#e7cf9e]/35 bg-[#291c14]/92 px-5 py-2.5 text-center shadow-lg transition-all duration-200 ${
            collapsed ? 'bottom-12' : 'bottom-[178px]'
          }`}
        >
          <p className="text-sm font-semibold leading-snug text-[#fff6e3] text-balance">
            {activeScene.subtitle}
          </p>
        </div>
      )}

      <StudioDock
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((prev) => !prev)}
        selectedDinoId={selectedDinoId}
        onSelectDino={handleSelectDino}
        dinoStates={dinoStates}
        onUpdateDinoCommand={handleUpdateDinoCommand}
        onApplyAllDinos={handleApplyAllDinos}
        activeCamera={activeCamera}
        activeTarget={activeTarget}
        activeMotion={activeMotion}
        onApplyCameraPreset={handleApplyCameraPreset}
        onChangeCameraTarget={handleChangeCameraTarget}
        onChangeCameraMotion={handleChangeCameraMotion}
        mood={mood}
        onChangeMood={setMood}
        partyLights={partyLights}
        onTogglePartyLights={() => setPartyLights((p) => !p)}
        cartConfig={cartConfig}
        onUpdateCartConfig={handleUpdateCartConfig}
        onHonkCart={() => {
          setVisibleProps((prev) => (prev.cart ? prev : { ...prev, cart: true }));
          studioRef.current?.honkCart();
        }}
        trainRunning={trainRunning}
        onToggleTrain={handleToggleTrain}
        onTootTrain={() => studioRef.current?.tootTrain()}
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
        onUpdateScene={handleUpdateScene}
        onSaveCurrentToScene={handleSaveCurrentToScene}
        onDeleteScene={handleDeleteScene}
        onTakeSnapshot={handleTakeSnapshot}
        onToggleRecord={handleToggleRecord}
        visibleProps={visibleProps}
        onToggleProp={handleToggleProp}
        onApplyPropPreset={handleApplyPropPreset}
      />
    </div>
  );
}
