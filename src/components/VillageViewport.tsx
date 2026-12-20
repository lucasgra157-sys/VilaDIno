import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { getHousePosition, getLocationPose } from '../data/dinosaurs';
import {
  assignActorLocation,
  assignActorMark,
  createAllDinosaurs,
  DinoActor,
  updateDinoActors,
} from '../three/dinosaurs';
import { setTextureAnisotropy } from '../three/materials';
import { getEpisodeMarkPose, PROP_ANCHORS } from '../three/navigation';
import { createCentralPark, ParkRig, updateParkAnimations } from '../three/park';
import { createVillageProps, PropsRig, updatePropsAnimations } from '../three/props';
import { soundEngine } from '../three/sound';
import { createVillage, VillageRig } from '../three/village';
import {
  CameraMotionId,
  CameraPresetId,
  CameraTargetId,
  CartConfig,
  DinoId,
  DinoRuntimeCommand,
  FoleySoundId,
  LightingMood,
  LookTargetId,
  ObjectStateId,
  PropKey,
  PropVisibilityMap,
  StudioController,
} from '../types/studio';

interface VillageViewportProps {
  selectedDinoId: DinoId;
  dinoStates: Record<DinoId, DinoRuntimeCommand>;
  mood: LightingMood;
  partyLights: boolean;
  cartConfig: CartConfig;
  trainRunning: boolean;
  visibleProps: PropVisibilityMap;
  objectStates?: Partial<Record<PropKey, ObjectStateId>>;
  directorFriendId?: DinoId;
  directorObjectKey?: PropKey;
  onSelectDino: (id: DinoId) => void;
}

interface ActiveCameraSpec {
  preset: CameraPresetId;
  target: CameraTargetId;
  motion: CameraMotionId;
  durationSec: number;
  elapsedSec: number;
  dinoId?: DinoId;
  friendId?: DinoId;
  objectKey?: PropKey;
  baseOffset: THREE.Vector3;
  baseTarget: THREE.Vector3;
  active: boolean;
  hardCutPending: boolean;
}

const _camGoalPos = new THREE.Vector3();
const _camGoalTarget = new THREE.Vector3();
const _tmpTarget = new THREE.Vector3();
const _tmpPos = new THREE.Vector3();

function getPropWorldPos(key: PropKey | undefined, propsRig: PropsRig): THREE.Vector3 | null {
  if (!key) return null;
  if (key === 'gift') {
    const v = new THREE.Vector3();
    propsRig.giftGroup.getWorldPosition(v);
    v.y += 0.72;
    return v;
  }
  if (key === 'cake') {
    const v = new THREE.Vector3();
    propsRig.cakeGroup.getWorldPosition(v);
    v.y += 0.85;
    return v;
  }
  if (key === 'ball') {
    const v = new THREE.Vector3();
    propsRig.ballMesh.getWorldPosition(v);
    return v;
  }
  if (key === 'cart') {
    const v = new THREE.Vector3();
    propsRig.cartGroup.getWorldPosition(v);
    v.y += 0.6;
    return v;
  }
  if (key === 'train') {
    const v = new THREE.Vector3();
    propsRig.trainCars[0].group.getWorldPosition(v);
    v.y += 0.7;
    return v;
  }
  if (key === 'kite') {
    const v = new THREE.Vector3();
    propsRig.kiteGroup.getWorldPosition(v);
    return v;
  }
  const anchor = PROP_ANCHORS[key];
  return anchor ? new THREE.Vector3(anchor.x, anchor.y, anchor.z) : null;
}

function resolveShotFrame(
  preset: CameraPresetId,
  targetId: CameraTargetId,
  dino: DinoActor | undefined,
  propsRig: PropsRig,
  friend?: DinoActor,
  objectKey?: PropKey
): { pos: THREE.Vector3; target: THREE.Vector3 } {
  const effectiveTarget: CameraTargetId =
    targetId === 'auto'
      ? preset === 'vila-aberta'
        ? 'vila'
        : preset === 'geral-parque'
        ? 'parque'
        : preset === 'casa-porta' || preset === 'casa-protagonista' || preset === 'foco-dino' || preset === 'close-protagonista' || preset === 'seguindo-personagem'
        ? 'dino'
        : preset === 'lago-ponte'
        ? 'lago'
        : preset === 'palco-festa'
        ? 'palco'
        : preset === 'rua-carrinho'
        ? 'carrinho'
        : objectKey === 'gift'
        ? 'presente'
        : objectKey === 'cake'
        ? 'bolo'
        : objectKey === 'ball'
        ? 'bola'
        : 'dino'
      : targetId;

  const target = new THREE.Vector3(0, 1.0, 0);
  if (effectiveTarget === 'vila') {
    target.set(0, 1.0, 0);
  } else if (effectiveTarget === 'parque') {
    target.set(0, 1.3, -0.4);
  } else if (effectiveTarget === 'lago') {
    target.set(-4.2, 0.55, 2.2);
  } else if (effectiveTarget === 'palco') {
    target.set(0, 1.45, 5.8);
  } else if (effectiveTarget === 'fonte') {
    target.set(4.4, 0.85, 2.0);
  } else if (effectiveTarget === 'sorvete') {
    target.copy(propsRig.iceCreamStandPos).add(new THREE.Vector3(0, 1.1, 0));
  } else if (effectiveTarget === 'presente') {
    const p = getPropWorldPos('gift', propsRig);
    if (p) target.copy(p);
  } else if (effectiveTarget === 'bolo') {
    const p = getPropWorldPos('cake', propsRig);
    if (p) target.copy(p);
  } else if (effectiveTarget === 'bola') {
    const p = getPropWorldPos('ball', propsRig);
    if (p) target.copy(p);
  } else if (effectiveTarget === 'baloes') {
    target.set(2.6, 2.8, 4.2);
  } else if (effectiveTarget === 'pipa') {
    const p = getPropWorldPos('kite', propsRig);
    if (p) target.copy(p);
  } else if (effectiveTarget === 'carrinho') {
    propsRig.cartGroup.getWorldPosition(target);
    target.y += 0.7;
  } else if (effectiveTarget === 'trem') {
    propsRig.trainCars[0].group.getWorldPosition(target);
    target.y += 0.75;
  } else if (effectiveTarget === 'dino' && dino) {
    target.set(dino.currentX, dino.currentY + 1.0, dino.currentZ);
  }

  const pos = new THREE.Vector3(0, 15.5, 25.5);

  switch (preset) {
    case 'vila-aberta':
      pos.set(0, 26, 36);
      break;
    case 'geral-parque':
      pos.set(0, 11.2, 14.5);
      break;
    case 'casa-porta':
    case 'casa-protagonista': {
      const idx = dino?.index ?? 0;
      const h = getHousePosition(idx);
      const len = Math.hypot(h.x, h.z) || 1;
      const ux = h.x / len;
      const uz = h.z / len;
      pos.set(h.x - ux * 6.4, 2.9, h.z - uz * 6.4);
      target.set(h.x - ux * 0.8, 1.3, h.z - uz * 0.8);
      break;
    }
    case 'lago-ponte':
      pos.set(-9.4, 5.0, 7.2);
      break;
    case 'brinquedos':
      pos.set(0.4, 7.6, 4.2);
      target.set(-0.6, 1.0, -3.7);
      break;
    case 'palco-festa':
      pos.set(0, 4.0, 12.2);
      break;
    case 'rua-carrinho': {
      const tx = target.x;
      const tz = target.z;
      const len = Math.hypot(tx, tz) || 1;
      const ux = tx / len;
      const uz = tz / len;
      pos.set(tx + ux * 6.2, 3.0, tz + uz * 6.2);
      break;
    }
    case 'foco-dino':
    case 'close-protagonista': {
      const dx = dino ? dino.currentX : target.x;
      const dz = dino ? dino.currentZ : target.z;
      const dy = dino ? dino.currentY + 1.05 : target.y;
      target.set(dx, dy, dz);
      // Keep camera cleanly facing the dino front-quarter so expression reads big (55–85% height)
      pos.set(dx + 1.6, dy + 1.15, dz + 3.6);
      break;
    }
    case 'medio-protagonista': {
      const obj = getPropWorldPos(objectKey, propsRig) ?? target.clone();
      if (dino) {
        target.set(
          (dino.currentX + obj.x) * 0.5,
          Math.max(dino.currentY + 0.9, obj.y),
          (dino.currentZ + obj.z) * 0.5
        );
      }
      pos.set(target.x + 2.4, target.y + 2.2, target.z + 5.6);
      break;
    }
    case 'close-encontro': {
      if (dino && friend) {
        target.set(
          (dino.currentX + friend.currentX) * 0.5,
          (dino.currentY + friend.currentY) * 0.5 + 1.0,
          (dino.currentZ + friend.currentZ) * 0.5
        );
      }
      pos.set(target.x + 1.5, target.y + 1.4, target.z + 5.2);
      break;
    }
    case 'detalhe-objeto': {
      const obj = getPropWorldPos(objectKey, propsRig);
      if (obj) target.copy(obj);
      pos.set(target.x + 1.8, target.y + 1.55, target.z + 4.35);
      break;
    }
    case 'mao-objeto': {
      const obj = getPropWorldPos(objectKey, propsRig);
      if (obj) target.copy(obj);
      pos.set(target.x + 1.1, target.y + 1.05, target.z + 3.35);
      break;
    }
    case 'grupo-acao':
    case 'reacao-grupo': {
      const obj = getPropWorldPos(objectKey, propsRig);
      if (obj) target.lerp(obj, 0.45);
      pos.set(target.x + 0.6, target.y + 3.2, target.z + 8.0);
      break;
    }
    case 'seguindo-personagem': {
      if (dino) target.set(dino.currentX, dino.currentY + 1.0, dino.currentZ);
      pos.set(target.x + 2.4, target.y + 2.1, target.z + 5.2);
      break;
    }
    case 'seguindo-objeto': {
      const obj = getPropWorldPos(objectKey, propsRig);
      if (obj) target.copy(obj);
      pos.set(target.x + 2.2, target.y + 2.1, target.z + 5.4);
      break;
    }
    case 'detalhe-lugar': {
      pos.set(target.x - 4.4, target.y + 3.6, target.z + 5.8);
      break;
    }
  }

  return { pos, target };
}

export const VillageViewport = forwardRef<StudioController, VillageViewportProps>(
  function VillageViewport(
    {
      selectedDinoId,
      dinoStates,
      mood,
      partyLights,
      cartConfig,
      trainRunning,
      visibleProps,
      objectStates,
      directorFriendId,
      directorObjectKey,
      onSelectDino,
    },
    ref
  ) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const [contextLost, setContextLost] = useState(false);

    // Keep latest props in refs so the WebGL loop never tears down
    const selectedDinoRef = useRef<DinoId>(selectedDinoId);
    const dinoStatesRef = useRef(dinoStates);
    const moodRef = useRef<LightingMood>(mood);
    const partyLightsRef = useRef<boolean>(partyLights);
    const cartConfigRef = useRef<CartConfig>(cartConfig);
    const trainRunningRef = useRef<boolean>(trainRunning);
    const visiblePropsRef = useRef<PropVisibilityMap>(visibleProps);
    const objectStatesRef = useRef<Partial<Record<PropKey, ObjectStateId>>>(objectStates ?? {});
    const directorFriendRef = useRef<DinoId | undefined>(directorFriendId);
    const directorObjectRef = useRef<PropKey | undefined>(directorObjectKey);
    const onSelectDinoRef = useRef(onSelectDino);

    selectedDinoRef.current = selectedDinoId;
    dinoStatesRef.current = dinoStates;
    moodRef.current = mood;
    partyLightsRef.current = partyLights;
    cartConfigRef.current = cartConfig;
    trainRunningRef.current = trainRunning;
    visiblePropsRef.current = visibleProps;
    objectStatesRef.current = objectStates ?? {};
    directorFriendRef.current = directorFriendId;
    directorObjectRef.current = directorObjectKey;
    onSelectDinoRef.current = onSelectDino;

    const runtimeRef = useRef<{
      renderer: THREE.WebGLRenderer;
      scene: THREE.Scene;
      camera: THREE.PerspectiveCamera;
      controls: OrbitControls;
      actors: DinoActor[];
      parkRig: ParkRig;
      propsRig: PropsRig;
      cameraSpec: ActiveCameraSpec;
      compositeCanvas: HTMLCanvasElement;
      compositeCtx: CanvasRenderingContext2D | null;
    } | null>(null);

    const drawCompositeFrame = () => {
      const rt = runtimeRef.current;
      if (!rt || !rt.compositeCtx) return;
      const glCanvas = rt.renderer.domElement;
      if (rt.compositeCanvas.width !== glCanvas.width || rt.compositeCanvas.height !== glCanvas.height) {
        rt.compositeCanvas.width = glCanvas.width;
        rt.compositeCanvas.height = glCanvas.height;
      }
      // Apply extra saturation ONLY on the recording/export composition canvas, NEVER CSS!
      rt.compositeCtx.save();
      rt.compositeCtx.filter = 'saturate(1.28) contrast(1.06)';
      rt.compositeCtx.drawImage(glCanvas, 0, 0, rt.compositeCanvas.width, rt.compositeCanvas.height);
      rt.compositeCtx.restore();
    };

    useImperativeHandle(ref, () => ({
      applyCameraSpec({
        preset,
        target = 'auto',
        motion = 'estatico',
        hardCut = false,
        durationSec = 6,
        dinoId,
        friendId,
        objectKey,
      }) {
        const rt = runtimeRef.current;
        if (!rt) return;
        const focusId = dinoId ?? selectedDinoRef.current;
        const dino = rt.actors.find((a) => a.id === focusId);
        const friend = friendId ? rt.actors.find((a) => a.id === friendId) : undefined;
        const frame = resolveShotFrame(
          preset,
          target,
          dino,
          rt.propsRig,
          friend,
          objectKey ?? directorObjectRef.current
        );

        rt.cameraSpec = {
          preset,
          target,
          motion,
          durationSec: Math.max(1.5, durationSec),
          elapsedSec: 0,
          dinoId: focusId,
          friendId,
          objectKey: objectKey ?? directorObjectRef.current,
          baseOffset: frame.pos.clone().sub(frame.target),
          baseTarget: frame.target.clone(),
          active: true,
          hardCutPending: hardCut || motion === 'corte',
        };
      },
      triggerBounce(dinoId: DinoId) {
        const rt = runtimeRef.current;
        if (!rt) return;
        const actor = rt.actors.find((a) => a.id === dinoId);
        if (actor) {
          actor.excite = 1;
          soundEngine.playBounce(actor.index % 6);
        }
      },
      playFoley(sound: FoleySoundId) {
        if (sound === 'buzina' && runtimeRef.current) {
          runtimeRef.current.propsRig.cartHonkBounce = 1;
        }
        soundEngine.playFoley(sound);
      },
      honkCart() {
        const rt = runtimeRef.current;
        if (!rt) return;
        rt.propsRig.cartHonkBounce = 1;
        soundEngine.playHorn();
      },
      tootTrain() {
        soundEngine.playTrainToot();
      },
      captureScreenshot() {
        const rt = runtimeRef.current;
        if (!rt) return null;
        rt.renderer.render(rt.scene, rt.camera);
        drawCompositeFrame();
        return rt.compositeCanvas.toDataURL('image/png');
      },
      getCompositeStream(fps = 30) {
        const rt = runtimeRef.current;
        if (!rt || typeof rt.compositeCanvas.captureStream !== 'function') return null;
        drawCompositeFrame();
        return rt.compositeCanvas.captureStream(fps);
      },
    }));

    // Assign named-waypoint / episode mark navigation paths whenever dinoStates updates (never teleports!)
    useEffect(() => {
      const rt = runtimeRef.current;
      if (!rt) return;
      const protagIdx =
        rt.actors.find((a) => a.id === selectedDinoRef.current)?.index ?? 0;

      for (const actor of rt.actors) {
        const cmd = dinoStates[actor.id];
        if (!cmd) continue;
        if (actor.action !== cmd.action) {
          actor.action = cmd.action;
          actor.actionTimer = 0;
        }
        actor.emotion = cmd.emocao ?? 'neutro';
        actor.lookTarget = cmd.olharPara ?? null;
        actor.actionDelaySec = cmd.atrasoSeg ?? 0;

        if (cmd.marca) {
          assignActorMark(actor, cmd.marca, protagIdx, directorObjectRef.current);
          const pose = getEpisodeMarkPose(
            cmd.marca,
            actor.index,
            protagIdx,
            directorObjectRef.current
          );
          actor.targetRotY = pose.rotY;
        } else if (actor.location !== cmd.location) {
          assignActorLocation(actor, cmd.location);
        }
      }
    }, [dinoStates, directorObjectKey]);

    // Show/hide stowed park, transport, party & street groups instantly without rebuilding geometry
    useEffect(() => {
      const rt = runtimeRef.current;
      if (!rt) return;
      (Object.entries(rt.parkRig.toggleGroups) as Array<[PropKey, THREE.Group | undefined]>).forEach(
        ([key, grp]) => {
          if (grp) grp.visible = Boolean(visibleProps[key]);
        }
      );
      (Object.entries(rt.propsRig.toggleGroups) as Array<[PropKey, THREE.Group | undefined]>).forEach(
        ([key, grp]) => {
          if (grp) grp.visible = Boolean(visibleProps[key]);
        }
      );
    }, [visibleProps]);

    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      const isSoftwareGl = (() => {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      })();

      const renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: true,
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      // Slightly crisper ACES exposure for vivid, kid-friendly crochet colors
      renderer.toneMappingExposure = 1.12;
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      const canvas = renderer.domElement;
      canvas.style.display = 'block';
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      canvas.style.cursor = 'grab';
      canvas.style.touchAction = 'none';
      container.appendChild(canvas);

      // Explicit maximum anisotropy for yarn, road, meadow, wood, and sign legibility
      setTextureAnisotropy(renderer.capabilities.getMaxAnisotropy());

      // Offscreen composition canvas solely for recording/PNG capture saturation boost
      const compositeCanvas = document.createElement('canvas');
      compositeCanvas.width = 1280;
      compositeCanvas.height = 720;
      const compositeCtx = compositeCanvas.getContext('2d');

      const scene = new THREE.Scene();
      scene.fog = new THREE.FogExp2(0x523b29, 0.008);

      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      scene.environment = pmremGenerator.fromScene(roomEnv, 0.04).texture;
      roomEnv.dispose();
      pmremGenerator.dispose();

      const camera = new THREE.PerspectiveCamera(
        38,
        Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
        0.2,
        150
      );
      camera.position.set(0, 26, 36);

      const hemi = new THREE.HemisphereLight(0xfff1dc, 0x6f5137, 1.48);
      scene.add(hemi);

      const sun = new THREE.DirectionalLight(0xffdfa8, 2.75);
      sun.position.set(-14, 22, 16);
      sun.castShadow = !isSoftwareGl;
      sun.shadow.mapSize.set(2048, 2048);
      sun.shadow.camera.left = -24;
      sun.shadow.camera.right = 24;
      sun.shadow.camera.top = 24;
      sun.shadow.camera.bottom = -24;
      sun.shadow.camera.near = 2;
      sun.shadow.camera.far = 68;
      sun.shadow.bias = -0.0005;
      sun.shadow.normalBias = 0.025;
      sun.shadow.radius = 2.5;
      scene.add(sun);

      const rim = new THREE.DirectionalLight(0xc2dcff, 0.65);
      rim.position.set(16, 10, -18);
      scene.add(rim);

      const villageRig: VillageRig = createVillage(scene);
      const parkRig: ParkRig = createCentralPark(scene);
      const propsRig: PropsRig = createVillageProps(scene);
      const actors: DinoActor[] = createAllDinosaurs(scene);

      // Sync initial visibility of stowed groups on mount
      (Object.entries(parkRig.toggleGroups) as Array<[PropKey, THREE.Group | undefined]>).forEach(
        ([key, grp]) => {
          if (grp) grp.visible = Boolean(visiblePropsRef.current[key]);
        }
      );
      (Object.entries(propsRig.toggleGroups) as Array<[PropKey, THREE.Group | undefined]>).forEach(
        ([key, grp]) => {
          if (grp) grp.visible = Boolean(visiblePropsRef.current[key]);
        }
      );

      // Initialize starting positions directly on mount only (never teleport during playback)
      for (const actor of actors) {
        const cmd = dinoStatesRef.current[actor.id];
        if (cmd) {
          actor.action = cmd.action;
          actor.location = cmd.location;
          const pose = getLocationPose(actor.index, cmd.location);
          actor.targetX = actor.currentX = pose.x;
          actor.targetY = actor.currentY = pose.y;
          actor.targetZ = actor.currentZ = pose.z;
          actor.targetRotY = actor.currentRotY = pose.rotY;
          actor.group.position.set(pose.x, pose.y, pose.z);
          actor.group.rotation.y = pose.rotY;
        }
      }

      const controls = new OrbitControls(camera, canvas);
      controls.target.set(0, 1.0, 0);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.07;
      controls.minPolarAngle = 0.22;
      controls.maxPolarAngle = 1.46;
      controls.minDistance = 4.2;
      controls.maxDistance = 54;

      const initFrame = resolveShotFrame(
        'vila-aberta',
        'dino',
        actors[0],
        propsRig
      );

      const rt = {
        renderer,
        scene,
        camera,
        controls,
        actors,
        parkRig,
        propsRig,
        compositeCanvas,
        compositeCtx,
        cameraSpec: {
          preset: 'vila-aberta',
          target: 'dino',
          motion: 'descer',
          durationSec: 7,
          elapsedSec: 0,
          dinoId: 'tiranossauro',
          baseOffset: initFrame.pos.clone().sub(initFrame.target),
          baseTarget: initFrame.target.clone(),
          active: true,
          hardCutPending: false,
        } as ActiveCameraSpec,
      };
      runtimeRef.current = rt;

      const onControlStart = () => {
        rt.cameraSpec.active = false;
      };
      controls.addEventListener('start', onControlStart);

      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }

      const handleResize = () => {
        const w = Math.max(1, container.clientWidth);
        const h = Math.max(1, container.clientHeight);
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      };
      handleResize();
      window.addEventListener('resize', handleResize);

      // Raycasting for picking dinosaurs or houses
      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();
      let downAt: [number, number] | null = null;
      let lastHoverCheck = 0;

      const pickTarget = (ev: PointerEvent): DinoId | null => {
        const rect = canvas.getBoundingClientRect();
        pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);

        const dinoHits = raycaster.intersectObjects(
          actors.map((a) => a.group),
          true
        );
        if (dinoHits.length > 0) {
          const hitId = dinoHits[0].object.userData.dinoId as DinoId | undefined;
          if (hitId) return hitId;
        }

        const houseHits = raycaster.intersectObjects(
          Array.from(villageRig.houseGroups.values()),
          true
        );
        if (houseHits.length > 0) {
          const hitHouseId = houseHits[0].object.userData.houseDinoId as DinoId | undefined;
          if (hitHouseId) return hitHouseId;
        }
        return null;
      };

      const onPointerDown = (ev: PointerEvent) => {
        downAt = [ev.clientX, ev.clientY];
        canvas.style.cursor = 'grabbing';
      };

      const onPointerUp = (ev: PointerEvent) => {
        canvas.style.cursor = 'grab';
        if (!downAt) return;
        const moved = Math.hypot(ev.clientX - downAt[0], ev.clientY - downAt[1]);
        downAt = null;
        if (moved > 6) return;

        const picked = pickTarget(ev);
        if (picked) {
          const actor = actors.find((a) => a.id === picked);
          if (actor) {
            actor.excite = 1;
            soundEngine.playBounce(actor.index % 6);
          }
          onSelectDinoRef.current(picked);
        }
      };

      const onPointerMove = (ev: PointerEvent) => {
        if (ev.buttons) return;
        const now = performance.now();
        if (now - lastHoverCheck < 55) return;
        lastHoverCheck = now;
        const hovered = pickTarget(ev);
        canvas.style.cursor = hovered ? 'pointer' : 'grab';
      };

      const onContextLost = (ev: Event) => {
        ev.preventDefault();
        setContextLost(true);
      };
      const onContextRestored = () => {
        setContextLost(false);
      };

      canvas.addEventListener('pointerdown', onPointerDown);
      canvas.addEventListener('pointerup', onPointerUp);
      canvas.addEventListener('pointermove', onPointerMove);
      canvas.addEventListener('webglcontextlost', onContextLost);
      canvas.addEventListener('webglcontextrestored', onContextRestored);

      const clock = new THREE.Clock();
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      let frameId = 0;
      let disposed = false;

      const afterDraw = (cb: () => void) => {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (!gl.fenceSync) {
          frameId = window.setTimeout(cb, 80);
          return;
        }
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      };

      const sunTargetColor = new THREE.Color();
      const hemiSkyTarget = new THREE.Color();

      const tick = () => {
        if (disposed) return;
        const dt = Math.min(clock.getDelta(), 0.05);
        const t = clock.elapsedTime;

        const activeMood = moodRef.current;
        let targetSunInt = 2.75;
        let targetHemiInt = 1.48;
        let targetLampGlow = 0.45;

        if (activeMood === 'golden') {
          sunTargetColor.setHex(0xffb56b);
          hemiSkyTarget.setHex(0xffe1b5);
          targetSunInt = 2.5;
          targetHemiInt = 1.2;
          targetLampGlow = 1.05;
        } else if (activeMood === 'party') {
          sunTargetColor.setHex(0x9fb8ff);
          hemiSkyTarget.setHex(0xb8c5ff);
          targetSunInt = 1.2;
          targetHemiInt = 0.88;
          targetLampGlow = 1.75;
        } else {
          sunTargetColor.setHex(0xffdfa8);
          hemiSkyTarget.setHex(0xfff1dc);
        }

        const lightAlpha = 1 - Math.exp(-3.5 * dt);
        sun.color.lerp(sunTargetColor, lightAlpha);
        hemi.color.lerp(hemiSkyTarget, lightAlpha);
        sun.intensity = THREE.MathUtils.lerp(sun.intensity, targetSunInt, lightAlpha);
        hemi.intensity = THREE.MathUtils.lerp(hemi.intensity, targetHemiInt, lightAlpha);

        for (const b of villageRig.lampBulbs) {
          b.emissiveIntensity = THREE.MathUtils.lerp(b.emissiveIntensity, targetLampGlow, lightAlpha);
        }
        for (const w of villageRig.houseWindowMats) {
          w.emissiveIntensity = THREE.MathUtils.lerp(
            w.emissiveIntensity,
            activeMood === 'party' ? 1.2 : activeMood === 'golden' ? 0.75 : 0.35,
            lightAlpha
          );
        }
        for (const tl of parkRig.treeLanternMats) {
          tl.emissiveIntensity = THREE.MathUtils.lerp(
            tl.emissiveIntensity,
            activeMood === 'party' ? 1.4 : 0.5,
            lightAlpha
          );
        }

        // Update all 16 village/transport/party props BEFORE actors so anchors stay exact
        const cartCfg = cartConfigRef.current;
        const cartVisible = Boolean(visiblePropsRef.current.cart);
        const trainVisible = Boolean(visiblePropsRef.current.train);
        const stageVisible = Boolean(visiblePropsRef.current.stage);

        updatePropsAnimations(propsRig, dt, t, {
          cartMoving: cartVisible && cartCfg.moving,
          cartHeadlights: cartVisible && cartCfg.headlights,
          trainRunning: trainVisible && trainRunningRef.current,
          mood: activeMood,
          reduceMotion,
          objectStates: objectStatesRef.current,
        });

        // Build live gaze context so every dino looks at the named target naturally
        const friendActor = directorFriendRef.current
          ? actors.find((a) => a.id === directorFriendRef.current)
          : undefined;
        const mainObjPos = getPropWorldPos(directorObjectRef.current, propsRig) ?? undefined;
        const getAnchorPos = (target: LookTargetId): THREE.Vector3 | null => {
          if (target === 'presente') return getPropWorldPos('gift', propsRig);
          if (target === 'bolo') return getPropWorldPos('cake', propsRig);
          if (target === 'bola') return getPropWorldPos('ball', propsRig);
          if (target === 'trem') return getPropWorldPos('train', propsRig);
          if (target === 'carrinho') return getPropWorldPos('cart', propsRig);
          if (target === 'palco') return new THREE.Vector3(0, 1.1, 5.8);
          if (target === 'lago') return new THREE.Vector3(-4.4, 0.3, 2.2);
          if (target === 'fonte') return new THREE.Vector3(4.4, 0.85, 2.0);
          return null;
        };

        // Update dinosaurs with living idle, blinking, directed gaze & full acting library
        updateDinoActors(
          actors,
          dt,
          t,
          selectedDinoRef.current,
          reduceMotion,
          {
            mode: cartVisible ? cartCfg.mode : 'off',
            driverId: cartCfg.driverId,
            seatAnchor: propsRig.cartSeatAnchor,
            pushAnchor: propsRig.cartPushAnchor,
            cartYaw: propsRig.cartGroup.rotation.y,
          },
          {
            cameraPos: camera.position,
            friendPos: friendActor
              ? new THREE.Vector3(friendActor.currentX, friendActor.currentY + 1.1, friendActor.currentZ)
              : undefined,
            objectPos: mainObjPos,
            getAnchorPos,
          }
        );

        updateParkAnimations(parkRig, t, stageVisible && partyLightsRef.current, reduceMotion);

        // Declarative Director camera choreography with live tracking + full motion library
        const spec = rt.cameraSpec;
        if (spec.active) {
          spec.elapsedSec += dt;
          const u = THREE.MathUtils.clamp(spec.elapsedSec / Math.max(0.5, spec.durationSec), 0, 1);
          const ease = u * u * (3 - 2 * u);

          const focusActor = spec.dinoId
            ? actors.find((a) => a.id === spec.dinoId)
            : actors.find((a) => a.id === selectedDinoRef.current);
          const specFriend = spec.friendId
            ? actors.find((a) => a.id === spec.friendId)
            : undefined;

          if (spec.target === 'carrinho' || (spec.target === 'auto' && spec.preset === 'rua-carrinho')) {
            propsRig.cartGroup.getWorldPosition(_tmpTarget);
            _tmpTarget.y += 0.7;
          } else if (spec.target === 'trem') {
            propsRig.trainCars[0].group.getWorldPosition(_tmpTarget);
            _tmpTarget.y += 0.75;
          } else if (spec.target === 'bola' || (spec.preset === 'seguindo-objeto' && spec.objectKey === 'ball')) {
            propsRig.ballMesh.getWorldPosition(_tmpTarget);
          } else if (spec.target === 'presente') {
            propsRig.giftGroup.getWorldPosition(_tmpTarget);
            _tmpTarget.y += 0.72;
          } else if (spec.target === 'bolo') {
            propsRig.cakeGroup.getWorldPosition(_tmpTarget);
            _tmpTarget.y += 0.85;
          } else if (spec.preset === 'close-encontro' && focusActor && specFriend) {
            _tmpTarget.set(
              (focusActor.currentX + specFriend.currentX) * 0.5,
              (focusActor.currentY + specFriend.currentY) * 0.5 + 1.0,
              (focusActor.currentZ + specFriend.currentZ) * 0.5
            );
          } else if (
            (spec.target === 'dino' || spec.preset === 'seguindo-personagem' || spec.preset === 'close-protagonista') &&
            focusActor
          ) {
            _tmpTarget.set(focusActor.currentX, focusActor.currentY + 1.0, focusActor.currentZ);
          } else {
            _tmpTarget.copy(spec.baseTarget);
          }

          _tmpPos.copy(spec.baseOffset);
          if (spec.motion === 'subir') {
            _tmpPos.set(
              spec.baseOffset.x * THREE.MathUtils.lerp(0.32, 1.05, ease),
              THREE.MathUtils.lerp(5.2, Math.max(27, spec.baseOffset.y), ease),
              spec.baseOffset.z * THREE.MathUtils.lerp(0.38, 1.08, ease)
            );
            if (spec.preset === 'vila-aberta') {
              _camGoalTarget.set(0, THREE.MathUtils.lerp(1.4, 1.0, ease), THREE.MathUtils.lerp(5.8, 0, ease));
            } else {
              _camGoalTarget.copy(_tmpTarget);
            }
          } else if (spec.motion === 'descer') {
            _tmpPos.set(
              spec.baseOffset.x * THREE.MathUtils.lerp(1.06, 0.34, ease),
              THREE.MathUtils.lerp(Math.max(27, spec.baseOffset.y), 4.6, ease),
              spec.baseOffset.z * THREE.MathUtils.lerp(1.08, 0.38, ease)
            );
            _camGoalTarget.copy(_tmpTarget);
          } else if (spec.motion === 'orbitar' || spec.motion === 'orbita-curta') {
            const sweep = spec.motion === 'orbita-curta' ? 0.38 : 0.9;
            const ang = (ease - 0.5) * sweep;
            const c = Math.cos(ang);
            const s = Math.sin(ang);
            const ox = spec.baseOffset.x;
            const oz = spec.baseOffset.z;
            _tmpPos.set(ox * c - oz * s, spec.baseOffset.y, ox * s + oz * c);
            _camGoalTarget.copy(_tmpTarget);
          } else if (spec.motion === 'aproximar' || spec.motion === 'aproxima') {
            const k = THREE.MathUtils.lerp(1.16, 0.78, ease);
            _tmpPos.multiplyScalar(k);
            _camGoalTarget.copy(_tmpTarget);
          } else if (spec.motion === 'empurra-rapido') {
            const punch = Math.min(1, spec.elapsedSec / 0.6);
            const pe = 1 - (1 - punch) * (1 - punch);
            _tmpPos.multiplyScalar(THREE.MathUtils.lerp(1.22, 0.74, pe));
            _camGoalTarget.copy(_tmpTarget);
          } else if (spec.motion === 'afastar' || spec.motion === 'afasta') {
            const k = THREE.MathUtils.lerp(0.76, 1.24, ease);
            _tmpPos.multiplyScalar(k);
            _camGoalTarget.copy(_tmpTarget);
          } else if (spec.motion === 'pan') {
            _camGoalTarget.copy(_tmpTarget);
            _camGoalTarget.x += THREE.MathUtils.lerp(-1.1, 0.6, ease);
          } else if (spec.motion === 'tilt') {
            _camGoalTarget.copy(_tmpTarget);
            _camGoalTarget.y += THREE.MathUtils.lerp(-0.4, 0.75, ease);
          } else if (spec.motion === 'parado-vivo') {
            // Subtle breathing drift so even a locked frame stays warm & alive
            _tmpPos.y += Math.sin(t * 1.1) * 0.06;
            _camGoalTarget.copy(_tmpTarget);
          } else {
            _camGoalTarget.copy(_tmpTarget);
          }

          _camGoalPos.copy(_camGoalTarget).add(_tmpPos);

          if (spec.hardCutPending) {
            camera.position.copy(_camGoalPos);
            controls.target.copy(_camGoalTarget);
            spec.hardCutPending = false;
          } else {
            camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoalPos.x, 4.6, dt);
            camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoalPos.y, 4.6, dt);
            camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoalPos.z, 4.6, dt);
            controls.target.x = THREE.MathUtils.damp(controls.target.x, _camGoalTarget.x, 5.2, dt);
            controls.target.y = THREE.MathUtils.damp(controls.target.y, _camGoalTarget.y, 5.2, dt);
            controls.target.z = THREE.MathUtils.damp(controls.target.z, _camGoalTarget.z, 5.2, dt);
          }
        }

        controls.update();
        renderer.render(scene, camera);

        // Keep offscreen recording composition canvas fresh for active MediaRecorder streams
        drawCompositeFrame();

        if (isSoftwareGl) {
          afterDraw(tick);
        } else {
          frameId = requestAnimationFrame(tick);
        }
      };

      tick();

      return () => {
        disposed = true;
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        window.removeEventListener('resize', handleResize);
        controls.removeEventListener('start', onControlStart);
        canvas.removeEventListener('pointerdown', onPointerDown);
        canvas.removeEventListener('pointerup', onPointerUp);
        canvas.removeEventListener('pointermove', onPointerMove);
        canvas.removeEventListener('webglcontextlost', onContextLost);
        canvas.removeEventListener('webglcontextrestored', onContextRestored);
        controls.dispose();
        renderer.dispose();
        if (canvas.parentNode === container) {
          container.removeChild(canvas);
        }
        runtimeRef.current = null;
      };
    }, []);

    return (
      <div className="relative h-full w-full select-none">
        <div ref={mountRef} className="h-full w-full" aria-label="Cenário 3D da Vila Crochê" />
        {contextLost && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#2b1e15]/90 p-6 text-center text-[#fbf3e4]">
            <div className="max-w-sm rounded-xl border border-[#e7cf9e]/20 bg-[#3a281c] p-6">
              <p className="font-display text-lg font-semibold">Contexto 3D pausado</p>
              <p className="mt-2 text-sm text-[#dec7a6]">
                Aguardando restauração gráfica do navegador para retomar a Vila Crochê.
              </p>
            </div>
          </div>
        )}
      </div>
    );
  }
);
