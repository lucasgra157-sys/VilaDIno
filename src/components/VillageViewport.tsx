import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { getLocationPose } from '../data/dinosaurs';
import { createAllDinosaurs, DinoActor, updateDinoActors } from '../three/dinosaurs';
import { setTextureAnisotropy } from '../three/materials';
import { createCentralPark, ParkRig, updateParkAnimations } from '../three/park';
import { soundEngine } from '../three/sound';
import { createVillage, VillageRig } from '../three/village';
import {
  CameraPresetId,
  DinoId,
  DinoRuntimeCommand,
  LightingMood,
  StudioController,
} from '../types/studio';

interface VillageViewportProps {
  selectedDinoId: DinoId;
  dinoStates: Record<DinoId, DinoRuntimeCommand>;
  mood: LightingMood;
  partyLights: boolean;
  onSelectDino: (id: DinoId) => void;
}

const _desiredCamPos = new THREE.Vector3();
const _desiredTarget = new THREE.Vector3();

function getCameraCoordinates(
  preset: CameraPresetId,
  dino?: DinoActor
): { pos: [number, number, number]; target: [number, number, number] } {
  switch (preset) {
    case 'table':
      return { pos: [0, 24, 34], target: [0, 0.5, 0] };
    case 'village':
      return { pos: [0, 21, 22], target: [0, 0.8, 0] };
    case 'park':
      return { pos: [0, 10.5, 13.5], target: [0, 1.2, -0.5] };
    case 'pond':
      return { pos: [-9.2, 5.2, 7.6], target: [-4.4, 0.5, 2.2] };
    case 'playground':
      return { pos: [0.5, 6.8, 2.6], target: [0, 1.0, -3.8] };
    case 'stage':
      return { pos: [0, 4.4, 12.6], target: [0, 1.4, 5.6] };
    case 'focus-dino':
      if (dino) {
        const dx = dino.currentX;
        const dz = dino.currentZ;
        const dy = dino.currentY;
        const len = Math.hypot(dx, dz) || 1;
        const ux = dx / len;
        const uz = dz / len;
        return {
          pos: [dx - ux * 4.6 + 1.8, dy + 3.2, dz - uz * 4.6 + 3.8],
          target: [dx, dy + 1.0, dz],
        };
      }
      return { pos: [0, 14, 24], target: [0, 1.0, 1.0] };
    case 'overview':
    default:
      return { pos: [0, 15.5, 25.5], target: [0, 1.1, 0.8] };
  }
}

export const VillageViewport = forwardRef<StudioController, VillageViewportProps>(
  function VillageViewport({ selectedDinoId, dinoStates, mood, partyLights, onSelectDino }, ref) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const [contextLost, setContextLost] = useState(false);

    // Keep latest props in refs so the WebGL loop never restarts on state updates
    const selectedDinoRef = useRef<DinoId>(selectedDinoId);
    const dinoStatesRef = useRef(dinoStates);
    const moodRef = useRef<LightingMood>(mood);
    const partyLightsRef = useRef<boolean>(partyLights);
    const onSelectDinoRef = useRef(onSelectDino);

    selectedDinoRef.current = selectedDinoId;
    dinoStatesRef.current = dinoStates;
    moodRef.current = mood;
    partyLightsRef.current = partyLights;
    onSelectDinoRef.current = onSelectDino;

    const runtimeRef = useRef<{
      renderer: THREE.WebGLRenderer;
      scene: THREE.Scene;
      camera: THREE.PerspectiveCamera;
      controls: OrbitControls;
      actors: DinoActor[];
      cameraTransitionActive: boolean;
    } | null>(null);

    useImperativeHandle(ref, () => ({
      focusCamera(preset: CameraPresetId, dinoId?: DinoId) {
        const rt = runtimeRef.current;
        if (!rt) return;
        const targetDino = dinoId ? rt.actors.find((a) => a.id === dinoId) : undefined;
        const coords = getCameraCoordinates(preset, targetDino);
        _desiredCamPos.set(...coords.pos);
        _desiredTarget.set(...coords.target);
        rt.cameraTransitionActive = true;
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
      captureScreenshot() {
        const rt = runtimeRef.current;
        if (!rt) return null;
        rt.renderer.render(rt.scene, rt.camera);
        return rt.renderer.domElement.toDataURL('image/png');
      },
      getCanvas() {
        return runtimeRef.current?.renderer.domElement ?? null;
      },
    }));

    // Sync actor target poses and actions whenever studio state updates
    useEffect(() => {
      const rt = runtimeRef.current;
      if (!rt) return;
      for (const actor of rt.actors) {
        const cmd = dinoStates[actor.id];
        if (!cmd) continue;
        actor.action = cmd.action;
        if (actor.location !== cmd.location) {
          actor.location = cmd.location;
          const pose = getLocationPose(actor.index, cmd.location);
          actor.targetX = pose.x;
          actor.targetY = pose.y;
          actor.targetZ = pose.z;
          actor.targetRotY = pose.rotY;
        }
      }
    }, [dinoStates]);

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
      renderer.toneMappingExposure = 1.02;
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

      setTextureAnisotropy(renderer.capabilities.getMaxAnisotropy());

      const scene = new THREE.Scene();
      scene.fog = new THREE.FogExp2(0x4f3827, 0.0085);

      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      scene.environment = pmremGenerator.fromScene(roomEnv, 0.04).texture;
      roomEnv.dispose();
      pmremGenerator.dispose();

      const camera = new THREE.PerspectiveCamera(
        38,
        Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
        0.2,
        140
      );
      camera.position.set(0, 15.5, 25.5);

      // Warm/Cool 3-point craft studio lighting
      const hemi = new THREE.HemisphereLight(0xfff1dc, 0x6f5137, 1.45);
      scene.add(hemi);

      const sun = new THREE.DirectionalLight(0xffdfa8, 2.75);
      sun.position.set(-14, 22, 16);
      sun.castShadow = !isSoftwareGl;
      sun.shadow.mapSize.set(2048, 2048);
      sun.shadow.camera.left = -23;
      sun.shadow.camera.right = 23;
      sun.shadow.camera.top = 23;
      sun.shadow.camera.bottom = -23;
      sun.shadow.camera.near = 2;
      sun.shadow.camera.far = 65;
      sun.shadow.bias = -0.0005;
      sun.shadow.normalBias = 0.025;
      sun.shadow.radius = 2.5;
      scene.add(sun);

      const rim = new THREE.DirectionalLight(0xc2dcff, 0.65);
      rim.position.set(16, 10, -18);
      scene.add(rim);

      const villageRig: VillageRig = createVillage(scene);
      const parkRig: ParkRig = createCentralPark(scene);
      const actors: DinoActor[] = createAllDinosaurs(scene);

      // Apply initial dino states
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
      controls.target.set(0, 1.1, 0.8);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.07;
      controls.minPolarAngle = 0.25;
      controls.maxPolarAngle = 1.45;
      controls.minDistance = 5;
      controls.maxDistance = 48;

      const rt = {
        renderer,
        scene,
        camera,
        controls,
        actors,
        cameraTransitionActive: false,
      };
      runtimeRef.current = rt;

      const onControlStart = () => {
        rt.cameraTransitionActive = false;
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

      // Raycasting for clicking dinosaurs or their houses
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

        const houseGroups = Array.from(villageRig.houseGroups.values());
        const houseHits = raycaster.intersectObjects(houseGroups, true);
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

        // Smooth lighting mood transition
        const activeMood = moodRef.current;
        let targetSunInt = 2.75;
        let targetHemiInt = 1.45;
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
          targetSunInt = 1.15;
          targetHemiInt = 0.85;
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

        // Smooth camera preset transition
        if (rt.cameraTransitionActive) {
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _desiredCamPos.x, 4.5, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _desiredCamPos.y, 4.5, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _desiredCamPos.z, 4.5, dt);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, _desiredTarget.x, 5.0, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, _desiredTarget.y, 5.0, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, _desiredTarget.z, 5.0, dt);

          if (
            camera.position.distanceTo(_desiredCamPos) < 0.08 &&
            controls.target.distanceTo(_desiredTarget) < 0.05
          ) {
            rt.cameraTransitionActive = false;
          }
        }

        updateDinoActors(actors, dt, t, selectedDinoRef.current, reduceMotion);
        updateParkAnimations(parkRig, t, partyLightsRef.current, reduceMotion);

        controls.update();
        renderer.render(scene, camera);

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
