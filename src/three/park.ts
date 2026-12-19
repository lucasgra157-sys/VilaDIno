import * as THREE from 'three';
import { PropKey } from '../types/studio';
import { cone, ell, makeSignTexture, sh, woodMaterial, yarn } from './materials';

export interface DuckRig {
  group: THREE.Group;
  angleOffset: number;
  orbitRadius: number;
  speed: number;
}

export interface FountainDrop {
  mesh: THREE.Mesh;
  phase: number;
  angle: number;
  radius: number;
}

export interface ParkRig {
  ducks: DuckRig[];
  swingPivots: THREE.Group[];
  seesawPlank: THREE.Group;
  fountainDrops: FountainDrop[];
  partyBulbMats: THREE.MeshStandardMaterial[];
  partySpotLights: THREE.PointLight[];
  treeLanternMats: THREE.MeshStandardMaterial[];
  toggleGroups: Partial<Record<PropKey, THREE.Group>>;
}

function buildGiantCrochetTree(
  scene: THREE.Scene,
  treeLanternMats: THREE.MeshStandardMaterial[]
) {
  const tree = new THREE.Group();
  tree.position.set(0, 0.04, -0.4);

  // Thick knitted trunk + organic roots
  const trunkMat = yarn('#7b5230', 5, 6);
  const trunk = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.96, 3.8, 18), trunkMat));
  trunk.position.y = 1.85;
  tree.add(trunk);

  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI * 2) / 6;
    ell(
      tree,
      '#6d4728',
      [Math.cos(a) * 0.92, 0.28, Math.sin(a) * 0.92],
      [0.45, 0.28, 0.28],
      [0, -a, -0.35]
    );
  }

  // Main upper branches
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + 0.35;
    const br = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 1.8, 12), trunkMat));
    br.position.set(Math.cos(a) * 0.72, 3.55, Math.sin(a) * 0.72);
    br.rotation.z = -Math.cos(a) * 0.65;
    br.rotation.x = Math.sin(a) * 0.65;
    tree.add(br);
  }

  // Lush layered crochet foliage blobs
  const canopyBlobs: Array<[number, number, number, number, string]> = [
    [0, 5.2, 0, 1.95, '#469e3d'],
    [-1.45, 4.4, 0.6, 1.35, '#59b44b'],
    [1.45, 4.45, -0.5, 1.32, '#4ba542'],
    [0.5, 4.3, 1.4, 1.28, '#66bf54'],
    [-0.55, 4.35, -1.38, 1.3, '#3f9137'],
    [-1.1, 5.45, -0.8, 1.15, '#5cb84d'],
    [1.05, 5.5, 0.85, 1.15, '#6ec75c'],
    [0, 6.25, 0, 1.25, '#64be53'],
  ];
  for (const [x, y, z, r, col] of canopyBlobs) {
    ell(tree, col, [x, y, z], [r, r * 0.84, r]);
  }

  // Cheerful crochet blossoms & glowing fairy beads hanging from lower canopy
  const flowerColors = ['#f4a0b4', '#f6e7b8', '#e56a9c', '#f2b828'];
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI * 2) / 10;
    const rad = 2.0 + (i % 2) * 0.45;
    const y = 3.85 + (i % 3) * 0.45;
    ell(tree, flowerColors[i % flowerColors.length], [Math.cos(a) * rad, y, Math.sin(a) * rad], 0.14);

    if (i % 2 === 0) {
      const mat = new THREE.MeshStandardMaterial({
        color: '#fff4c2',
        emissive: '#ffc15e',
        emissiveIntensity: 0.45,
        roughness: 0.25,
      });
      treeLanternMats.push(mat);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 10), mat);
      bulb.position.set(Math.cos(a + 0.2) * 1.95, 3.48, Math.sin(a + 0.2) * 1.95);
      tree.add(bulb);
    }
  }

  scene.add(tree);
}

function buildDuckPond(scene: THREE.Scene, ducks: DuckRig[]) {
  const pondCenter = { x: -4.4, z: 2.2 };
  const pond = new THREE.Group();
  pond.position.set(pondCenter.x, 0.04, pondCenter.z);

  // Bright vivid crochet pond water
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: '#25b8f5',
    roughness: 0.18,
    metalness: 0.05,
    clearcoat: 0.78,
    clearcoatRoughness: 0.18,
  });
  const water = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.2, 0.06, 48), waterMat);
  water.position.y = 0.03;
  water.receiveShadow = true;
  pond.add(water);

  // Concentric foam/yarn water ripple rings
  const rippleMat = yarn('#b8e9fa', 12, 1);
  for (const r of [0.85, 1.55]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.035, 8, 42), rippleMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.065;
    pond.add(ring);
  }

  // Pebbled stone & moss border around the pond
  const stoneColors = ['#9b9ba6', '#b1b1bc', '#858591', '#c7b89c'];
  for (let i = 0; i < 22; i++) {
    const a = (i * Math.PI * 2) / 22;
    const r = 2.22 + (i % 2) * 0.08;
    ell(
      pond,
      stoneColors[i % stoneColors.length],
      [Math.cos(a) * r, 0.14, Math.sin(a) * r],
      [0.3 + (i % 3) * 0.06, 0.18, 0.26]
    );
  }

  // Crochet lily pads + pink lotus flowers
  for (const [lx, lz, sc] of [
    [-0.95, 0.85, 0.34],
    [0.85, -0.9, 0.38],
    [-0.3, -1.25, 0.28],
  ]) {
    const pad = sh(
      new THREE.Mesh(new THREE.CylinderGeometry(sc, sc, 0.04, 18), yarn('#4ca84a', 2, 1))
    );
    pad.position.set(lx, 0.075, lz);
    pond.add(pad);
    ell(pond, '#f49ec4', [lx, 0.13, lz], sc * 0.35);
  }

  // 4 adorable crochet ducklings ("patinhos") swimming in the pond
  const duckConfigs = [
    { angleOffset: 0, orbitRadius: 1.05, speed: 0.55, scale: 0.95 },
    { angleOffset: 1.55, orbitRadius: 1.15, speed: 0.55, scale: 0.72 },
    { angleOffset: 3.1, orbitRadius: 0.75, speed: -0.65, scale: 0.72 },
    { angleOffset: 4.7, orbitRadius: 1.45, speed: 0.45, scale: 0.82 },
  ];

  for (const cfg of duckConfigs) {
    const dg = new THREE.Group();
    dg.scale.setScalar(cfg.scale);

    // Yellow crochet body, head, wings, tail, orange beak
    ell(dg, '#f8d238', [0, 0.18, 0], [0.22, 0.18, 0.28]);
    ell(dg, '#f8d238', [0, 0.36, 0.16], 0.15);
    cone(dg, '#f07c24', [0, 0.34, 0.33], 0.06, 0.12, [Math.PI / 2, 0, 0]);
    ell(dg, '#f2b828', [0.19, 0.2, -0.02], [0.06, 0.1, 0.15], [0, 0, -0.25]);
    ell(dg, '#f2b828', [-0.19, 0.2, -0.02], [0.06, 0.1, 0.15], [0, 0, 0.25]);
    cone(dg, '#f8d238', [0, 0.24, -0.27], 0.07, 0.14, [-0.9, 0, 0]);
    // Tiny black thread eyes
    const eyeMat = new THREE.MeshStandardMaterial({ color: '#1b1410', roughness: 0.7 });
    for (const sx of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), eyeMat);
      eye.position.set(sx * 0.09, 0.4, 0.26);
      dg.add(eye);
    }

    pond.add(dg);
    ducks.push({ group: dg, ...cfg });
  }

  scene.add(pond);
}

function buildSwingSet(scene: THREE.Scene, swingPivots: THREE.Group[]) {
  const g = new THREE.Group();
  g.position.set(4.4, 0.04, -3.2);
  g.rotation.y = -0.55;

  const woodMat = woodMaterial('#8d5a32', 0.75);
  const ropeMat = yarn('#efe0be', 1, 3);
  const seatColors = ['#e56a9c', '#3c8fd0'];

  // Two A-frame supports
  for (const sx of [-1.15, 1.15]) {
    for (const sz of [-0.55, 0.55]) {
      const leg = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 2.35, 10), woodMat));
      leg.position.set(sx, 1.1, sz);
      leg.rotation.x = sz > 0 ? 0.24 : -0.24;
      g.add(leg);
    }
  }

  // Top horizontal crossbar
  const topBar = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.75, 12), woodMat));
  topBar.rotation.z = Math.PI / 2;
  topBar.position.y = 2.22;
  g.add(topBar);

  // Two swinging seats
  [-0.5, 0.5].forEach((offsetX, idx) => {
    const pivot = new THREE.Group();
    pivot.position.set(offsetX, 2.22, 0);

    for (const rx of [-0.22, 0.22]) {
      const rope = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.55, 8), ropeMat));
      rope.position.set(rx, -0.78, 0);
      pivot.add(rope);
    }

    const seat = sh(
      new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.08, 0.34), yarn(seatColors[idx], 2, 1))
    );
    seat.position.y = -1.56;
    pivot.add(seat);

    g.add(pivot);
    swingPivots.push(pivot);
  });

  scene.add(g);
}

function buildSlide(scene: THREE.Scene) {
  const g = new THREE.Group();
  g.position.set(-4.4, 0.04, -3.2);
  g.rotation.y = 0.55;

  const woodMat = woodMaterial('#8d5a32', 0.75);
  const chuteMat = yarn('#f28a2a', 4, 2);
  const railMat = yarn('#f6c13a', 3, 1);

  // Ladder posts
  for (const sx of [-0.42, 0.42]) {
    const post = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.08, 2.0, 10), woodMat));
    post.position.set(sx, 0.95, -0.82);
    post.rotation.x = 0.22;
    g.add(post);
  }
  // Ladder rungs
  for (let i = 0; i < 4; i++) {
    const rung = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.84, 8), railMat));
    rung.rotation.z = Math.PI / 2;
    rung.position.set(0, 0.38 + i * 0.42, -0.95 + i * 0.09);
    g.add(rung);
  }

  // Top platform
  const platform = sh(new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.12, 0.75), woodMat));
  platform.position.set(0, 1.85, -0.42);
  g.add(platform);

  // Curved slide chute
  const chuteShape = new THREE.Shape();
  chuteShape.moveTo(-0.38, 0);
  chuteShape.lineTo(0.38, 0);
  chuteShape.lineTo(0.38, 0.14);
  chuteShape.lineTo(0.28, 0.14);
  chuteShape.lineTo(0.28, 0.06);
  chuteShape.lineTo(-0.28, 0.06);
  chuteShape.lineTo(-0.28, 0.14);
  chuteShape.lineTo(-0.38, 0.14);
  chuteShape.closePath();

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 1.84, -0.1),
    new THREE.Vector3(0, 1.35, 0.55),
    new THREE.Vector3(0, 0.58, 1.2),
    new THREE.Vector3(0, 0.14, 1.85),
  ]);
  const chuteGeo = new THREE.ExtrudeGeometry(chuteShape, {
    steps: 24,
    extrudePath: curve,
    bevelEnabled: false,
  });
  const chute = sh(new THREE.Mesh(chuteGeo, chuteMat));
  g.add(chute);

  // Landing cushion mat
  const mat = sh(
    new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.06, 0.8), yarn('#7ab648', 3, 2))
  );
  mat.position.set(0, 0.03, 2.05);
  g.add(mat);

  scene.add(g);
}

function buildSeesaw(scene: THREE.Scene): THREE.Group {
  const g = new THREE.Group();
  g.position.set(0, 0.04, -5.2);

  // Pivot wooden stump base
  const fulcrum = sh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, 0.55, 14), woodMaterial('#7a5434', 0.8))
  );
  fulcrum.position.y = 0.275;
  g.add(fulcrum);

  const plankGroup = new THREE.Group();
  plankGroup.position.y = 0.56;

  const plank = sh(new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.1, 0.44), yarn('#4a98d2', 6, 1)));
  plankGroup.add(plank);

  for (const sx of [-1.05, 1.05]) {
    const seat = sh(new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.08, 0.46), yarn('#f2b828', 2, 1)));
    seat.position.set(sx, 0.08, 0);
    plankGroup.add(seat);

    const handle = sh(
      new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.03, 8, 16, Math.PI), yarn('#e56a9c', 2, 1))
    );
    handle.position.set(sx * 0.72, 0.12, 0);
    plankGroup.add(handle);
  }

  g.add(plankGroup);
  scene.add(g);
  return plankGroup;
}

function buildFountain(scene: THREE.Scene, fountainDrops: FountainDrop[]) {
  const g = new THREE.Group();
  g.position.set(4.4, 0.04, 2.0);

  const stoneMat = yarn('#d7d0c4', 4, 2);
  const rimMat = yarn('#c3b9a8', 4, 1);
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: '#5ec7f2',
    roughness: 0.2,
    clearcoat: 0.8,
  });

  // Outer basin
  const outerRim = sh(new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.42, 0.36, 28), stoneMat));
  outerRim.position.y = 0.18;
  g.add(outerRim);

  const lowerPool = new THREE.Mesh(new THREE.CylinderGeometry(1.16, 1.16, 0.08, 28), waterMat);
  lowerPool.position.y = 0.33;
  g.add(lowerPool);

  // Center pedestal + upper tier
  const ped = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 0.9, 16), rimMat));
  ped.position.y = 0.68;
  g.add(ped);

  const upperBowl = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.35, 0.26, 24), stoneMat));
  upperBowl.position.y = 1.08;
  g.add(upperBowl);

  const finial = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 0.42, 12), rimMat));
  finial.position.y = 1.32;
  g.add(finial);

  // Animated water droplets arcing from the fountain top
  const dropMat = yarn('#bceeff', 1, 1);
  const dropGeo = new THREE.SphereGeometry(0.065, 10, 10);
  for (let i = 0; i < 16; i++) {
    const mesh = new THREE.Mesh(dropGeo, dropMat);
    g.add(mesh);
    fountainDrops.push({
      mesh,
      phase: (i / 16) * Math.PI * 2,
      angle: (i * Math.PI * 2) / 8,
      radius: i % 2 === 0 ? 0.52 : 0.92,
    });
  }

  scene.add(g);
}

function buildPartyStage(
  scene: THREE.Scene,
  partyBulbMats: THREE.MeshStandardMaterial[],
  partySpotLights: THREE.PointLight[]
) {
  const stage = new THREE.Group();
  stage.position.set(0, 0.04, 5.8);

  // Octagonal wooden & colorful yarn deck
  const deck = sh(
    new THREE.Mesh(new THREE.CylinderGeometry(2.65, 2.8, 0.36, 8), woodMaterial('#9a6439', 0.65))
  );
  deck.position.y = 0.18;
  stage.add(deck);

  const stageCarpet = new THREE.Mesh(
    new THREE.CylinderGeometry(2.35, 2.35, 0.04, 8),
    yarn('#e56a9c', 6, 4)
  );
  stageCarpet.position.y = 0.37;
  stageCarpet.receiveShadow = true;
  stage.add(stageCarpet);

  // Front steps
  const step1 = sh(new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.14, 0.55), yarn('#f2b828', 3, 1)));
  step1.position.set(0, 0.07, 2.75);
  const step2 = sh(new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.14, 0.4), yarn('#3c8fd0', 3, 1)));
  step2.position.set(0, 0.21, 2.48);
  stage.add(step1, step2);

  // Rear arch pillars + Party Banner ("Festa na Vila!")
  const postMat = woodMaterial('#6e4424', 0.72);
  for (const sx of [-2.15, 2.15]) {
    const pillar = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.75, 12), postMat));
    pillar.position.set(sx, 1.72, -1.45);
    stage.add(pillar);

    // Crochet speaker box on stage front corners
    const spk = sh(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.62, 0.4), yarn('#3c8fd0', 2, 2)));
    spk.position.set(sx * 0.96, 0.68, 1.25);
    spk.rotation.y = sx > 0 ? -0.45 : 0.45;
    stage.add(spk);

    const woofer = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 0.05, 16),
      yarn('#f6e7b8', 1, 1)
    );
    woofer.rotation.x = Math.PI / 2;
    woofer.position.set(0, -0.08, 0.2);
    spk.add(woofer);
  }

  // Banner board at top of rear arch
  const bannerTex = makeSignTexture('Festa na Vila!', '#e56a9c', '#fff7e6');
  const bannerFrame = sh(new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.66, 0.14), postMat));
  bannerFrame.position.set(0, 2.95, -1.45);
  stage.add(bannerFrame);

  const bannerFace = new THREE.Mesh(
    new THREE.PlaneGeometry(4.3, 0.52),
    new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.45 })
  );
  bannerFace.position.set(0, 2.95, -1.37);
  stage.add(bannerFace);

  // String of colorful party light bulbs along the stage arch
  const bulbColors = ['#ff5f87', '#ffd447', '#4cd3c2', '#70a5ff', '#ff9848'];
  for (let i = 0; i < 9; i++) {
    const f = i / 8;
    const x = -1.9 + f * 3.8;
    const y = 2.52 - Math.sin(f * Math.PI) * 0.28;
    const mat = new THREE.MeshStandardMaterial({
      color: bulbColors[i % bulbColors.length],
      emissive: bulbColors[i % bulbColors.length],
      emissiveIntensity: 0.2,
      roughness: 0.25,
    });
    partyBulbMats.push(mat);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), mat);
    bulb.position.set(x, y, -1.35);
    stage.add(bulb);
  }

  // Party stage point lights (intensity controlled dynamically by partyLights state)
  for (const [lx, col] of [
    [-1.4, '#ff6ca8'],
    [1.4, '#56d8ff'],
  ] as const) {
    const pl = new THREE.PointLight(col, 0, 9, 1.8);
    pl.position.set(lx, 2.6, 0.6);
    stage.add(pl);
    partySpotLights.push(pl);
  }

  scene.add(stage);
}

export function createCentralPark(scene: THREE.Scene): ParkRig {
  const ducks: DuckRig[] = [];
  const swingPivots: THREE.Group[] = [];
  const fountainDrops: FountainDrop[] = [];
  const partyBulbMats: THREE.MeshStandardMaterial[] = [];
  const partySpotLights: THREE.PointLight[] = [];
  const treeLanternMats: THREE.MeshStandardMaterial[] = [];
  const toggleGroups: Partial<Record<PropKey, THREE.Group>> = {};

  const makeSlot = (key: PropKey): THREE.Group => {
    const grp = new THREE.Group();
    grp.visible = false; // Stored by default — center keeps only tree + duck pond!
    scene.add(grp);
    toggleGroups[key] = grp;
    return grp;
  };

  // Always visible core park landmarks: giant crochet tree + duck pond
  buildGiantCrochetTree(scene, treeLanternMats);
  buildDuckPond(scene, ducks);

  // Stored (non-deleted) modular groups ready to turn on anytime
  buildSwingSet(makeSlot('swings') as unknown as THREE.Scene, swingPivots);
  buildSlide(makeSlot('slide') as unknown as THREE.Scene);
  const seesawPlank = buildSeesaw(makeSlot('seesaw') as unknown as THREE.Scene);
  buildFountain(makeSlot('fountain') as unknown as THREE.Scene, fountainDrops);
  buildParkBenchesAndDecorSplit(
    makeSlot('benches'),
    makeSlot('flowers'),
    makeSlot('mushrooms')
  );
  buildPartyStage(makeSlot('stage') as unknown as THREE.Scene, partyBulbMats, partySpotLights);

  return {
    ducks,
    swingPivots,
    seesawPlank,
    fountainDrops,
    partyBulbMats,
    partySpotLights,
    treeLanternMats,
    toggleGroups,
  };
}

function buildParkBenchesAndDecorSplit(
  benchesGrp: THREE.Group,
  flowersGrp: THREE.Group,
  mushroomsGrp: THREE.Group
) {
  const woodMat = woodMaterial('#8b5932', 0.72);
  const legMat = woodMaterial('#4f331d', 0.8);

  const addBench = (x: number, z: number, rotY: number) => {
    const b = new THREE.Group();
    b.position.set(x, 0.04, z);
    b.rotation.y = rotY;
    const seat = sh(new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.09, 0.46), woodMat));
    seat.position.y = 0.36;
    const back = sh(new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.38, 0.08), woodMat));
    back.position.set(0, 0.62, -0.2);
    back.rotation.x = -0.15;
    b.add(seat, back);
    for (const sx of [-0.58, 0.58]) {
      for (const sz of [-0.16, 0.16]) {
        const leg = sh(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.36, 0.08), legMat));
        leg.position.set(sx, 0.18, sz);
        b.add(leg);
      }
      const arm = sh(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.46), legMat));
      arm.position.set(sx, 0.52, -0.02);
      b.add(arm);
    }
    benchesGrp.add(b);
  };
  addBench(-1.6, 2.5, 0.85);
  addBench(2.1, -0.2, -1.2);

  const flowerSpecs: Array<[number, number, string]> = [
    [-2.2, -0.4, '#f2b828'],
    [1.9, -1.9, '#e56a9c'],
    [-2.6, 4.3, '#f4a0b4'],
    [2.6, 3.9, '#57bdf5'],
    [-6.6, 0.2, '#f28a2a'],
    [6.6, -0.2, '#e87bb0'],
    [-1.4, -2.5, '#f2b828'],
    [1.5, -2.8, '#e56a9c'],
    [-6.2, 4.4, '#4a98d2'],
    [6.2, 4.1, '#f2b828'],
    [0.8, 2.8, '#e56a9c'],
    [-3.1, -5.2, '#f28a28'],
  ];
  for (const [fx, fz, col] of flowerSpecs) {
    const f = new THREE.Group();
    f.position.set(fx, 0.04, fz);
    const stem = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.36, 6), yarn('#4ca644', 1, 1)));
    stem.position.y = 0.18;
    f.add(stem);
    ell(f, '#58b44c', [0.09, 0.14, 0], [0.1, 0.03, 0.06], [0, 0, 0.3]);
    ell(f, '#f6e7b8', [0, 0.38, 0], 0.08);
    for (let p = 0; p < 5; p++) {
      const a = (p * Math.PI * 2) / 5;
      ell(f, col, [Math.cos(a) * 0.11, 0.37, Math.sin(a) * 0.11], 0.065);
    }
    flowersGrp.add(f);
  }

  const mushroomSpots: Array<[number, number, number]> = [
    [-1.35, 0.85, 1.0],
    [1.3, 0.9, 0.85],
    [-2.4, -4.6, 0.9],
    [2.3, -4.4, 1.0],
    [-6.5, 3.2, 0.85],
    [6.3, 1.2, 0.95],
  ];
  for (const [mx, mz, sc] of mushroomSpots) {
    const m = new THREE.Group();
    m.position.set(mx, 0.04, mz);
    m.scale.setScalar(sc);
    const stem = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.3, 12), yarn('#f6ecd6', 2, 1)));
    stem.position.y = 0.15;
    m.add(stem);
    ell(m, '#e33b27', [0, 0.34, 0], [0.28, 0.16, 0.28]);
    ell(m, '#fbf6ea', [0.14, 0.41, 0.1], 0.055);
    ell(m, '#fbf6ea', [-0.12, 0.42, -0.09], 0.05);
    ell(m, '#fbf6ea', [0.02, 0.47, -0.11], 0.045);
    mushroomsGrp.add(m);
  }
}

export function updateParkAnimations(
  rig: ParkRig,
  t: number,
  partyLights: boolean,
  reduceMotion: boolean
) {
  const m = reduceMotion ? 0 : 1;

  // Ducklings swimming around the pond
  for (const d of rig.ducks) {
    const a = d.angleOffset + t * d.speed * m;
    const x = Math.cos(a) * d.orbitRadius;
    const z = Math.sin(a) * d.orbitRadius;
    d.group.position.set(x, 0.045 + Math.sin(t * 3 + d.angleOffset) * 0.015 * m, z);
    const tangentYaw = d.speed >= 0 ? -a : -a + Math.PI;
    d.group.rotation.y = tangentYaw;
  }

  // Swings rocking back and forth
  rig.swingPivots.forEach((p, idx) => {
    p.rotation.x = Math.sin(t * 1.9 + idx * 1.4) * 0.34 * m;
  });

  // Seesaw tilting smoothly
  rig.seesawPlank.rotation.z = Math.sin(t * 1.6) * 0.22 * m;

  // Fountain water droplet arcs
  for (const drop of rig.fountainDrops) {
    const cycle = ((t * 0.9 + drop.phase / (Math.PI * 2)) % 1 + 1) % 1;
    const r = cycle * drop.radius;
    const y = 1.45 + 0.52 * Math.sin(cycle * Math.PI) - cycle * 1.05;
    drop.mesh.position.set(Math.cos(drop.angle) * r, Math.max(0.38, y), Math.sin(drop.angle) * r);
    const scale = 0.65 + (1 - Math.abs(cycle - 0.5) * 2) * 0.45;
    drop.mesh.scale.setScalar(scale);
  }

  // Stage party bulbs & spotlights
  rig.partyBulbMats.forEach((mat, idx) => {
    if (partyLights) {
      const wave = 0.5 + 0.5 * Math.sin(t * 6.5 + idx * 0.9);
      mat.emissiveIntensity = 0.65 + wave * 1.15;
    } else {
      mat.emissiveIntensity = 0.15;
    }
  });

  rig.partySpotLights.forEach((light, idx) => {
    if (partyLights) {
      light.intensity = 2.8 + Math.sin(t * 5 + idx * 2) * 0.8;
    } else {
      light.intensity = 0;
    }
  });
}
