import * as THREE from 'three';
import { VILLAGE_RADII } from '../data/dinosaurs';
import { ObjectStateId, PropKey } from '../types/studio';
import {
  cone,
  ell,
  makeNumberBadgeTexture,
  makeSignTexture,
  sh,
  woodMaterial,
  yarn,
} from './materials';

export interface PropsRig {
  // Cart (carrinho)
  cartGroup: THREE.Group;
  cartWheels: THREE.Object3D[];
  cartSeatAnchor: THREE.Object3D;
  cartPushAnchor: THREE.Object3D;
  cartHeadlightMats: THREE.MeshStandardMaterial[];
  cartHeadlightSpots: THREE.SpotLight[];
  cartAngle: number;
  cartHonkBounce: number;

  // Counting Train (trem com 5 vagões)
  trainCars: Array<{ group: THREE.Group; wheels: THREE.Object3D[]; angleOffset: number }>;
  trainSmoke: THREE.Mesh[];
  trainAngle: number;

  // Pond Boat (barco do lago)
  boatGroup: THREE.Group;

  // Bicycle (bicicleta com rodinhas)
  bikeWheels: THREE.Object3D[];

  // Park props
  ballMesh: THREE.Group;

  // Party props
  balloons: Array<{ group: THREE.Group; basePos: THREE.Vector3; phase: number }>;
  kiteGroup: THREE.Group;
  cakeGroup: THREE.Group;
  cakeCandles: THREE.MeshStandardMaterial[];
  cakeFlames: THREE.Mesh[];
  giftGroup: THREE.Group;
  giftLidPivot: THREE.Group;
  giftSurpriseStar: THREE.Mesh;

  // Lanterns (casas e rua)
  lanternBulbMats: THREE.MeshStandardMaterial[];

  // Landmark anchors for declarative camera targeting
  iceCreamStandPos: THREE.Vector3;

  // Toggleable non-deleted prop groups (all stowed / visible = false by default)
  toggleGroups: Partial<Record<PropKey, THREE.Group>>;
}

function buildCart(parent: THREE.Object3D): Pick<
  PropsRig,
  | 'cartGroup'
  | 'cartWheels'
  | 'cartSeatAnchor'
  | 'cartPushAnchor'
  | 'cartHeadlightMats'
  | 'cartHeadlightSpots'
> {
  const cartGroup = new THREE.Group();
  const bodyWood = woodMaterial('#c25b38', 0.62);
  const trimWood = woodMaterial('#f2d08a', 0.55);
  const wheelMat = woodMaterial('#3f2b1e', 0.78);
  const rimMat = yarn('#f2b828', 2, 1);

  // Chassis base
  const chassis = sh(new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.16, 1.55), bodyWood));
  chassis.position.y = 0.34;
  cartGroup.add(chassis);

  // Side & front/rear crocheted wagon walls
  const frontWall = sh(new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.34, 0.1), yarn('#d9573b', 2, 1)));
  frontWall.position.set(0, 0.58, 0.72);
  const backWall = sh(new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.34, 0.1), yarn('#d9573b', 2, 1)));
  backWall.position.set(0, 0.58, -0.72);
  cartGroup.add(frontWall, backWall);

  for (const sx of [-1, 1]) {
    const side = sh(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.34, 1.48), yarn('#f2b828', 3, 1)));
    side.position.set(sx * 0.48, 0.58, 0);
    cartGroup.add(side);
  }

  // Soft interior cushion for riding mode
  const cushion = sh(new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.1, 1.24), yarn('#f9ebd2', 3, 2)));
  cushion.position.set(0, 0.46, 0);
  cartGroup.add(cushion);

  // Push handle bar at rear
  for (const sx of [-0.36, 0.36]) {
    const post = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.65, 8), trimWood));
    post.position.set(sx, 0.85, -0.84);
    post.rotation.x = -0.35;
    cartGroup.add(post);
  }
  const handleBar = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.84, 10), trimWood));
  handleBar.rotation.z = Math.PI / 2;
  handleBar.position.set(0, 1.12, -0.95);
  cartGroup.add(handleBar);

  // Cute brass squeeze horn mounted near the front rail
  const hornCone = sh(new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.22, 12), rimMat));
  hornCone.rotation.x = Math.PI / 2;
  hornCone.position.set(0.36, 0.8, 0.78);
  const hornBulb = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), yarn('#e56a9c', 1, 1));
  hornBulb.position.set(0.36, 0.8, 0.62);
  cartGroup.add(hornCone, hornBulb);

  // 4 spinning wheels with spoke markers so rotation is clearly visible!
  const cartWheels: THREE.Object3D[] = [];
  const wheelGeo = new THREE.CylinderGeometry(0.26, 0.26, 0.14, 18);
  wheelGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.16, 12);
  hubGeo.rotateZ(Math.PI / 2);
  const spokeGeo = new THREE.BoxGeometry(0.17, 0.38, 0.06);

  for (const sx of [-1, 1]) {
    for (const sz of [-0.46, 0.46]) {
      const wheelPivot = new THREE.Group();
      wheelPivot.position.set(sx * 0.58, 0.26, sz);
      const tire = sh(new THREE.Mesh(wheelGeo, wheelMat));
      const hub = new THREE.Mesh(hubGeo, rimMat);
      const spoke = new THREE.Mesh(spokeGeo, trimWood);
      wheelPivot.add(tire, hub, spoke);
      cartGroup.add(wheelPivot);
      cartWheels.push(wheelPivot);
    }
  }

  // Front headlights (farol na revelação!)
  const cartHeadlightMats: THREE.MeshStandardMaterial[] = [];
  const cartHeadlightSpots: THREE.SpotLight[] = [];
  for (const sx of [-0.34, 0.34]) {
    const casing = sh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.16, 14), trimWood)
    );
    casing.rotation.x = Math.PI / 2;
    casing.position.set(sx, 0.56, 0.8);
    cartGroup.add(casing);

    const bulbMat = new THREE.MeshStandardMaterial({
      color: '#fff6cc',
      emissive: '#ffcf5c',
      emissiveIntensity: 0.2,
      roughness: 0.2,
    });
    cartHeadlightMats.push(bulbMat);
    const lens = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 12), bulbMat);
    lens.position.set(sx, 0.56, 0.87);
    cartGroup.add(lens);

    const spot = new THREE.SpotLight(0xffe194, 0, 10, Math.PI / 5, 0.6, 1.4);
    spot.position.set(sx, 0.62, 0.92);
    spot.target.position.set(sx, 0.1, 5.5);
    cartGroup.add(spot, spot.target);
    cartHeadlightSpots.push(spot);
  }

  const cartSeatAnchor = new THREE.Object3D();
  cartSeatAnchor.position.set(0, 0.52, -0.02);
  cartGroup.add(cartSeatAnchor);

  const cartPushAnchor = new THREE.Object3D();
  cartPushAnchor.position.set(0, 0.04, -1.55);
  cartGroup.add(cartPushAnchor);

  parent.add(cartGroup);

  return {
    cartGroup,
    cartWheels,
    cartSeatAnchor,
    cartPushAnchor,
    cartHeadlightMats,
    cartHeadlightSpots,
  };
}

function buildCountingTrain(parent: THREE.Object3D): Pick<PropsRig, 'trainCars' | 'trainSmoke'> {
  const trainCars: Array<{ group: THREE.Group; wheels: THREE.Object3D[]; angleOffset: number }> = [];
  const trainSmoke: THREE.Mesh[] = [];
  const wheelMat = woodMaterial('#3a271b', 0.78);
  const rimMat = woodMaterial('#f2d08a', 0.52);

  const addWheelPair = (parent: THREE.Group, zPos: number, r = 0.2, list: THREE.Object3D[]) => {
    const geo = new THREE.CylinderGeometry(r, r, 0.1, 14);
    geo.rotateZ(Math.PI / 2);
    const barGeo = new THREE.BoxGeometry(0.12, r * 1.45, 0.045);
    for (const sx of [-0.48, 0.48]) {
      const wp = new THREE.Group();
      wp.position.set(sx, r, zPos);
      wp.add(sh(new THREE.Mesh(geo, wheelMat)), new THREE.Mesh(barGeo, rimMat));
      parent.add(wp);
      list.push(wp);
    }
  };

  // Locomotive (car 0)
  const loco = new THREE.Group();
  const locoWheels: THREE.Object3D[] = [];
  const locoBase = sh(new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.18, 1.55), woodMaterial('#4f3626', 0.7)));
  locoBase.position.y = 0.28;
  loco.add(locoBase);

  const boiler = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.95, 16), yarn('#d63c2a', 3, 2)));
  boiler.rotation.x = Math.PI / 2;
  boiler.position.set(0, 0.68, 0.22);
  loco.add(boiler);

  const cab = sh(new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.85, 0.68), yarn('#3c8fd0', 3, 2)));
  cab.position.set(0, 0.78, -0.45);
  loco.add(cab);

  const roof = sh(new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.12, 0.84), yarn('#f2b828', 2, 1)));
  roof.position.set(0, 1.24, -0.45);
  loco.add(roof);

  const funnel = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.09, 0.46, 12), woodMaterial('#2e2119', 0.75)));
  funnel.position.set(0, 1.15, 0.45);
  loco.add(funnel);

  const frontLight = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 10, 10),
    new THREE.MeshStandardMaterial({ color: '#fff4be', emissive: '#ffcf5c', emissiveIntensity: 0.9 })
  );
  frontLight.position.set(0, 0.72, 0.72);
  loco.add(frontLight);

  addWheelPair(loco, 0.48, 0.2, locoWheels);
  addWheelPair(loco, 0, 0.2, locoWheels);
  addWheelPair(loco, -0.48, 0.24, locoWheels);

  // Cute knitted smoke puffs rising from the funnel
  for (let i = 0; i < 3; i++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.14 + i * 0.04, 12, 10), yarn('#fbf6ea', 2, 2));
    puff.position.set(0, 1.5 + i * 0.32, 0.42 - i * 0.18);
    loco.add(puff);
    trainSmoke.push(puff);
  }

  parent.add(loco);
  trainCars.push({ group: loco, wheels: locoWheels, angleOffset: 0 });

  // 5 numbered wagons for counting (1, 2, 3, 4, 5)
  const wagonColors = ['#5aa83a', '#f2b828', '#e56a9c', '#7a4ab5', '#25a99c'];
  for (let i = 0; i < 5; i++) {
    const car = new THREE.Group();
    const wheels: THREE.Object3D[] = [];
    const col = wagonColors[i];

    const floor = sh(new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.14, 1.12), woodMaterial('#5e3b20', 0.75)));
    floor.position.y = 0.25;
    car.add(floor);

    const body = sh(new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.56, 1.06), yarn(col, 3, 2)));
    body.position.y = 0.58;
    car.add(body);

    // Numbered counting badges on both sides of each wagon!
    const badgeTex = makeNumberBadgeTexture(i + 1, col);
    const badgeMat = new THREE.MeshStandardMaterial({ map: badgeTex, roughness: 0.48 });
    const badgeGeo = new THREE.PlaneGeometry(0.5, 0.5);
    for (const sx of [-1, 1]) {
      const badge = new THREE.Mesh(badgeGeo, badgeMat);
      badge.position.set(sx * 0.42, 0.59, 0);
      badge.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
      car.add(badge);
    }

    // Matching counting cargo balls inside each wagon (wagon N holds N crochet balls!)
    for (let b = 0; b <= i; b++) {
      const ox = ((b % 3) - 1) * 0.2;
      const oz = (Math.floor(b / 3) - 0.35) * 0.24;
      ell(car, '#fff3cf', [ox, 0.94, oz], 0.11);
    }

    addWheelPair(car, 0.34, 0.18, wheels);
    addWheelPair(car, -0.34, 0.18, wheels);

    parent.add(car);
    trainCars.push({ group: car, wheels, angleOffset: -(i + 1) * 0.135 });
  }

  return { trainCars, trainSmoke };
}

function buildPondBoat(parent: THREE.Object3D): THREE.Group {
  const boat = new THREE.Group();
  const hullMat = woodMaterial('#a8683a', 0.65);

  const hull = sh(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.24, 1.15), hullMat));
  hull.position.y = 0.14;
  boat.add(hull);

  const bow = sh(new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.42, 4), hullMat));
  bow.rotation.x = Math.PI / 2;
  bow.rotation.y = Math.PI / 4;
  bow.position.set(0, 0.14, 0.72);
  boat.add(bow);

  const bench = sh(new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.06, 0.22), woodMaterial('#f2d08a', 0.6)));
  bench.position.set(0, 0.27, 0);
  boat.add(bench);

  const mast = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.05, 8), woodMaterial('#6d4423', 0.72)));
  mast.position.set(0, 0.72, 0.06);
  boat.add(mast);

  // Cute striped crochet sail
  const sailShape = new THREE.Shape();
  sailShape.moveTo(0, 0);
  sailShape.lineTo(0.62, 0);
  sailShape.lineTo(0, 0.82);
  sailShape.closePath();
  const sail = sh(
    new THREE.Mesh(
      new THREE.ExtrudeGeometry(sailShape, { depth: 0.035, bevelEnabled: false }),
      yarn('#fbf6ea', 2, 3)
    )
  );
  sail.position.set(0.02, 0.36, 0.06);
  sail.rotation.y = Math.PI / 2;
  boat.add(sail);

  // Little pennant flag on top of mast
  const flag = sh(new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.14, 0.28), yarn('#e56a9c', 1, 1)));
  flag.position.set(0, 1.18, -0.08);
  boat.add(flag);

  parent.add(boat);
  return boat;
}

function buildPondBridge(parent: THREE.Object3D) {
  const bridge = new THREE.Group();
  // Arched across the eastern rim of the pond connecting toward the central tree path
  bridge.position.set(-2.6, 0.04, 2.2);
  bridge.rotation.y = Math.PI / 2;

  const plankMat = woodMaterial('#a87246', 0.72);
  const railMat = yarn('#f2d08a', 2, 1);

  for (let i = -4; i <= 4; i++) {
    const t = i / 4;
    const archY = 0.26 * (1 - t * t) + 0.08;
    const plank = sh(new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.08, 0.24), plankMat));
    plank.position.set(0, archY, i * 0.26);
    plank.rotation.x = t * 0.28;
    bridge.add(plank);
  }

  // Cute arched side handrails
  for (const sx of [-0.58, 0.58]) {
    for (let i = -2; i <= 2; i++) {
      const t = i / 2;
      const archY = 0.26 * (1 - t * t * 0.7) + 0.34;
      const post = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.52, 8), plankMat));
      post.position.set(sx, archY, i * 0.5);
      bridge.add(post);
      ell(bridge, '#f2b828', [sx, archY + 0.28, i * 0.5], 0.055);
    }
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx, 0.52, -1.0),
      new THREE.Vector3(sx, 0.78, 0),
      new THREE.Vector3(sx, 0.52, 1.0),
    ]);
    const rail = sh(new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.04, 8, false), railMat));
    bridge.add(rail);
  }

  parent.add(bridge);
}

function buildBicycle(parent: THREE.Object3D): THREE.Object3D[] {
  const bike = new THREE.Group();
  bike.position.set(-1.55, 0.04, 8.75);
  bike.rotation.y = 0.65;

  const frameMat = yarn('#25a99c', 2, 1);
  const wheelMat = woodMaterial('#3a271b', 0.78);
  const rimMat = woodMaterial('#f4e2bb', 0.45);
  const wheels: THREE.Object3D[] = [];

  const addWheel = (x: number, y: number, z: number, r: number) => {
    const wg = new THREE.Group();
    wg.position.set(x, y, z);
    const tire = sh(new THREE.Mesh(new THREE.TorusGeometry(r, 0.055, 8, 20), wheelMat));
    tire.rotation.y = Math.PI / 2;
    const hub = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), rimMat);
    wg.add(tire, hub);
    bike.add(wg);
    wheels.push(wg);
  };

  addWheel(0, 0.34, 0.48, 0.32); // front
  addWheel(0, 0.34, -0.48, 0.32); // rear
  // Training wheels ("rodinhas")
  addWheel(-0.34, 0.16, -0.48, 0.14);
  addWheel(0.34, 0.16, -0.48, 0.14);

  // Frame tubes
  const barTop = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.9, 8), frameMat));
  barTop.rotation.x = Math.PI / 2;
  barTop.position.set(0, 0.62, 0);
  const stem = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.58, 8), frameMat));
  stem.position.set(0, 0.66, 0.44);
  stem.rotation.x = -0.18;
  const handlebar = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.62, 8), rimMat));
  handlebar.rotation.z = Math.PI / 2;
  handlebar.position.set(0, 0.92, 0.38);
  const seat = sh(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.32), yarn('#e56a9c', 1, 1)));
  seat.position.set(0, 0.72, -0.34);

  // Front woven basket
  const basket = sh(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.22, 0.22), woodMaterial('#c9945a', 0.8)));
  basket.position.set(0, 0.78, 0.6);

  bike.add(barTop, stem, handlebar, seat, basket);
  parent.add(bike);
  return wheels;
}

function buildBallPitAndBall(ballPitParent: THREE.Object3D, ballParent: THREE.Object3D): THREE.Group {
  // Ball pit ("piscina de bolinhas") using InstancedMesh for crisp performance
  const pit = new THREE.Group();
  pit.position.set(-7.1, 0.04, -3.8);

  const ringMat = yarn('#3c8fd0', 10, 2);
  const rim = sh(new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.26, 14, 36), ringMat));
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.28;
  pit.add(rim);

  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.08, 32), yarn('#f6e7b8', 4, 4));
  base.position.y = 0.04;
  pit.add(base);

  const ballColors = ['#e56a9c', '#f2b828', '#5aa83a', '#3c8fd0', '#f08a2a', '#7a4ab5', '#25a99c'];
  const count = 48;
  const instGeo = new THREE.SphereGeometry(0.18, 12, 10);
  const instMat = new THREE.MeshStandardMaterial({ roughness: 0.42, metalness: 0.02 });
  const balls = new THREE.InstancedMesh(instGeo, instMat, count);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const layer = i < 28 ? 0 : 1;
    const r = ((i * 0.37) % 1) * (layer === 0 ? 0.92 : 0.72);
    const a = i * 2.39996;
    const sc = 0.88 + ((i * 7) % 10) * 0.022;
    dummy.position.set(Math.cos(a) * r, layer === 0 ? 0.22 : 0.44, Math.sin(a) * r);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    balls.setMatrixAt(i, dummy.matrix);
    color.set(ballColors[i % ballColors.length]);
    balls.setColorAt(i, color);
  }
  balls.instanceMatrix.needsUpdate = true;
  if (balls.instanceColor) balls.instanceColor.needsUpdate = true;
  balls.computeBoundingSphere();
  pit.add(balls);
  ballPitParent.add(pit);

  // Big bouncing crochet beach ball ("bola") in the central park
  const ballMesh = new THREE.Group();
  ballMesh.position.set(-1.9, 0.38, -2.5);
  ell(ballMesh, '#e56a9c', [0, 0, 0], 0.34);
  for (let i = 0; i < 4; i++) {
    const stripe = new THREE.Mesh(
      new THREE.TorusGeometry(0.345, 0.04, 8, 24),
      yarn(i % 2 === 0 ? '#f2b828' : '#3c8fd0', 4, 1)
    );
    stripe.rotation.y = (i * Math.PI) / 4;
    ballMesh.add(stripe);
  }
  ballParent.add(ballMesh);
  return ballMesh;
}

function buildPartyExtras(
  cakeParent: THREE.Object3D,
  giftParent: THREE.Object3D,
  balloonsParent: THREE.Object3D,
  kiteParent: THREE.Object3D
): Pick<
  PropsRig,
  | 'balloons'
  | 'kiteGroup'
  | 'cakeGroup'
  | 'cakeCandles'
  | 'cakeFlames'
  | 'giftGroup'
  | 'giftLidPivot'
  | 'giftSurpriseStar'
> {
  // 1. 3-tier Crochet Birthday Cake ("bolo de aniversário") right beside the party stage
  const cake = new THREE.Group();
  cake.position.set(-3.35, 0.04, 5.95);

  const stand = sh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.55, 0.22, 20), woodMaterial('#f2e4c4', 0.5))
  );
  stand.position.y = 0.11;
  const tier1 = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.42, 24), yarn('#f6d4dc', 5, 2)));
  tier1.position.y = 0.42;
  const tier2 = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.38, 24), yarn('#fff4d6', 4, 2)));
  tier2.position.y = 0.82;
  const tier3 = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.32, 20), yarn('#8fd8e8', 3, 2)));
  tier3.position.y = 1.16;
  cake.add(stand, tier1, tier2, tier3);

  // Frosting dots around tier rims
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI * 2) / 8;
    ell(cake, '#fff8ea', [Math.cos(a) * 0.66, 0.62, Math.sin(a) * 0.66], 0.075);
    ell(cake, '#e56a9c', [Math.cos(a) * 0.46, 1.0, Math.sin(a) * 0.46], 0.065);
  }

  // 3 glowing candles on top
  const cakeCandles: THREE.MeshStandardMaterial[] = [];
  const cakeFlames: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    const cx = Math.cos(a) * 0.14;
    const cz = Math.sin(a) * 0.14;
    const candle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, 0.28, 8),
      yarn(i === 0 ? '#f2b828' : i === 1 ? '#e56a9c' : '#3c8fd0', 1, 2)
    );
    candle.position.set(cx, 1.46, cz);
    cake.add(candle);

    const flameMat = new THREE.MeshStandardMaterial({
      color: '#ffe88a',
      emissive: '#ffaa22',
      emissiveIntensity: 1.4,
      roughness: 0.2,
    });
    cakeCandles.push(flameMat);
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), flameMat);
    flame.scale.set(0.8, 1.4, 0.8);
    flame.position.set(cx, 1.66, cz);
    cakeFlames.push(flame);
    cake.add(flame);
  }
  cakeParent.add(cake);

  // 2. Giant Wrapped Gift Box ("presente gigante") with articulated hinged lid + glowing star payoff!
  const gift = new THREE.Group();
  gift.position.set(3.45, 0.04, 5.95);
  gift.rotation.y = -0.3;

  const box = sh(new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.05, 1.18), yarn('#7a4ab5', 4, 3)));
  box.position.y = 0.525;
  const rib1 = sh(new THREE.Mesh(new THREE.BoxGeometry(1.22, 1.06, 0.2), yarn('#f2b828', 2, 3)));
  rib1.position.y = 0.53;
  const rib2 = sh(new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.06, 1.22), yarn('#f2b828', 2, 3)));
  rib2.position.y = 0.53;
  gift.add(box, rib1, rib2);

  // Surprise golden crochet star hidden inside until lid opens
  const giftSurpriseStar = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.36, 0),
    new THREE.MeshStandardMaterial({
      color: '#ffe04d',
      emissive: '#ffb81c',
      emissiveIntensity: 0.9,
      roughness: 0.28,
      metalness: 0.2,
    })
  );
  giftSurpriseStar.position.set(0, 0.65, 0);
  giftSurpriseStar.scale.setScalar(0.01);
  gift.add(giftSurpriseStar);

  // Hinged lid pivot at rear top edge so opening looks joyful & physically grounded
  const giftLidPivot = new THREE.Group();
  giftLidPivot.position.set(0, 1.04, -0.62);

  const lid = sh(new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.24, 1.28), yarn('#e56a9c', 4, 1)));
  lid.position.set(0, 0.08, 0.62);
  const lidRib1 = sh(new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.26, 0.2), yarn('#f2b828', 2, 1)));
  lidRib1.position.set(0, 0.08, 0.62);
  const lidRib2 = sh(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.26, 1.3), yarn('#f2b828', 2, 1)));
  lidRib2.position.set(0, 0.08, 0.62);
  giftLidPivot.add(lid, lidRib1, lidRib2);

  for (const s of [-1, 1]) {
    const loop = sh(
      new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.08, 10, 18), yarn('#f2b828', 3, 1))
    );
    loop.position.set(s * 0.26, 0.36, 0.62);
    loop.rotation.y = s * 0.2;
    loop.rotation.z = s * 0.45;
    giftLidPivot.add(loop);
  }
  gift.add(giftLidPivot);
  giftParent.add(gift);

  // 3. Balloon bouquets ("balões") flanking the party stage
  const balloons: Array<{ group: THREE.Group; basePos: THREE.Vector3; phase: number }> = [];
  const stringMat = new THREE.MeshStandardMaterial({ color: '#efe0be', roughness: 0.9 });
  const bSpecs: Array<[number, number, number, string]> = [
    [-2.65, 3.1, 4.4, '#e56a9c'],
    [-2.95, 3.55, 4.1, '#f2b828'],
    [-2.35, 3.45, 4.0, '#3c8fd0'],
    [2.65, 3.15, 4.4, '#5aa83a'],
    [2.98, 3.6, 4.1, '#f08a2a'],
    [2.32, 3.45, 4.0, '#7a4ab5'],
  ];
  bSpecs.forEach(([bx, by, bz, col], idx) => {
    const g = new THREE.Group();
    const basePos = new THREE.Vector3(bx, by, bz);
    g.position.copy(basePos);
    const balloon = sh(
      new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 18, 16),
        new THREE.MeshPhysicalMaterial({
          color: col,
          roughness: 0.25,
          metalness: 0.02,
          clearcoat: 0.6,
          sheen: 0.4,
        })
      )
    );
    balloon.scale.set(0.92, 1.15, 0.92);
    g.add(balloon);

    const str = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, by - 0.15, 6), stringMat);
    str.position.y = -(by - 0.15) / 2 - 0.28;
    g.add(str);

    balloonsParent.add(g);
    balloons.push({ group: g, basePos, phase: idx * 1.1 });
  });

  // 4. Colorful Crochet Kite ("pipa") soaring gently over the central park
  const kiteGroup = new THREE.Group();
  kiteGroup.position.set(4.5, 6.2, -3.5);
  const kShape = new THREE.Shape();
  kShape.moveTo(0, 0.85);
  kShape.lineTo(0.62, 0.1);
  kShape.lineTo(0, -0.78);
  kShape.lineTo(-0.62, 0.1);
  kShape.closePath();
  const kiteMesh = sh(
    new THREE.Mesh(
      new THREE.ExtrudeGeometry(kShape, { depth: 0.05, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02 }),
      yarn('#f08a2a', 3, 3)
    )
  );
  kiteGroup.add(kiteMesh);
  const kBarV = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.65, 0.08), woodMaterial('#f2d08a', 0.6));
  const kBarH = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.05, 0.08), woodMaterial('#f2d08a', 0.6));
  kBarH.position.y = 0.1;
  kiteGroup.add(kBarV, kBarH);

  // Flowing kite tail with colorful bows
  const bowColors = ['#e56a9c', '#f2b828', '#3c8fd0', '#5aa83a'];
  for (let i = 0; i < 4; i++) {
    ell(kiteGroup, bowColors[i], [Math.sin(i * 0.9) * 0.22, -1.1 - i * 0.36, 0], [0.16, 0.08, 0.05]);
  }
  const kiteLine = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, 6.5, 6),
    stringMat
  );
  kiteLine.position.set(-0.6, -3.1, 0.6);
  kiteLine.rotation.z = -0.18;
  kiteLine.rotation.x = 0.15;
  kiteGroup.add(kiteLine);

  kiteParent.add(kiteGroup);

  return {
    balloons,
    kiteGroup,
    cakeGroup: cake,
    cakeCandles,
    cakeFlames,
    giftGroup: gift,
    giftLidPivot,
    giftSurpriseStar,
  };
}

function buildUmbrellaLanternsAndIceCream(
  umbrellaParent: THREE.Object3D,
  lanternsParent: THREE.Object3D,
  iceCreamParent: THREE.Object3D
): { lanternBulbMats: THREE.MeshStandardMaterial[]; iceCreamStandPos: THREE.Vector3 } {
  // 1. Striped Crochet Park Umbrella ("guarda-chuva") near the fountain bench
  const umb = new THREE.Group();
  umb.position.set(2.45, 0.04, 3.05);
  const pole = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 2.3, 10), woodMaterial('#6e4424', 0.72)));
  pole.position.y = 1.15;
  umb.add(pole);

  const canopyColors = ['#e56a9c', '#fbf6ea'];
  for (let i = 0; i < 8; i++) {
    const wedge = sh(
      new THREE.Mesh(
        new THREE.ConeGeometry(1.38, 0.56, 8, 1, false, (i * Math.PI * 2) / 8, Math.PI / 4 + 0.02),
        yarn(canopyColors[i % 2], 2, 2)
      )
    );
    wedge.position.y = 2.28;
    umb.add(wedge);
  }
  umbrellaParent.add(umb);

  // 2. Cozy hanging Crochet Lanterns ("lanterna") along the park entrance & near houses
  const lanternBulbMats: THREE.MeshStandardMaterial[] = [];
  const lanternSpots: Array<[number, number]> = [
    [1.45, 8.95],
    [-2.5, 8.5],
    [6.6, 5.9],
    [-6.6, 5.9],
    [0, 12.9],
    [9.4, -8.8],
  ];
  for (const [lx, lz] of lanternSpots) {
    const lg = new THREE.Group();
    lg.position.set(lx, 0.04, lz);
    const stand = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 1.35, 8), woodMaterial('#5e3b20', 0.75)));
    stand.position.y = 0.675;
    const arm = sh(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.05), woodMaterial('#5e3b20', 0.75)));
    arm.position.set(0.18, 1.32, 0);
    const bulbMat = new THREE.MeshStandardMaterial({
      color: '#fff2be',
      emissive: '#ffbc48',
      emissiveIntensity: 0.75,
      roughness: 0.25,
    });
    lanternBulbMats.push(bulbMat);
    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.26, 8), bulbMat);
    lantern.position.set(0.34, 1.12, 0);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.1, 8), yarn('#d63c2a', 1, 1));
    cap.position.set(0.34, 1.29, 0);
    lg.add(stand, arm, lantern, cap);
    lanternsParent.add(lg);
  }

  // 3. Ice Cream Stand ("barraquinha de sorvete") beside the circular wool road
  const stand = new THREE.Group();
  const standPos = new THREE.Vector3(8.4, 0.04, 4.8);
  stand.position.copy(standPos);
  stand.rotation.y = -Math.PI / 2;

  const counter = sh(new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.05, 1.05), yarn('#f6e7d4', 4, 2)));
  counter.position.y = 0.525;
  const counterTop = sh(new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.12, 1.2), woodMaterial('#c98f58', 0.62)));
  counterTop.position.y = 1.08;
  stand.add(counter, counterTop);

  // Corner posts holding striped awning
  for (const sx of [-0.98, 0.98]) {
    for (const sz of [-0.46, 0.46]) {
      const p = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.35, 8), woodMaterial('#7e4f2b', 0.72)));
      p.position.set(sx, 1.72, sz);
      stand.add(p);
    }
  }

  // Striped pink & cream awning
  for (let i = 0; i < 6; i++) {
    const x = -0.98 + i * 0.39;
    const stripe = sh(
      new THREE.Mesh(
        new THREE.BoxGeometry(0.39, 0.14, 1.55),
        yarn(i % 2 === 0 ? '#e56a9c' : '#fff7e6', 2, 2)
      )
    );
    stripe.position.set(x, 2.42, 0.06);
    stripe.rotation.x = 0.18;
    stand.add(stripe);
  }

  // Sign board ("Sorvetes!")
  const signTex = makeSignTexture('Sorvetes!', '#25a99c', '#fff7e8');
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(1.75, 0.48),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.5 })
  );
  sign.position.set(0, 2.75, 0.62);
  stand.add(sign);

  // Giant decorative crochet ice cream cone on the roof
  cone(stand, '#d8a262', [1.18, 2.6, 0], 0.22, 0.58, [Math.PI, 0, 0]);
  ell(stand, '#e56a9c', [1.18, 2.95, 0], 0.24);
  ell(stand, '#fff3cf', [1.18, 3.22, 0], 0.2);

  // Display scoops on the counter
  ['#e56a9c', '#5aa83a', '#f2b828', '#3c8fd0'].forEach((sc, i) => {
    const x = -0.66 + i * 0.44;
    cone(stand, '#d8a262', [x, 1.25, 0.2], 0.08, 0.22, [Math.PI, 0, 0]);
    ell(stand, sc, [x, 1.4, 0.2], 0.095);
  });

  iceCreamParent.add(stand);

  return { lanternBulbMats, iceCreamStandPos: standPos };
}

export function createVillageProps(scene: THREE.Scene): PropsRig {
  const toggleGroups: Partial<Record<PropKey, THREE.Group>> = {};

  const makeSlot = (key: PropKey): THREE.Group => {
    const grp = new THREE.Group();
    grp.visible = false; // Stored without deleting — turn on anytime in Objetos
    scene.add(grp);
    toggleGroups[key] = grp;
    return grp;
  };

  const cart = buildCart(makeSlot('cart'));
  const train = buildCountingTrain(makeSlot('train'));
  const boatGroup = buildPondBoat(makeSlot('boat'));
  const bikeWheels = buildBicycle(makeSlot('bike'));
  buildPondBridge(makeSlot('bridge'));
  const ballMesh = buildBallPitAndBall(makeSlot('ballPit'), makeSlot('ball'));
  const party = buildPartyExtras(
    makeSlot('cake'),
    makeSlot('gift'),
    makeSlot('balloons'),
    makeSlot('kite')
  );
  const { lanternBulbMats, iceCreamStandPos } = buildUmbrellaLanternsAndIceCream(
    makeSlot('umbrella'),
    makeSlot('lanterns'),
    makeSlot('iceCream')
  );

  return {
    ...cart,
    cartAngle: 0.25,
    cartHonkBounce: 0,
    ...train,
    trainAngle: -1.1,
    boatGroup,
    bikeWheels,
    ballMesh,
    ...party,
    lanternBulbMats,
    iceCreamStandPos,
    toggleGroups,
  };
}

export function updatePropsAnimations(
  rig: PropsRig,
  dt: number,
  t: number,
  options: {
    cartMoving: boolean;
    cartHeadlights: boolean;
    trainRunning: boolean;
    mood: 'morning' | 'golden' | 'party';
    reduceMotion: boolean;
    objectStates?: Partial<Record<PropKey, ObjectStateId>>;
  }
) {
  const m = options.reduceMotion ? 0 : 1;
  const states = options.objectStates ?? {};

  // 1. Cart moving along the outer lane of the circular wool road with spinning wheels
  const cartRadius = VILLAGE_RADII.road + 0.46;
  const cartAngularSpeed = options.cartMoving ? 0.24 * m : 0;
  rig.cartAngle += cartAngularSpeed * dt;
  const cx = Math.sin(rig.cartAngle) * cartRadius;
  const cz = Math.cos(rig.cartAngle) * cartRadius;
  rig.cartHonkBounce = Math.max(0, rig.cartHonkBounce - dt * 2.8);
  const honkHop = Math.sin(rig.cartHonkBounce * Math.PI * 3) * 0.14 * rig.cartHonkBounce;
  rig.cartGroup.position.set(cx, 0.055 + Math.abs(honkHop), cz);
  rig.cartGroup.rotation.y = rig.cartAngle + Math.PI / 2;

  const cartWheelDelta = (cartAngularSpeed * cartRadius * dt) / 0.26;
  for (const w of rig.cartWheels) {
    w.rotation.x += cartWheelDelta;
  }

  // Headlights ("farol na revelação")
  const headlightOn = options.cartHeadlights || options.mood === 'party';
  rig.cartHeadlightMats.forEach((mat) => {
    mat.emissiveIntensity = headlightOn ? 1.85 : 0.18;
  });
  rig.cartHeadlightSpots.forEach((sp) => {
    sp.intensity = headlightOn ? 4.2 : 0;
  });

  // 2. Counting Train rolling along the inner lane of the circular wool road
  const trainRadius = VILLAGE_RADII.road - 0.5;
  const trainAngularSpeed = options.trainRunning ? -0.18 * m : 0;
  rig.trainAngle += trainAngularSpeed * dt;
  const trainWheelDelta = (Math.abs(trainAngularSpeed) * trainRadius * dt) / 0.2;

  for (const car of rig.trainCars) {
    const a = rig.trainAngle + car.angleOffset;
    const tx = Math.sin(a) * trainRadius;
    const tz = Math.cos(a) * trainRadius;
    car.group.position.set(tx, 0.055, tz);
    car.group.rotation.y = a - Math.PI / 2;
    for (const w of car.wheels) {
      w.rotation.x += trainWheelDelta;
    }
  }
  rig.trainSmoke.forEach((puff, idx) => {
    const cyc = (t * 0.9 + idx * 0.33) % 1;
    puff.position.y = 1.48 + cyc * 0.9;
    puff.position.z = 0.44 - cyc * 0.55;
    puff.scale.setScalar(0.55 + Math.sin(cyc * Math.PI) * 0.7);
  });

  // 3. Sailboat gliding gently inside the duck pond
  const boatA = -t * 0.32 * m + 1.2;
  rig.boatGroup.position.set(
    -4.4 + Math.cos(boatA) * 1.15,
    0.04 + Math.sin(t * 2.4) * 0.02 * m,
    2.2 + Math.sin(boatA) * 0.85
  );
  rig.boatGroup.rotation.y = -boatA;
  rig.boatGroup.rotation.z = Math.sin(t * 2.1) * 0.05 * m;

  // 4. Park beach ball (extra lively when state is 'quicando')
  const ballBoost = states.ball === 'quicando' ? 1.8 : 1.0;
  rig.ballMesh.position.y = 0.38 + Math.abs(Math.sin(t * 3.2 * ballBoost)) * (0.48 * ballBoost) * m;
  rig.ballMesh.rotation.y += dt * 0.9 * ballBoost * m;
  rig.ballMesh.rotation.x += dt * 0.6 * ballBoost * m;

  // 5. Giant gift box state: fechado | fechado-balancando | abrindo | aberto
  const giftState = states.gift ?? 'fechado';
  const lerpK = 1 - Math.exp(-5.5 * dt);
  if (giftState === 'fechado-balancando') {
    rig.giftGroup.rotation.z = Math.sin(t * 14) * 0.09 * m;
    rig.giftGroup.position.y = 0.04 + Math.abs(Math.sin(t * 7)) * 0.08 * m;
    rig.giftLidPivot.rotation.x = THREE.MathUtils.lerp(rig.giftLidPivot.rotation.x, -0.14 * Math.abs(Math.sin(t * 8)), lerpK);
    rig.giftSurpriseStar.scale.setScalar(THREE.MathUtils.lerp(rig.giftSurpriseStar.scale.x, 0.01, lerpK));
  } else if (giftState === 'abrindo' || giftState === 'aberto') {
    rig.giftGroup.rotation.z = THREE.MathUtils.lerp(rig.giftGroup.rotation.z, 0, lerpK);
    rig.giftGroup.position.y = THREE.MathUtils.lerp(rig.giftGroup.position.y, 0.04, lerpK);
    const targetLid = giftState === 'aberto' ? -1.85 : -0.95;
    rig.giftLidPivot.rotation.x = THREE.MathUtils.lerp(rig.giftLidPivot.rotation.x, targetLid, lerpK);
    const targetStarY = giftState === 'aberto' ? 1.72 + Math.sin(t * 3.4) * 0.14 * m : 1.15;
    const targetStarScale = giftState === 'aberto' ? 1.05 : 0.65;
    rig.giftSurpriseStar.position.y = THREE.MathUtils.lerp(rig.giftSurpriseStar.position.y, targetStarY, lerpK);
    rig.giftSurpriseStar.scale.setScalar(THREE.MathUtils.lerp(rig.giftSurpriseStar.scale.x, targetStarScale, lerpK));
    rig.giftSurpriseStar.rotation.y += dt * 1.9 * m;
    rig.giftSurpriseStar.rotation.x = Math.sin(t * 2.2) * 0.2 * m;
  } else {
    rig.giftGroup.rotation.z = THREE.MathUtils.lerp(rig.giftGroup.rotation.z, 0, lerpK);
    rig.giftGroup.position.y = THREE.MathUtils.lerp(rig.giftGroup.position.y, 0.04, lerpK);
    rig.giftLidPivot.rotation.x = THREE.MathUtils.lerp(rig.giftLidPivot.rotation.x, 0, lerpK);
    rig.giftSurpriseStar.scale.setScalar(THREE.MathUtils.lerp(rig.giftSurpriseStar.scale.x, 0.01, lerpK));
  }

  // 6. Bobbing party balloons
  for (const b of rig.balloons) {
    b.group.position.y = b.basePos.y + Math.sin(t * 2.1 + b.phase) * 0.16 * m;
    b.group.position.x = b.basePos.x + Math.sin(t * 1.3 + b.phase) * 0.08 * m;
  }

  // 7. Soaring kite breeze wobble
  rig.kiteGroup.position.y = 6.2 + Math.sin(t * 1.8) * 0.32 * m;
  rig.kiteGroup.rotation.z = Math.sin(t * 1.4) * 0.16 * m;
  rig.kiteGroup.rotation.y = Math.sin(t * 0.9) * 0.2 * m;

  // 8. Cake candles (support blowing out with 'velas-apagadas') & cozy lanterns
  const candlesOut = states.cake === 'velas-apagadas';
  rig.cakeCandles.forEach((mat, i) => {
    const targetEmissive = candlesOut ? 0.0 : 1.15 + Math.sin(t * 11 + i * 2) * 0.35 * m;
    mat.emissiveIntensity = THREE.MathUtils.lerp(mat.emissiveIntensity, targetEmissive, lerpK);
  });
  rig.cakeFlames.forEach((fl) => {
    const sy = candlesOut ? 0.01 : 1.4;
    const sx = candlesOut ? 0.01 : 0.8;
    fl.scale.x = THREE.MathUtils.lerp(fl.scale.x, sx, lerpK);
    fl.scale.y = THREE.MathUtils.lerp(fl.scale.y, sy, lerpK);
    fl.scale.z = THREE.MathUtils.lerp(fl.scale.z, sx, lerpK);
  });

  const lanternGlow = options.mood === 'party' ? 1.55 : options.mood === 'golden' ? 1.05 : 0.42;
  rig.lanternBulbMats.forEach((mat) => {
    mat.emissiveIntensity = THREE.MathUtils.lerp(mat.emissiveIntensity, lanternGlow, 1 - Math.exp(-3 * dt));
  });
}
