import { useCallback, useEffect, useRef, useState } from 'react';
import { StudioDock } from './components/StudioDock';
import { VillageViewport } from './components/VillageViewport';
import {
  createUniformDinoStates,
  DEFAULT_PROP_VISIBILITY,
  DEFAULT_STORY_SCENES,
  DINO_MAP,
} from './data/dinosaurs';
import { DEFAULT_DIRECTOR_EPISODE } from './director/episode';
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
  DirectorEpisode,
  LightingMood,
  MicroScene,
  ObjectStateId,
  PropKey,
  PropVisibilityMap,
  StoryScene,
  StudioController,
} from './types/studio';

const STORAGE_KEY = 'vila-croche-studio-scenes-v3';

function resolveCameraTargetId(ms: MicroScene): CameraTargetId {
  const alvo = ms.alvoCamera.toLowerCase();
  if (alvo === 'presente') return 'presente';
  if (alvo === 'bolo') return 'bolo';
  if (alvo === 'bola') return 'bola';
  if (alvo === 'baloes') return 'baloes';
  if (alvo === 'pipa') return 'pipa';
  if (alvo === 'trem') return 'trem';
  if (alvo === 'carrinho') return 'carrinho';
  if (alvo === 'palco') return 'palco';
  if (alvo === 'lago') return 'lago';
  if (alvo === 'fonte') return 'fonte';
  if (alvo === 'vila') return 'vila';
  if (alvo === 'parque') return 'parque';
  if (alvo === 'sorvete') return 'sorvete';
  return 'auto';
}

function renderSubtitleWithTrigger(text: string, trigger?: string) {
  if (!trigger) return text;
  const idx = text.toLowerCase().indexOf(trigger.toLowerCase());
  if (idx === -1) return text;
  const before = text.slice(0, idx);
  const match = text.slice(idx, idx + trigger.length);
  const after = text.slice(idx + trigger.length);
  return (
    <>
      {before}
      <span className="text-[#ffd26a] underline decoration-[#e9b644]/70 underline-offset-4">
        {match}
      </span>
      {after}
    </>
  );
}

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
  const directorTimersRef = useRef<number[]>([]);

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

  // Director engine state
  const [episode, setEpisode] = useState<DirectorEpisode>(DEFAULT_DIRECTOR_EPISODE);
  const [activeMicroIdx, setActiveMicroIdx] = useState(0);
  const [isPlayingDirector, setIsPlayingDirector] = useState(false);
  const [directorMode, setDirectorMode] = useState(true);
  const [objectStates, setObjectStates] = useState<Partial<Record<PropKey, ObjectStateId>>>({});
  const [directorFriendId, setDirectorFriendId] = useState<DinoId | undefined>(undefined);
  const [directorObjectKey, setDirectorObjectKey] = useState<PropKey | undefined>(undefined);
  const [directorSubtitle, setDirectorSubtitle] = useState<{ text: string; trigger?: string } | null>(
    () => {
      const first = DEFAULT_DIRECTOR_EPISODE.microcenas[0]?.fala;
      return first ? { text: first.texto, trigger: first.palavraGatilho } : null;
    }
  );
  const [directorFade, setDirectorFade] = useState(false);

  const clearDirectorTimers = useCallback(() => {
    directorTimersRef.current.forEach((id) => window.clearTimeout(id));
    directorTimersRef.current = [];
  }, []);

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
      clearDirectorTimers();
      soundEngine.dispose();
    };
  }, [clearDirectorTimers]);

  const flashNotice = useCallback((msg: string) => {
    setNotice(msg);
    window.setTimeout(() => {
      setNotice((prev) => (prev === msg ? null : prev));
    }, 2600);
  }, []);

  const applyScene = useCallback(
    (scene: StoryScene) => {
      clearDirectorTimers();
      setDirectorMode(false);
      setIsPlayingDirector(false);
      setObjectStates({});
      setDirectorFriendId(undefined);
      setDirectorObjectKey(undefined);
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
    },
    [clearDirectorTimers]
  );

  const applyMicroScene = useCallback(
    (ms: MicroScene, index: number) => {
      clearDirectorTimers();
      setDirectorMode(true);
      setIsPlayingStory(false);
      setActiveMicroIdx(index);

      if (ms.corteEntrada === 'fade-curto') {
        setDirectorFade(true);
        const fadeTimer = window.setTimeout(() => setDirectorFade(false), 220);
        directorTimersRef.current.push(fadeTimer);
      } else {
        setDirectorFade(false);
      }

      // Show only the objects declared in the microscene (tree + duck pond remain always visible)
      const nextProps: PropVisibilityMap = { ...DEFAULT_PROP_VISIBILITY };
      const nextObjStates: Partial<Record<PropKey, ObjectStateId>> = {};
      let nextTrainRunning = false;
      let nextCartMoving = false;
      ms.objetos.forEach((o) => {
        nextProps[o.id] = true;
        nextObjStates[o.id] = o.estado;
        if (o.id === 'train' && o.estado === 'andando') nextTrainRunning = true;
        if (o.id === 'cart' && o.estado === 'andando') nextCartMoving = true;
      });
      if (ms.objetoPrincipal) {
        nextProps[ms.objetoPrincipal] = true;
      }
      setVisibleProps(nextProps);
      setObjectStates(nextObjStates);
      setTrainRunning(nextTrainRunning);
      setCartConfig((prev) => ({
        ...prev,
        mode: nextProps.cart && nextCartMoving ? 'push' : 'off',
        moving: nextCartMoving,
        driverId: ms.protagonistaId,
      }));

      if (ms.mood) setMood(ms.mood);
      if (ms.partyLights !== undefined) setPartyLights(ms.partyLights);

      setDinoStates((prev) => {
        const next: Record<DinoId, DinoRuntimeCommand> = { ...prev };
        (Object.keys(next) as DinoId[]).forEach((id) => {
          next[id] = {
            ...next[id],
            action: 'idle',
            marca: undefined,
            olharPara: undefined,
            emocao: 'neutro',
            atrasoSeg: 0,
          };
        });
        ms.personagens.forEach((c) => {
          next[c.id] = {
            action: c.acao,
            location: c.location ?? prev[c.id]?.location ?? 'home',
            marca: c.marca,
            olharPara: c.olharPara,
            emocao: c.emocao ?? 'alegria',
            atrasoSeg: c.atrasoSeg ?? 0,
          };
        });
        return next;
      });

      const resolvedTarget = resolveCameraTargetId(ms);
      setSelectedDinoId(ms.protagonistaId);
      setDirectorFriendId(ms.amigoId);
      setDirectorObjectKey(ms.objetoPrincipal);
      setActiveCamera(ms.plano);
      setActiveTarget(resolvedTarget);
      setActiveMotion(ms.movimentoCamera);

      studioRef.current?.applyCameraSpec({
        preset: ms.plano,
        target: resolvedTarget,
        motion: ms.movimentoCamera,
        hardCut: ms.corteEntrada === 'corte',
        durationSec: ms.duracao,
        dinoId: ms.protagonistaId,
        friendId: ms.amigoId,
        objectKey: ms.objetoPrincipal,
      });

      // Schedule foley audio cues
      ms.objetos.forEach((o) => {
        if (!o.som) return;
        const delayMs = Math.max(0, (o.somEm ?? 0.3) * 1000);
        const timer = window.setTimeout(() => {
          studioRef.current?.playFoley(o.som!);
        }, delayMs);
        directorTimersRef.current.push(timer);
      });

      // Schedule synchronized Aria subtitle
      if (ms.fala) {
        if (ms.fala.entraEm <= 0.15) {
          setDirectorSubtitle({ text: ms.fala.texto, trigger: ms.fala.palavraGatilho });
        } else {
          setDirectorSubtitle(null);
          const subTimer = window.setTimeout(() => {
            setDirectorSubtitle({ text: ms.fala!.texto, trigger: ms.fala!.palavraGatilho });
          }, ms.fala.entraEm * 1000);
          directorTimersRef.current.push(subTimer);
        }
      } else {
        setDirectorSubtitle(null);
      }
    },
    [clearDirectorTimers]
  );

  const handleSelectMicroScene = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(episode.microcenas.length - 1, index));
      const ms = episode.microcenas[clamped];
      if (!ms) return;
      applyMicroScene(ms, clamped);
    },
    [episode, applyMicroScene]
  );

  const handleTogglePlayDirector = useCallback(() => {
    setIsPlayingDirector((prev) => {
      const next = !prev;
      if (next) {
        setIsPlayingStory(false);
        const ms = episode.microcenas[activeMicroIdx] ?? episode.microcenas[0];
        if (ms) {
          applyMicroScene(ms, activeMicroIdx);
        }
      } else {
        clearDirectorTimers();
      }
      return next;
    });
  }, [episode, activeMicroIdx, applyMicroScene, clearDirectorTimers]);

  const handleImportEpisode = useCallback(
    (imported: DirectorEpisode) => {
      setEpisode(imported);
      setIsPlayingDirector(false);
      setActiveMicroIdx(0);
      const first = imported.microcenas[0];
      if (first) {
        applyMicroScene(first, 0);
      }
      flashNotice(`Episódio "${imported.titulo}" carregado (${imported.microcenas.length} microcenas)`);
    },
    [applyMicroScene, flashNotice]
  );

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

  useEffect(() => {
    if (!isPlayingDirector) return;
    const currentMs = episode.microcenas[activeMicroIdx];
    if (!currentMs) return;

    const timer = window.setTimeout(() => {
      const nextIdx = activeMicroIdx + 1;
      if (nextIdx >= episode.microcenas.length) {
        setIsPlayingDirector(false);
        flashNotice('Episódio concluído!');
        return;
      }
      applyMicroScene(episode.microcenas[nextIdx], nextIdx);
    }, currentMs.duracao * 1000);

    return () => window.clearTimeout(timer);
  }, [isPlayingDirector, activeMicroIdx, episode, applyMicroScene, flashNotice]);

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
  const activeMicroScene = episode.microcenas[activeMicroIdx] ?? episode.microcenas[0];
  const selectedDino = DINO_MAP[selectedDinoId];
  const displaySubtitle = directorMode
    ? directorSubtitle
    : activeScene?.subtitle
      ? { text: activeScene.subtitle }
      : null;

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
        objectStates={objectStates}
        directorFriendId={directorFriendId}
        directorObjectKey={directorObjectKey}
        onSelectDino={handleSelectDino}
      />

      <div
        className={`pointer-events-none fixed inset-0 z-10 bg-[#1a110b] transition-opacity duration-200 ${
          directorFade ? 'opacity-65' : 'opacity-0'
        }`}
      />

      <header className="pointer-events-none fixed top-4 left-4 z-10 max-w-md rounded-xl border border-[#d6be96]/30 bg-[#291c14]/92 px-4 py-2.5 text-[#fbf2e1] shadow-lg">
        <h1 className="font-display text-lg font-semibold leading-tight tracking-tight text-balance">
          Vila Crochê — Incrível Mente Mirim
        </h1>
        <p className="mt-0.5 text-xs text-[#d6be96]">
          <span>Protagonista: {selectedDino.name}</span>
          <span aria-hidden="true"> · </span>
          <span>Plano: {activeCamera}</span>
          {directorMode && activeMicroScene && (
            <>
              <span aria-hidden="true"> · </span>
              <span>
                Ato {activeMicroScene.ato} ({activeMicroIdx + 1}/{episode.microcenas.length})
              </span>
            </>
          )}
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

      {showSubtitles && displaySubtitle?.text && (
        <div
          className={`pointer-events-none fixed left-1/2 z-10 w-[min(700px,90vw)] -translate-x-1/2 rounded-xl border border-[#e7cf9e]/35 bg-[#291c14]/92 px-5 py-2.5 text-center shadow-lg transition-all duration-200 ${
            collapsed ? 'bottom-12' : 'bottom-[212px]'
          }`}
        >
          <p className="text-sm font-semibold leading-snug text-[#fff6e3] text-balance">
            {renderSubtitleWithTrigger(displaySubtitle.text, displaySubtitle.trigger)}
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
        onTogglePlayStory={() => {
          setIsPlayingDirector(false);
          setIsPlayingStory((p) => !p);
        }}
        onAddScene={handleAddScene}
        onUpdateScene={handleUpdateScene}
        onSaveCurrentToScene={handleSaveCurrentToScene}
        onDeleteScene={handleDeleteScene}
        onTakeSnapshot={handleTakeSnapshot}
        onToggleRecord={handleToggleRecord}
        visibleProps={visibleProps}
        onToggleProp={handleToggleProp}
        onApplyPropPreset={handleApplyPropPreset}
        episode={episode}
        activeMicroIdx={activeMicroIdx}
        isPlayingDirector={isPlayingDirector}
        onSelectMicroScene={handleSelectMicroScene}
        onTogglePlayDirector={handleTogglePlayDirector}
        onImportEpisode={handleImportEpisode}
      />
    </div>
  );
}
