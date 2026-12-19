import * as THREE from 'three';
import { DINOSAURS, getHousePosition, VILLAGE_RADII } from '../data/dinosaurs';
import { DinoPalette } from '../types/studio';
import {
  ell,
  makeBackdropTexture,
  makeMeadowMatTexture,
  makeSignTexture,
  makeTableWoodTexture,
  makeWoolRoadTexture,
  sh,
  woodMaterial,
  yarn,
} from './materials';

export interface VillageRig {
  lampBulbs: THREE.MeshStandardMaterial[];
  houseWindowMats: THREE.MeshStandardMaterial[];
  houseGroups: Map<string, THREE.Group>;
}

function buildCraftTableAndRoom(scene: THREE.Scene) {
  scene.background = makeBackdropTexture();

  const tableTex = makeTableWoodTexture();
  const tableMat = new THREE.MeshStandardMaterial({
    map: tableTex,
    roughness: 0.62,
    metalness: 0.02,
  });
  const trimWoodMat = woodMaterial('#5e3b20', 0.72);
  const legWoodMat = woodMaterial('#4a2d17', 0.76);

  const size = VILLAGE_RADII.tableHalfSize * 2; // 45 x 45

  // Main oak tabletop surface (y = -0.95 to 0)
  const tabletop = new THREE.Mesh(new THREE.BoxGeometry(size, 0.95, size), tableMat);
  tabletop.position.set(0, -0.475, 0);
  tabletop.receiveShadow = true;
  scene.add(tabletop);

  // Warm beveled edge apron under table
  const apron = new THREE.Mesh(new THREE.BoxGeometry(size - 1.2, 1.3, size - 1.2), trimWoodMat);
  apron.position.set(0, -1.6, 0);
  scene.add(apron);

  // 4 chunky turned wooden table legs
  const legGeo = new THREE.CylinderGeometry(1.15, 0.9, 14, 24);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const leg = new THREE.Mesh(legGeo, legWoodMat);
      leg.position.set(sx * (VILLAGE_RADII.tableHalfSize - 2.6), -8.5, sz * (VILLAGE_RADII.tableHalfSize - 2.6));
      scene.add(leg);
    }
  }

  // Room floor far below the table so camera never sees a raw void when orbiting low
  const roomFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(160, 160),
    new THREE.MeshStandardMaterial({ color: '#463121', roughness: 0.85 })
  );
  roomFloor.rotation.x = -Math.PI / 2;
  roomFloor.position.y = -15.5;
  scene.add(roomFloor);

  // Circular crocheted meadow mat on top of the craft table
  const { map, bump } = makeMeadowMatTexture();
  const meadow = new THREE.Mesh(
    new THREE.CylinderGeometry(VILLAGE_RADII.meadow, VILLAGE_RADII.meadow + 0.18, 0.08, 96),
    new THREE.MeshStandardMaterial({
      map,
      bumpMap: bump,
      bumpScale: 1.8,
      roughness: 0.94,
    })
  );
  meadow.position.set(0, 0.01, 0);
  meadow.receiveShadow = true;
  scene.add(meadow);

  // Craft table studio props outside the meadow circle (yarn balls, wooden spools, crochet hook)
  const addYarnSkein = (x: number, z: number, color: string, r: number) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    ell(g, color, [0, r, 0], r);
    const wrapMat = yarn(color, 3, 2);
    for (let i = 0; i < 4; i++) {
      const torus = sh(new THREE.Mesh(new THREE.TorusGeometry(r * 1.01, r * 0.06, 8, 32), wrapMat));
      torus.position.set(0, r, 0);
      torus.rotation.set(i * 0.85, i * 0.65, 0.3);
      g.add(torus);
    }
    scene.add(g);
  };

  addYarnSkein(-18.5, 17.5, '#f2a22a', 1.25);
  addYarnSkein(-16.2, 19.2, '#25a99c', 0.95);
  addYarnSkein(18.6, 17.2, '#e56a9c', 1.15);
  addYarnSkein(17.8, -18.2, '#5aa83a', 1.1);

  // Giant wooden crochet hook resting on the front-right table corner
  const hookGroup = new THREE.Group();
  hookGroup.position.set(15.2, 0.24, 19.6);
  hookGroup.rotation.set(0, -0.52, 0);
  const handle = sh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 4.6, 20), woodMaterial('#c4894d', 0.55))
  );
  handle.rotation.z = Math.PI / 2;
  hookGroup.add(handle);
  const tip = sh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 2.2, 16), woodMaterial('#dfb07a', 0.45))
  );
  tip.rotation.z = Math.PI / 2;
  tip.position.x = 3.2;
  hookGroup.add(tip);
  const hookHead = sh(new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.07, 10, 16, Math.PI * 1.2), woodMaterial('#dfb07a', 0.45)));
  hookHead.position.set(4.3, 0.08, 0);
  hookHead.rotation.z = 0.4;
  hookGroup.add(hookHead);
  scene.add(hookGroup);

  // Wooden thread spools on back-left table corner
  const addSpool = (x: number, z: number, threadColor: string) => {
    const sg = new THREE.Group();
    sg.position.set(x, 0, z);
    const flangeMat = woodMaterial('#c8925a', 0.65);
    const bottom = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.16, 24), flangeMat));
    bottom.position.y = 0.08;
    const top = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.16, 24), flangeMat));
    top.position.y = 1.28;
    const core = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 1.04, 24), yarn(threadColor, 4, 3)));
    core.position.y = 0.68;
    sg.add(bottom, top, core);
    scene.add(sg);
  };
  addSpool(-18.8, -17.4, '#7a4ab5');
  addSpool(-17.0, -18.8, '#f2b828');
}

function buildWoolRoads(scene: THREE.Scene) {
  const roadTex = makeWoolRoadTexture();
  const roadMat = new THREE.MeshStandardMaterial({
    map: roadTex,
    roughness: 0.92,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  // Circular wool ring road linking all 12 houses and the central park
  const innerR = VILLAGE_RADII.road - VILLAGE_RADII.roadWidth / 2;
  const outerR = VILLAGE_RADII.road + VILLAGE_RADII.roadWidth / 2;
  const ringGeo = new THREE.RingGeometry(innerR, outerR, 96, 2);

  // Remap UVs radially so the braided wool follows the circle cleanly
  const posAttr = ringGeo.attributes.position;
  const uvAttr = ringGeo.attributes.uv;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    const r = Math.hypot(x, y);
    const a = Math.atan2(y, x);
    const u = (a + Math.PI) / (Math.PI * 2);
    const v = (r - innerR) / (outerR - innerR);
    uvAttr.setXY(i, u, v);
  }
  uvAttr.needsUpdate = true;

  const ringRoad = new THREE.Mesh(ringGeo, roadMat);
  ringRoad.rotation.x = -Math.PI / 2;
  ringRoad.position.y = 0.055;
  ringRoad.receiveShadow = true;
  scene.add(ringRoad);

  // Raised braided wool curb borders on inner and outer edges of the circular road
  const curbMat = yarn('#cfa568', 32, 1);
  for (const r of [innerR, outerR]) {
    const curb = sh(new THREE.Mesh(new THREE.TorusGeometry(r, 0.09, 10, 96), curbMat));
    curb.rotation.x = Math.PI / 2;
    curb.position.y = 0.07;
    scene.add(curb);
  }

  // 12 wool garden paths connecting every house's front gate to the circular road
  const pathTex = roadTex.clone();
  pathTex.repeat.set(2.5, 1);
  pathTex.needsUpdate = true;
  const pathMat = new THREE.MeshStandardMaterial({
    map: pathTex,
    roughness: 0.92,
  });

  for (let i = 0; i < 12; i++) {
    const angle = (i * Math.PI * 2) / 12;
    const len = VILLAGE_RADII.houseRing - VILLAGE_RADII.road - 1.1;
    const midR = VILLAGE_RADII.road + len / 2 + 0.5;
    const pathMesh = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.045, len), pathMat);
    pathMesh.position.set(Math.sin(angle) * midR, 0.04, Math.cos(angle) * midR);
    pathMesh.rotation.y = angle;
    pathMesh.receiveShadow = true;
    scene.add(pathMesh);
  }

  // 4 main park spokes connecting the circular road inward to the central park
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2 + Math.PI / 4;
    const spokeLen = 4.6;
    const midR = VILLAGE_RADII.road - spokeLen / 2 - 0.7;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.04, spokeLen), pathMat);
    spoke.position.set(Math.sin(angle) * midR, 0.042, Math.cos(angle) * midR);
    spoke.rotation.y = angle;
    spoke.receiveShadow = true;
    scene.add(spoke);
  }
}

function buildDinoHouse(
  palette: DinoPalette,
  index: number,
  houseWindowMats: THREE.MeshStandardMaterial[]
): THREE.Group {
  const { x, z, rotY } = getHousePosition(index);
  const house = new THREE.Group();
  house.position.set(x, 0.04, z);
  house.rotation.y = rotY;

  const wallMat = yarn(palette.wallTint, 4, 3);
  const primaryMat = yarn(palette.primary, 3, 2);
  const roofMat = yarn(palette.secondary, 5, 3);
  const trimMat = yarn(palette.accent, 3, 2);
  const doorWoodMat = woodMaterial('#7e4f2b', 0.75);
  const fenceMat = yarn('#fbf5e6', 2, 2);

  // 1. Stone/yarn cottage foundation plinth
  const base = sh(new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.24, 2.55), trimMat));
  base.position.set(0, 0.12, -0.15);
  house.add(base);

  // 2. Cottage main walls
  const walls = sh(new THREE.Mesh(new THREE.BoxGeometry(2.55, 1.85, 2.2), wallMat));
  walls.position.set(0, 1.15, -0.15);
  house.add(walls);

  // Corner yarn pillars
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const col = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.9, 10), primaryMat));
      col.position.set(sx * 1.26, 1.15, -0.15 + sz * 1.08);
      house.add(col);
    }
  }

  // 3. Pitched crochet cottage roof (4-sided pyramid/gable + eaves)
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-1.55, 0);
  roofShape.lineTo(0, 1.35);
  roofShape.lineTo(1.55, 0);
  roofShape.closePath();

  const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
    depth: 2.6,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.08,
    bevelSegments: 2,
  });
  roofGeo.translate(0, 0, -1.3);
  const roof = sh(new THREE.Mesh(roofGeo, roofMat));
  roof.position.set(0, 2.02, -0.15);
  house.add(roof);

  // Scalloped roof edge trim spheres on front eaves
  for (let i = -4; i <= 4; i++) {
    ell(house, palette.accent, [i * 0.34, 2.02, 1.18], 0.11);
  }

  // Cozy chimney + little knitted smoke puff
  const chimney = sh(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.9, 0.42), primaryMat));
  chimney.position.set(0.8, 2.85, -0.55);
  house.add(chimney);
  ell(house, '#fbf7ee', [0.8, 3.45, -0.55], 0.18);
  ell(house, '#fbf7ee', [0.9, 3.72, -0.62], 0.13);

  // 4. Front door (arched top + doorknob + mini awning)
  const door = sh(new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.2, 0.12), doorWoodMat));
  door.position.set(0, 0.82, 0.96);
  house.add(door);

  const doorArch = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.12, 18), doorWoodMat));
  doorArch.rotation.x = Math.PI / 2;
  doorArch.position.set(0, 1.42, 0.96);
  house.add(doorArch);

  const knob = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 10, 10),
    new THREE.MeshStandardMaterial({ color: '#f3c34d', metalness: 0.6, roughness: 0.3 })
  );
  knob.position.set(0.24, 0.86, 1.04);
  house.add(knob);

  // Doorstep
  const step = sh(new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.14, 0.42), trimMat));
  step.position.set(0, 0.07, 1.18);
  house.add(step);

  // 5. Glowing cozy windows (front flanks + sides) with shutters & flower boxes
  const winMat = new THREE.MeshStandardMaterial({
    color: '#ffe8a3',
    emissive: '#ffb84d',
    emissiveIntensity: 0.35,
    roughness: 0.3,
  });
  houseWindowMats.push(winMat);

  const addWindow = (wx: number, wy: number, wz: number, ry: number) => {
    const wg = new THREE.Group();
    wg.position.set(wx, wy, wz);
    wg.rotation.y = ry;

    const frame = sh(new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.56, 0.08), fenceMat));
    const pane = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.095), winMat);
    const barV = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.44, 0.11), fenceMat);
    const barH = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.05, 0.11), fenceMat);
    wg.add(frame, pane, barV, barH);

    // Matching shutters
    for (const s of [-1, 1]) {
      const shutter = sh(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.54, 0.07), primaryMat));
      shutter.position.set(s * 0.35, 0, 0.01);
      wg.add(shutter);
    }

    // Mini flower box under window
    const box = sh(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.18), doorWoodMat));
    box.position.set(0, -0.34, 0.1);
    wg.add(box);
    ell(wg, palette.secondary, [-0.15, -0.21, 0.12], 0.07);
    ell(wg, '#f6e7b8', [0, -0.2, 0.12], 0.075);
    ell(wg, palette.primary, [0.16, -0.21, 0.12], 0.07);

    house.add(wg);
  };

  addWindow(-0.84, 1.32, 0.96, 0);
  addWindow(0.84, 1.32, 0.96, 0);
  addWindow(-1.28, 1.32, -0.15, -Math.PI / 2);
  addWindow(1.28, 1.32, -0.15, Math.PI / 2);

  // 6. Nameplate sign above the door ("Placa com o nome do dinossauro na casa")
  const signTex = makeSignTexture(palette.name, palette.primary);
  const signBoard = sh(
    new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.44, 0.1), woodMaterial('#5e3b20', 0.7))
  );
  signBoard.position.set(0, 2.08, 1.24);
  house.add(signBoard);

  const signFace = new THREE.Mesh(
    new THREE.PlaneGeometry(1.38, 0.36),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.55 })
  );
  signFace.position.set(0, 2.08, 1.3);
  house.add(signFace);

  // 7. Little picket fence enclosing front yard ("cercadinho") with an open central gate
  const postGeo = new THREE.CylinderGeometry(0.055, 0.06, 0.58, 8);
  const railGeoSide = new THREE.BoxGeometry(0.06, 0.06, 1.95);
  const railGeoFront = new THREE.BoxGeometry(1.12, 0.06, 0.06);

  // Left & Right side fences
  for (const sx of [-1, 1]) {
    const fx = sx * 1.72;
    const railTop = sh(new THREE.Mesh(railGeoSide, fenceMat));
    railTop.position.set(fx, 0.4, 1.85);
    const railBot = sh(new THREE.Mesh(railGeoSide, fenceMat));
    railBot.position.set(fx, 0.18, 1.85);
    house.add(railTop, railBot);

    for (let k = 0; k < 4; k++) {
      const post = sh(new THREE.Mesh(postGeo, fenceMat));
      post.position.set(fx, 0.29, 0.92 + k * 0.64);
      house.add(post);
      ell(house, palette.accent, [fx, 0.6, 0.92 + k * 0.64], 0.065);
    }
  }

  // Front fence segments leaving open gate in the middle
  for (const sx of [-1, 1]) {
    const centerX = sx * 1.14;
    const fTop = sh(new THREE.Mesh(railGeoFront, fenceMat));
    fTop.position.set(centerX, 0.4, 2.84);
    const fBot = sh(new THREE.Mesh(railGeoFront, fenceMat));
    fBot.position.set(centerX, 0.18, 2.84);
    house.add(fTop, fBot);

    for (let k = 0; k < 3; k++) {
      const px = sx * (0.62 + k * 0.52);
      const post = sh(new THREE.Mesh(postGeo, fenceMat));
      post.position.set(px, 0.29, 2.84);
      house.add(post);
      ell(house, palette.primary, [px, 0.6, 2.84], 0.07);
    }
  }

  // 8. Mailbox right outside the front gate ("caixa de correio")
  const mbGroup = new THREE.Group();
  mbGroup.position.set(1.22, 0, 3.16);
  const mbPost = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.72, 10), doorWoodMat));
  mbPost.position.y = 0.36;
  mbGroup.add(mbPost);

  const mbBox = sh(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.38), primaryMat));
  mbBox.position.y = 0.78;
  mbGroup.add(mbBox);

  const mbRoof = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.38, 12, 1, false, 0, Math.PI), roofMat));
  mbRoof.rotation.z = Math.PI / 2;
  mbRoof.rotation.y = Math.PI / 2;
  mbRoof.position.y = 0.89;
  mbGroup.add(mbRoof);

  // Little red mailbox flag
  const flag = sh(
    new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.18, 0.08), yarn('#d63c2a', 1, 1))
  );
  flag.position.set(0.16, 0.86, 0.04);
  mbGroup.add(flag);

  // Cute white mail envelope peeking out on protagonist and alternating houses
  if (index % 3 === 0) {
    const env = sh(
      new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.12, 0.03),
        new THREE.MeshStandardMaterial({ color: '#fff8ea', roughness: 0.65 })
      )
    );
    env.position.set(0, 0.82, 0.21);
    env.rotation.x = 0.28;
    mbGroup.add(env);
  }
  house.add(mbGroup);

  return house;
}

function buildGardenPerimeterProps(scene: THREE.Scene, lampBulbs: THREE.MeshStandardMaterial[]) {
  const lampPostMat = woodMaterial('#4a3525', 0.75);

  for (let i = 0; i < 12; i++) {
    const midAngle = ((i + 0.5) * Math.PI * 2) / 12;

    // Cozy village lamppost along the circular wool road between every two houses
    const lr = VILLAGE_RADII.road + 1.38;
    const lx = Math.sin(midAngle) * lr;
    const lz = Math.cos(midAngle) * lr;
    const lamp = new THREE.Group();
    lamp.position.set(lx, 0.04, lz);

    const pole = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 2.2, 10), lampPostMat));
    pole.position.y = 1.1;
    lamp.add(pole);

    const cap = sh(new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.24, 12), yarn('#5e3b20', 2, 1)));
    cap.position.y = 2.38;
    lamp.add(cap);

    const bulbMat = new THREE.MeshStandardMaterial({
      color: '#fff2be',
      emissive: '#ffbe55',
      emissiveIntensity: 0.5,
      roughness: 0.25,
    });
    lampBulbs.push(bulbMat);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), bulbMat);
    bulb.position.y = 2.18;
    lamp.add(bulb);
    scene.add(lamp);

    // Crochet bush cluster between neighboring houses
    const br = VILLAGE_RADII.houseRing + 0.2;
    const bx = Math.sin(midAngle) * br;
    const bz = Math.cos(midAngle) * br;
    const bush = new THREE.Group();
    bush.position.set(bx, 0.04, bz);
    ell(bush, i % 2 === 0 ? '#4ca644' : '#5cb652', [0, 0.5, 0], [0.75, 0.56, 0.7]);
    ell(bush, '#6bc55e', [-0.4, 0.38, 0.32], 0.42);
    ell(bush, '#3f9238', [0.42, 0.36, -0.25], 0.38);
    // Tiny flowers on the bush
    const fCol = DINOSAURS[i].secondary;
    ell(bush, fCol, [-0.15, 0.92, 0.28], 0.1);
    ell(bush, '#fff3b8', [0.25, 0.86, 0.2], 0.09);
    scene.add(bush);
  }
}

export function createVillage(scene: THREE.Scene): VillageRig {
  const lampBulbs: THREE.MeshStandardMaterial[] = [];
  const houseWindowMats: THREE.MeshStandardMaterial[] = [];
  const houseGroups = new Map<string, THREE.Group>();

  buildCraftTableAndRoom(scene);
  buildWoolRoads(scene);

  DINOSAURS.forEach((palette, index) => {
    const house = buildDinoHouse(palette, index, houseWindowMats);
    house.traverse((obj) => {
      obj.userData.houseDinoId = palette.id;
    });
    scene.add(house);
    houseGroups.set(palette.id, house);
  });

  buildGardenPerimeterProps(scene, lampBulbs);

  return {
    lampBulbs,
    houseWindowMats,
    houseGroups,
  };
}
