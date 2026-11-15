import * as THREE from "three";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone as cloneSkeleton } from "three/examples/jsm/utils/SkeletonUtils.js";

export const WIZARD_GLB_URL =
  "https://cdn.jsdelivr.net/gh/mrdoob/three.js@r150/examples/models/gltf/Soldier.glb";
export const MONSTER_GOLEM_GLB_URL =
  "https://cdn.jsdelivr.net/gh/mrdoob/three.js@r150/examples/models/gltf/RobotExpressive/RobotExpressive.glb";
export const MONSTER_HOUND_GLB_URL =
  "https://cdn.jsdelivr.net/gh/KhronosGroup/glTF-Sample-Assets@main/Models/Fox/glTF-Binary/Fox.glb";
export const MONSTER_RAVEN_GLB_URL =
  "https://cdn.jsdelivr.net/gh/mrdoob/three.js@r150/examples/models/gltf/Stork.glb";
export const MONSTER_CHARGER_GLB_URL =
  "https://cdn.jsdelivr.net/gh/mrdoob/three.js@r150/examples/models/gltf/Horse.glb";

export type MonsterKind = "golem" | "hound" | "raven" | "charger" | "boss";

export interface StageWaveEntry {
  kind: MonsterKind;
  count: number;
}

export interface StageDefinition {
  id: number;
  title: string;
  subtitle: string;
  isBoss?: boolean;
  waves: StageWaveEntry[];
}

export const STAGES: StageDefinition[] = [
  {
    id: 1,
    title: "第 1 關 · 墓園初醒",
    subtitle: "鐵甲魔像試煉",
    waves: [{ kind: "golem", count: 5 }]
  },
  {
    id: 2,
    title: "第 2 關 · 暗影獵群",
    subtitle: "高速暗影魔狼突襲",
    waves: [
      { kind: "hound", count: 4 },
      { kind: "golem", count: 3 }
    ]
  },
  {
    id: 3,
    title: "第 3 關 · 虛空夜梟",
    subtitle: "空中冥鴉遠程彈幕",
    waves: [
      { kind: "raven", count: 4 },
      { kind: "golem", count: 4 }
    ]
  },
  {
    id: 4,
    title: "第 4 關 · 深淵獄卒長",
    subtitle: "首領登場 · 近戰重擊與暗影彈",
    isBoss: true,
    waves: [
      { kind: "boss", count: 1 },
      { kind: "hound", count: 3 },
      { kind: "raven", count: 2 }
    ]
  },
  {
    id: 5,
    title: "第 5 關 · 夢魘騎兵",
    subtitle: "亡靈夢魘高速衝鋒",
    waves: [
      { kind: "charger", count: 4 },
      { kind: "hound", count: 4 }
    ]
  },
  {
    id: 6,
    title: "第 6 關 · 幽冥法陣",
    subtitle: "空陸混合圍攻",
    waves: [
      { kind: "raven", count: 5 },
      { kind: "golem", count: 4 },
      { kind: "charger", count: 2 }
    ]
  },
  {
    id: 7,
    title: "第 7 關 · 煉獄狂潮",
    subtitle: "全魔物軍團總攻",
    waves: [
      { kind: "golem", count: 4 },
      { kind: "hound", count: 4 },
      { kind: "raven", count: 4 },
      { kind: "charger", count: 2 }
    ]
  },
  {
    id: 8,
    title: "第 8 關 · 終焉深淵魔王",
    subtitle: "最終首領 · 暗黑領主降臨",
    isBoss: true,
    waves: [
      { kind: "boss", count: 1 },
      { kind: "charger", count: 3 },
      { kind: "raven", count: 4 },
      { kind: "hound", count: 3 }
    ]
  }
];

export interface WizardRig {
  group: THREE.Group;
  fallbackGroup: THREE.Group;
  gltfContainer: THREE.Group;
  staffPivot: THREE.Group;
  staffCrystal: THREE.Mesh;
  staffCrystalMat: THREE.MeshBasicMaterial;
  eyeMat: THREE.MeshBasicMaterial;
  visorMat: THREE.MeshStandardMaterial | null;
  overloadRing: THREE.Mesh;
  overloadRingMat: THREE.MeshBasicMaterial;
  wardShield: THREE.Mesh;
  wardShieldMat: THREE.MeshBasicMaterial;
  mixer: THREE.AnimationMixer | null;
  idleAction: THREE.AnimationAction | null;
  castAction: THREE.AnimationAction | null;
  rightArmBone: THREE.Object3D | null;
  rightForeArmBone: THREE.Object3D | null;
  spineBone: THREE.Object3D | null;
  activeAnim: "idle" | "cast";
  castAnimTimer: number;
  usingGltf: boolean;
}

export interface MonsterMaterialRecord {
  mat: THREE.MeshStandardMaterial;
  origColor: THREE.Color;
  origEmissive: THREE.Color;
  origEmissiveIntensity: number;
  origTransparent: boolean;
  origOpacity: number;
}

export interface FallbackLeg {
  hip: THREE.Group;
  side: number;
  baseYaw: number;
  phase: number;
}

export interface MonsterEntity {
  kind: MonsterKind;
  stageScale: number;
  group: THREE.Group;
  visualRoot: THREE.Group;
  bodyPivot: THREE.Group;
  materials: MonsterMaterialRecord[];
  legs: FallbackLeg[];
  slowOverlayMesh: THREE.Mesh;
  slowOverlayMat: THREE.ShaderMaterial;
  mixer: THREE.AnimationMixer | null;
  walkAction: THREE.AnimationAction | null;
  attackAction: THREE.AnimationAction | null;
  idleAction: THREE.AnimationAction | null;
  currentAnim: "walk" | "attack" | "idle";
  attackCooldown: number;
  attackRange: number;
  attackDamage: number;
  isRanged: boolean;
  hoverHeight: number;
  hpBarGroup: THREE.Group;
  hpFrameMat: THREE.ShaderMaterial;
  hpBgMat: THREE.ShaderMaterial;
  hpFill: THREE.Mesh;
  hpFillMat: THREE.ShaderMaterial;
  hp: number;
  maxHp: number;
  hitFlash: number;
  shake: number;
  shakeOffsetX: number;
  shakeOffsetZ: number;
  vx: number;
  vz: number;
  baseSpeed: number;
  speed: number;
  slowTimer: number;
  phase: number;
  usingGltf: boolean;
}

export interface MonsterGltfTemplate {
  scene: THREE.Group;
  animations: THREE.AnimationClip[];
  hasSkinnedMesh: boolean;
}

export type MonsterTemplateMap = Record<MonsterKind, MonsterGltfTemplate | null>;

export interface PixelLootDrop {
  root: THREE.Group;
  weaponMesh: THREE.Group;
  beam: THREE.Mesh;
  ring: THREE.Mesh;
  beamColor: number;
  vx: number;
  vy: number;
  vz: number;
  landed: boolean;
  age: number;
  mats: THREE.Material[];
}

export interface MonolithTarget {
  group: THREE.Group;
  crystal: THREE.Mesh;
  crystalMat: THREE.MeshStandardMaterial;
  pos: THREE.Vector3;
  baseY: number;
  phase: number;
  hitFlash: number;
  shake: number;
}

const SLOW_OVERLAY_VERT = `
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vNormalView = normalize(normalMatrix * normal);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const SLOW_OVERLAY_FRAG = `
  uniform float uTime;
  uniform float uSlowAlpha;
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  varying vec2 vUv;

  void main() {
    if (uSlowAlpha <= 0.005) discard;
    vec3 viewDir = normalize(-vViewPos);
    float rim = 1.0 - max(0.0, dot(viewDir, normalize(vNormalView)));
    float fresnel = pow(rim, 1.65);

    float wave = 0.5 + 0.5 * sin(vUv.y * 26.0 - uTime * 7.5 + sin(vUv.x * 12.0));
    float iceGrid = smoothstep(0.65, 1.0, wave) * 0.35;

    vec3 iceCore = vec3(0.35, 0.78, 1.0);
    vec3 frostEdge = vec3(0.75, 0.95, 1.0);
    vec3 col = mix(iceCore, frostEdge, clamp(fresnel + iceGrid, 0.0, 1.0));

    float alpha = (0.18 + fresnel * 0.58 + iceGrid * 0.28) * uSlowAlpha;
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.78));
  }
`;

const HP_FRAME_VERT = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const HP_FRAME_FRAG = `
  uniform float uIsBoss;
  varying vec2 vUv;
  void main() {
    // Sleek dark-fantasy forged iron & bronze frame with tapered gothic finial ends
    vec2 centered = vUv - 0.5;
    float absX = abs(centered.x);
    float absY = abs(centered.y);

    // Tapered spearhead/hex silhouette at left and right ends
    float taper = max(0.0, absX - 0.43) * 1.95;
    float outerBoundY = 0.5 - taper;
    if (absY > outerBoundY) discard;

    float edgeAlpha = smoothstep(outerBoundY, outerBoundY - 0.045, absY) *
                      smoothstep(0.5, 0.482, absX);

    // Beveled inner window edge & double-border trim
    float innerMask = step(absX, 0.435) * step(absY, 0.31);
    float innerRim = smoothstep(0.28, 0.36, absY) + smoothstep(0.415, 0.45, absX);
    float outerRim = smoothstep(outerBoundY - 0.11, outerBoundY - 0.02, absY) +
                     smoothstep(0.445, 0.492, absX);
    float border = clamp(max(innerRim, outerRim), 0.0, 1.0);

    // End-cap diamond studs + center gothic crest notch
    float studDist = length(vec2((absX - 0.455) * 6.5, centered.y * 2.2));
    float endStud = smoothstep(0.28, 0.07, studDist);
    float centerCrest = smoothstep(0.028, 0.005, absX) * step(0.26, absY);
    float filigree = clamp(endStud + centerCrest * 0.85, 0.0, 1.0);

    vec3 forgedIron = vec3(0.065, 0.058, 0.095);
    vec3 trimCol = uIsBoss > 0.5 ? vec3(0.88, 0.63, 0.20) : vec3(0.52, 0.41, 0.25);
    vec3 highlightCol = uIsBoss > 0.5 ? vec3(1.0, 0.86, 0.46) : vec3(0.78, 0.64, 0.40);

    vec3 col = mix(forgedIron, trimCol, border * 0.88);
    col = mix(col, highlightCol, filigree * 0.9);

    // Directional top metallic bevel & bottom shadow
    float topBevel = smoothstep(0.55, 0.92, vUv.y) * 0.16;
    float botShade = smoothstep(0.45, 0.08, vUv.y) * 0.08;
    col += topBevel * border - botShade;
    col *= mix(1.0, 0.35, innerMask * 0.65);

    gl_FragColor = vec4(col, 0.96 * edgeAlpha);
  }
`;

const HP_BG_FRAG = `
  uniform float uIsBoss;
  varying vec2 vUv;
  void main() {
    // Recessed dark obsidian trough with fine etched diagonal/vertical notches & inner frame border
    float topEdge = smoothstep(0.0, 0.18, vUv.y);
    float botEdge = smoothstep(1.0, 0.82, vUv.y);
    float sideEdge = smoothstep(0.0, 0.028, vUv.x) * smoothstep(1.0, 0.972, vUv.x);
    float innerBorder = 1.0 - (topEdge * botEdge * sideEdge);

    // Subtle dark etched stone/metal micro-scratches & diagonal cross-hatching
    float hatchA = sin((vUv.x * 165.0 + vUv.y * 18.0)) * 0.5 + 0.5;
    float hatchB = sin((vUv.x * 120.0 - vUv.y * 14.0)) * 0.5 + 0.5;
    float etchPattern = smoothstep(0.86, 0.99, hatchA) * 0.55 + smoothstep(0.90, 1.0, hatchB) * 0.45;
    float grain = fract(sin(dot(floor(vUv * vec2(128.0, 22.0)), vec2(12.9898, 78.233))) * 43758.5453) * 0.028;

    // Major segment notches (20% / 10% Boss) & minor upper/lower dark tick etchings
    float segments = uIsBoss > 0.5 ? 10.0 : 5.0;
    float endMask = step(0.025, vUv.x) * step(vUv.x, 0.975);
    float majorPos = abs(fract(vUv.x * segments) - 0.5);
    float majorNotch = (1.0 - smoothstep(0.0, 0.055, abs(fract(vUv.x * segments + 0.5) - 0.5))) * endMask;
    float minorNotch = (1.0 - smoothstep(0.0, 0.038, majorPos)) * (step(0.62, vUv.y) + step(vUv.y, 0.34));

    vec3 base = vec3(0.042, 0.038, 0.062) + grain;
    base *= (0.58 + 0.42 * topEdge * botEdge * sideEdge);
    base -= vec3(0.018, 0.015, 0.024) * etchPattern;

    vec3 darkEtch = vec3(0.010, 0.008, 0.016);
    vec3 rimEtch = uIsBoss > 0.5 ? vec3(0.36, 0.24, 0.12) : vec3(0.22, 0.18, 0.15);
    base = mix(base, darkEtch, clamp(majorNotch * 0.9 + minorNotch * 0.65, 0.0, 1.0));
    base = mix(base, rimEtch, innerBorder * 0.62);

    gl_FragColor = vec4(base, 0.95);
  }
`;

const HP_FILL_FRAG = `
  uniform float uRatio;
  uniform float uTime;
  uniform float uIsBoss;
  uniform float uHitFlash;
  varying vec2 vUv;

  void main() {
    if (vUv.x > uRatio) discard;

    float segments = uIsBoss > 0.5 ? 10.0 : 5.0;
    float endMask = step(0.025, vUv.x) * step(vUv.x, 0.975);
    float notch = (1.0 - smoothstep(0.0, 0.055, abs(fract(vUv.x * segments + 0.5) - 0.5))) * endMask;

    float topGloss = smoothstep(0.58, 0.95, vUv.y) * 0.24;
    float botShade = smoothstep(0.0, 0.32, vUv.y);
    float pulse = 0.90 + 0.10 * sin(uTime * 5.0 - vUv.x * 8.0);

    vec3 darkBlood = uIsBoss > 0.5 ? vec3(0.56, 0.04, 0.30) : vec3(0.60, 0.04, 0.07);
    vec3 brightEmber = uIsBoss > 0.5 ? vec3(1.0, 0.36, 0.16) : vec3(0.98, 0.24, 0.16);
    vec3 col = mix(darkBlood, brightEmber, vUv.x * 0.65 + vUv.y * 0.35) * pulse;
    col *= (0.66 + 0.34 * botShade);
    col += topGloss;

    // Bright tip edge at current HP frontier
    float tipGlow = smoothstep(0.026, 0.0, abs(vUv.x - uRatio)) * step(0.02, uRatio);
    col = mix(col, vec3(1.0, 0.86, 0.64), tipGlow * 0.78);

    // Subtle dark etched notches across the bar
    col = mix(col, vec3(0.11, 0.02, 0.03), notch * 0.58);
    col = mix(col, vec3(1.0, 0.92, 0.85), clamp(uHitFlash, 0.0, 1.0) * 0.68);

    gl_FragColor = vec4(col, 0.97);
  }
`;

export function createProceduralStoneTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const g = c.getContext("2d")!;

  g.fillStyle = "#1c1e26";
  g.fillRect(0, 0, size, size);

  const tileCount = 8;
  const tileSize = size / tileCount;
  for (let y = 0; y < tileCount; y++) {
    for (let x = 0; x < tileCount; x++) {
      const offset = (y % 2) * (tileSize * 0.5);
      const tx = (x * tileSize + offset) % size;
      const ty = y * tileSize;
      const shade = 28 + ((x * 37 + y * 53) % 16);
      g.fillStyle = `rgb(${shade}, ${shade + 2}, ${shade + 7})`;
      g.fillRect(tx + 2, ty + 2, tileSize - 4, tileSize - 4);
      if (tx + tileSize > size) {
        g.fillRect(tx - size + 2, ty + 2, tileSize - 4, tileSize - 4);
      }

      g.strokeStyle = "rgba(8, 9, 13, 0.58)";
      g.lineWidth = 1.5;
      g.beginPath();
      const cx = tx + tileSize * 0.3;
      const cy = ty + tileSize * 0.3;
      g.moveTo(cx, cy);
      g.lineTo(cx + ((x * 13) % 18) - 6, cy + ((y * 19) % 20) + 4);
      g.stroke();
    }
  }

  const imgData = g.getImageData(0, 0, size, size);
  const d = imgData.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = ((Math.sin(i * 12.9898) * 43758.5453) % 1) * 14 - 7;
    d[i] = Math.max(0, Math.min(255, d[i] + n));
    d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n));
    d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n));
  }
  g.putImageData(imgData, 0, 0);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 14);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function buildArenaEnvironment(
  scene: THREE.Scene,
  maxAnisotropy: number,
  enableShadows: boolean
): MonolithTarget[] {
  const floorTex = createProceduralStoneTexture(maxAnisotropy);
  const floorMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(96, 96),
    new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.84,
      metalness: 0.14,
      color: 0x9aa0b0
    })
  );
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.receiveShadow = enableShadows;
  scene.add(floorMesh);

  const daisBase = new THREE.Mesh(
    new THREE.CylinderGeometry(2.3, 2.7, 0.24, 8),
    new THREE.MeshStandardMaterial({
      color: 0x222531,
      roughness: 0.72,
      metalness: 0.28
    })
  );
  daisBase.position.y = 0.12;
  daisBase.receiveShadow = enableShadows;
  daisBase.castShadow = enableShadows;
  scene.add(daisBase);

  const daisRuneRing = new THREE.Mesh(
    new THREE.RingGeometry(1.75, 1.9, 32),
    new THREE.MeshBasicMaterial({
      color: 0x6b58a3,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.55
    })
  );
  daisRuneRing.rotation.x = -Math.PI / 2;
  daisRuneRing.position.y = 0.26;
  scene.add(daisRuneRing);

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x262936,
    roughness: 0.88,
    metalness: 0.1
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x454a5c,
    roughness: 0.5,
    metalness: 0.45
  });

  const propPositions = [
    { x: -13, z: -10, h: 4.6, type: "pillar" },
    { x: 13, z: -10, h: 5.2, type: "pillar" },
    { x: -14, z: 7, h: 3.4, type: "pillar" },
    { x: 14, z: 7, h: 4.1, type: "pillar" },
    { x: -19, z: -3, h: 5.0, type: "pillar" },
    { x: 19, z: -3, h: 4.4, type: "pillar" },
    { x: -6, z: -14, h: 2.2, type: "tomb" },
    { x: 6, z: -14, h: 2.4, type: "tomb" },
    { x: -10, z: 11, h: 2.0, type: "tomb" },
    { x: 10, z: 11, h: 2.1, type: "tomb" }
  ];

  propPositions.forEach((p, idx) => {
    if (p.type === "pillar") {
      const g = new THREE.Group();
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.55, 1.8), stoneMat);
      base.position.y = 0.275;
      base.castShadow = enableShadows;
      base.receiveShadow = enableShadows;

      const shaft = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, p.h, 1.15),
        stoneMat
      );
      shaft.position.y = 0.55 + p.h * 0.5;
      shaft.rotation.y = idx * 0.35;
      shaft.castShadow = enableShadows;
      shaft.receiveShadow = enableShadows;

      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.35, 1.45), trimMat);
      cap.position.y = 0.55 + p.h + 0.15;
      cap.castShadow = enableShadows;

      g.add(base, shaft, cap);
      g.position.set(p.x, 0, p.z);
      scene.add(g);
    } else {
      const g = new THREE.Group();
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.25, 0.9), trimMat);
      plinth.position.y = 0.125;
      plinth.castShadow = enableShadows;
      plinth.receiveShadow = enableShadows;

      const tomb = new THREE.Mesh(
        new THREE.BoxGeometry(1.35, p.h, 0.52),
        stoneMat
      );
      tomb.position.y = 0.25 + p.h * 0.5;
      tomb.rotation.z = ((idx % 3) - 1) * 0.06;
      tomb.castShadow = enableShadows;
      tomb.receiveShadow = enableShadows;

      g.add(plinth, tomb);
      g.position.set(p.x, 0, p.z);
      g.rotation.y = (idx % 2 === 0 ? 1 : -1) * 0.3;
      scene.add(g);
    }
  });

  const monolithTargets: MonolithTarget[] = [];
  [
    { x: -10.5, z: -8.5 },
    { x: 10.5, z: -8.5 },
    { x: -11.5, z: 4.5 },
    { x: 11.5, z: 4.5 }
  ].forEach((tc, i) => {
    const group = new THREE.Group();
    group.position.set(tc.x, 0, tc.z);

    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75, 0.95, 0.35, 6),
      stoneMat
    );
    pedestal.position.y = 0.175;
    pedestal.castShadow = enableShadows;
    pedestal.receiveShadow = enableShadows;

    const ring = new THREE.Mesh(
      new THREE.CylinderGeometry(0.82, 0.82, 0.08, 6),
      trimMat
    );
    ring.position.y = 0.36;
    group.add(pedestal, ring);

    const crystalMat = new THREE.MeshStandardMaterial({
      color: 0x3b2266,
      emissive: 0x5c24b8,
      emissiveIntensity: 0.9,
      roughness: 0.2,
      metalness: 0.65,
      flatShading: true
    });
    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.78, 0),
      crystalMat
    );
    crystal.scale.set(0.85, 1.85, 0.85);
    crystal.position.y = 1.9;
    crystal.castShadow = enableShadows;
    group.add(crystal);

    scene.add(group);
    monolithTargets.push({
      group,
      crystal,
      crystalMat,
      pos: new THREE.Vector3(tc.x, 1.8, tc.z),
      baseY: 1.9,
      phase: i * 1.3,
      hitFlash: 0,
      shake: 0
    });
  });

  return monolithTargets;
}

export function createWizardRig(
  scene: THREE.Scene,
  enableShadows: boolean
): WizardRig {
  const group = new THREE.Group();
  group.position.set(0, 0.24, 0);
  scene.add(group);

  const fallbackGroup = new THREE.Group();
  group.add(fallbackGroup);

  const tunicMat = new THREE.MeshStandardMaterial({
    color: 0x168b96,
    roughness: 0.65,
    metalness: 0.08
  });
  const capeMat = new THREE.MeshStandardMaterial({
    color: 0x1f1630,
    roughness: 0.72,
    metalness: 0.12
  });
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xd9a441,
    roughness: 0.3,
    metalness: 0.78
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xd49b76,
    roughness: 0.72
  });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.66, 1.25, 0.42), tunicMat);
  body.position.set(0, 0.82, 0);
  body.castShadow = enableShadows;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.54, 0.54), skinMat);
  head.position.set(0, 1.72, 0);
  head.castShadow = enableShadows;
  const hatBrim = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.09, 0.88), capeMat);
  hatBrim.position.set(0, 2.02, 0);
  const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.55, 6), capeMat);
  hatCone.position.set(0, 2.32, 0);
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.12, 0.45), goldTrimMat);
  belt.position.set(0, 0.74, 0);
  fallbackGroup.add(body, head, hatBrim, hatCone, belt);

  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff6a1a });
  const lEye = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.05), eyeMat);
  lEye.position.set(-0.13, 1.75, 0.27);
  const rEye = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.05), eyeMat);
  rEye.position.set(0.13, 1.75, 0.27);
  fallbackGroup.add(lEye, rEye);

  const staffPivot = new THREE.Group();
  staffPivot.position.set(0.48, 1.28, 0.08);
  fallbackGroup.add(staffPivot);

  const staffPole = new THREE.Mesh(
    new THREE.BoxGeometry(0.1, 1.9, 0.1),
    new THREE.MeshStandardMaterial({ color: 0x4a2f1d, roughness: 0.78 })
  );
  staffPole.position.set(0, 0.22, 0.46);
  staffPole.rotation.x = 0.22;
  staffPole.castShadow = enableShadows;
  staffPivot.add(staffPole);

  const staffCrystalMat = new THREE.MeshBasicMaterial({ color: 0xff6a1a });
  const staffCrystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.18, 0),
    staffCrystalMat
  );
  staffCrystal.position.set(0, 1.32, 0.72);
  staffPivot.add(staffCrystal);

  const gltfContainer = new THREE.Group();
  group.add(gltfContainer);

  const overloadRingMat = new THREE.MeshBasicMaterial({
    color: 0xc958ff,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending
  });
  const overloadRing = new THREE.Mesh(
    new THREE.RingGeometry(1.5, 1.75, 32),
    overloadRingMat
  );
  overloadRing.rotation.x = -Math.PI / 2;
  overloadRing.position.y = 0.08;
  group.add(overloadRing);

  // Brief glowing arcane ward bubble flashed when a monster strikes the wizard
  const wardShieldMat = new THREE.MeshBasicMaterial({
    color: 0x47d7ff,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const wardShield = new THREE.Mesh(
    new THREE.SphereGeometry(1.42, 18, 14),
    wardShieldMat
  );
  wardShield.position.y = 1.15;
  group.add(wardShield);

  return {
    group,
    fallbackGroup,
    gltfContainer,
    staffPivot,
    staffCrystal,
    staffCrystalMat,
    eyeMat,
    visorMat: null,
    overloadRing,
    overloadRingMat,
    wardShield,
    wardShieldMat,
    mixer: null,
    idleAction: null,
    castAction: null,
    rightArmBone: null,
    rightForeArmBone: null,
    spineBone: null,
    activeAnim: "idle",
    castAnimTimer: 0,
    usingGltf: false
  };
}

export function attachWizardGltf(
  rig: WizardRig,
  gltf: GLTF,
  enableShadows: boolean
): void {
  const modelRoot = gltf.scene;
  modelRoot.rotation.y = Math.PI;

  const box = new THREE.Box3().setFromObject(modelRoot);
  const size = new THREE.Vector3();
  box.getSize(size);
  const targetHeight = 2.25;
  const scaleFactor = size.y > 0.01 ? targetHeight / size.y : 1;
  modelRoot.scale.setScalar(scaleFactor);

  modelRoot.updateMatrixWorld(true);
  const scaledBox = new THREE.Box3().setFromObject(modelRoot);
  modelRoot.position.y -= scaledBox.min.y;

  let visorMat: THREE.MeshStandardMaterial | null = null;
  modelRoot.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      mesh.castShadow = enableShadows;
      mesh.receiveShadow = enableShadows;

      const mat = mesh.material as THREE.MeshStandardMaterial;
      if (mat && mat.isMeshStandardMaterial) {
        const nameLower = (mat.name || "").toLowerCase();
        if (nameLower.includes("visor")) {
          mat.emissive.setHex(0xff6a1a);
          mat.emissiveIntensity = 2.2;
          visorMat = mat;
        } else {
          mat.color.multiply(new THREE.Color(0x8fa0d8));
        }
      }
    }
  });

  let rightHandBone: THREE.Object3D | null = null;
  let rightArmBone: THREE.Object3D | null = null;
  let rightForeArmBone: THREE.Object3D | null = null;
  let spineBone: THREE.Object3D | null = null;

  modelRoot.traverse((obj) => {
    const n = obj.name.toLowerCase();
    if (
      n.includes("righthand") &&
      !n.includes("thumb") &&
      !n.includes("index") &&
      !n.includes("middle") &&
      !n.includes("ring") &&
      !n.includes("pinky")
    ) {
      rightHandBone = obj;
    } else if (n.endsWith("rightarm")) {
      rightArmBone = obj;
    } else if (n.endsWith("rightforearm")) {
      rightForeArmBone = obj;
    } else if (n.endsWith("spine2") || n.endsWith("spine1")) {
      spineBone = obj;
    }
  });

  rig.gltfContainer.add(modelRoot);
  rig.gltfContainer.updateMatrixWorld(true);

  if (rightHandBone) {
    const boneScale = new THREE.Vector3();
    (rightHandBone as THREE.Object3D).getWorldScale(boneScale);
    const invScale = 1 / Math.max(0.001, boneScale.x);

    const staffHolder = new THREE.Group();
    staffHolder.scale.setScalar(invScale);
    staffHolder.position.set(0, 0.02 * invScale, 0.02 * invScale);
    staffHolder.rotation.set(Math.PI * 0.42, 0, -0.15);

    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.04, 1.85, 8),
      new THREE.MeshStandardMaterial({
        color: 0x3f2616,
        roughness: 0.72,
        metalness: 0.25
      })
    );
    pole.position.y = 0.45;
    pole.castShadow = enableShadows;

    const ferrule = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.042, 0.16, 8),
      new THREE.MeshStandardMaterial({
        color: 0xd9a441,
        roughness: 0.28,
        metalness: 0.85
      })
    );
    ferrule.position.y = 1.38;

    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.16, 0),
      rig.staffCrystalMat
    );
    crystal.position.y = 1.6;

    staffHolder.add(pole, ferrule, crystal);
    (rightHandBone as THREE.Object3D).add(staffHolder);
    rig.staffCrystal = crystal;
  }

  const mixer = new THREE.AnimationMixer(modelRoot);
  const idleClip =
    THREE.AnimationClip.findByName(gltf.animations, "Idle") ||
    gltf.animations[0];
  const castClip =
    THREE.AnimationClip.findByName(gltf.animations, "Run") ||
    THREE.AnimationClip.findByName(gltf.animations, "Walk") ||
    idleClip;

  const idleAction = idleClip ? mixer.clipAction(idleClip) : null;
  const castAction = castClip ? mixer.clipAction(castClip) : null;

  if (idleAction) {
    idleAction.reset().setEffectiveWeight(1).play();
  }
  if (castAction && castAction !== idleAction) {
    castAction.setLoop(THREE.LoopRepeat, Infinity);
    castAction.timeScale = 1.45;
  }

  rig.fallbackGroup.visible = false;
  rig.visorMat = visorMat;
  rig.mixer = mixer;
  rig.idleAction = idleAction;
  rig.castAction = castAction;
  rig.rightArmBone = rightArmBone;
  rig.rightForeArmBone = rightForeArmBone;
  rig.spineBone = spineBone;
  rig.activeAnim = "idle";
  rig.usingGltf = true;
}

export function triggerWizardCastAnimation(rig: WizardRig): void {
  rig.castAnimTimer = 0.36;
  if (!rig.usingGltf || !rig.castAction || !rig.idleAction) return;
  if (rig.activeAnim !== "cast" && rig.castAction !== rig.idleAction) {
    rig.idleAction.fadeOut(0.08);
    rig.castAction.reset().fadeIn(0.08).play();
    rig.activeAnim = "cast";
  }
}

export function updateWizardAnimation(
  rig: WizardRig,
  dt: number,
  recoil: number,
  elapsedSec: number
): void {
  if (rig.castAnimTimer > 0) {
    rig.castAnimTimer = Math.max(0, rig.castAnimTimer - dt);
    if (
      rig.castAnimTimer === 0 &&
      rig.usingGltf &&
      rig.activeAnim === "cast" &&
      rig.castAction &&
      rig.idleAction &&
      rig.castAction !== rig.idleAction
    ) {
      rig.castAction.fadeOut(0.18);
      rig.idleAction.reset().fadeIn(0.18).play();
      rig.activeAnim = "idle";
    }
  }

  if (rig.usingGltf && rig.mixer) {
    rig.mixer.update(dt);
    const thrust = Math.sin(Math.min(1, recoil) * Math.PI);
    if (rig.rightArmBone) {
      rig.rightArmBone.rotation.x -= thrust * 0.75;
    }
    if (rig.rightForeArmBone) {
      rig.rightForeArmBone.rotation.x -= thrust * 0.55;
    }
    if (rig.spineBone) {
      rig.spineBone.rotation.x += thrust * 0.16;
    }
    rig.staffCrystal.rotation.y += dt * 3.6;
    rig.staffCrystal.rotation.x += dt * 1.4;
  } else {
    rig.staffPivot.rotation.x = recoil * 0.42;
    rig.staffCrystal.rotation.y += dt * 3.2;
    rig.staffCrystal.position.y = 1.32 + Math.sin(elapsedSec * 4.0) * 0.07;
  }
}

interface MonsterArchetypeConfig {
  targetHeight: number;
  maxHp: number;
  baseSpeed: number;
  attackRange: number;
  attackDamage: number;
  isRanged: boolean;
  hoverHeight: number;
  hpBarHeight: number;
  hpBarScale: number;
  overlayScale: [number, number, number];
  overlayCenterY: number;
}

export const MONSTER_CONFIGS: Record<MonsterKind, MonsterArchetypeConfig> = {
  golem: {
    targetHeight: 2.25,
    maxHp: 110,
    baseSpeed: 2.35,
    attackRange: 2.75,
    attackDamage: 10,
    isRanged: false,
    hoverHeight: 0,
    hpBarHeight: 2.65,
    hpBarScale: 1.0,
    overlayScale: [0.95, 1.32, 0.95],
    overlayCenterY: 1.15
  },
  hound: {
    targetHeight: 1.45,
    maxHp: 75,
    baseSpeed: 4.35,
    attackRange: 2.65,
    attackDamage: 8,
    isRanged: false,
    hoverHeight: 0,
    hpBarHeight: 1.85,
    hpBarScale: 0.92,
    overlayScale: [0.78, 0.85, 1.15],
    overlayCenterY: 0.78
  },
  raven: {
    targetHeight: 1.15,
    maxHp: 90,
    baseSpeed: 2.9,
    attackRange: 8.6,
    attackDamage: 9,
    isRanged: true,
    hoverHeight: 2.15,
    hpBarHeight: 3.35,
    hpBarScale: 0.95,
    overlayScale: [1.1, 0.72, 0.95],
    overlayCenterY: 2.2
  },
  charger: {
    targetHeight: 2.15,
    maxHp: 165,
    baseSpeed: 3.7,
    attackRange: 2.95,
    attackDamage: 14,
    isRanged: false,
    hoverHeight: 0,
    hpBarHeight: 2.55,
    hpBarScale: 1.12,
    overlayScale: [0.85, 1.2, 1.35],
    overlayCenterY: 1.1
  },
  boss: {
    targetHeight: 3.35,
    maxHp: 520,
    baseSpeed: 1.9,
    attackRange: 3.6,
    attackDamage: 18,
    isRanged: true,
    hoverHeight: 0,
    hpBarHeight: 3.9,
    hpBarScale: 1.55,
    overlayScale: [1.38, 1.9, 1.38],
    overlayCenterY: 1.72
  }
};

// Shared geometries for sleek dark-fantasy HP bars, slow overlay shader shells, and pre-GLB fallback monsters
const sharedMonsterGeos = {
  body: new THREE.BoxGeometry(0.75, 0.85, 0.75),
  head: new THREE.BoxGeometry(0.55, 0.48, 0.55),
  leg: new THREE.BoxGeometry(0.22, 0.55, 0.22),
  hpFrame: new THREE.PlaneGeometry(1.92, 0.24),
  hpBg: new THREE.PlaneGeometry(1.68, 0.125),
  hpFill: new THREE.PlaneGeometry(1.62, 0.088),
  slowOverlay: new THREE.SphereGeometry(1.0, 20, 14)
};

function tintMonsterMaterial(
  clonedMat: THREE.MeshStandardMaterial,
  kind: MonsterKind
): void {
  const matName = (clonedMat.name || "").toLowerCase();
  if (kind === "golem") {
    if (matName.includes("main")) {
      clonedMat.color.setHex(0x8e1f2c);
      clonedMat.roughness = 0.45;
      clonedMat.metalness = 0.55;
    } else if (matName.includes("grey")) {
      clonedMat.color.setHex(0x313442);
    } else if (matName.includes("black")) {
      clonedMat.color.setHex(0x14151c);
      clonedMat.emissive.setHex(0x28050a);
      clonedMat.emissiveIntensity = 0.45;
    }
  } else if (kind === "boss") {
    if (matName.includes("main")) {
      clonedMat.color.setHex(0x3a0f32);
      clonedMat.emissive.setHex(0x45051d);
      clonedMat.emissiveIntensity = 0.55;
      clonedMat.roughness = 0.35;
      clonedMat.metalness = 0.7;
    } else if (matName.includes("grey")) {
      clonedMat.color.setHex(0x9a7432);
      clonedMat.metalness = 0.8;
    } else if (matName.includes("black")) {
      clonedMat.color.setHex(0x100b14);
      clonedMat.emissive.setHex(0x7c1230);
      clonedMat.emissiveIntensity = 0.9;
    }
  } else if (kind === "hound") {
    clonedMat.color.multiply(new THREE.Color(0x523060));
    clonedMat.emissive.setHex(0x24061d);
    clonedMat.emissiveIntensity = 0.35;
    clonedMat.roughness = 0.65;
  } else if (kind === "raven") {
    clonedMat.color.setHex(0x482c78);
    clonedMat.emissive.setHex(0x321258);
    clonedMat.emissiveIntensity = 0.6;
    clonedMat.roughness = 0.48;
  } else if (kind === "charger") {
    clonedMat.color.setHex(0x3b1f1c);
    clonedMat.emissive.setHex(0x3b0c05);
    clonedMat.emissiveIntensity = 0.45;
    clonedMat.roughness = 0.55;
  }
}

function populateMonsterGltfVisual(
  m: MonsterEntity,
  template: MonsterGltfTemplate,
  enableShadows: boolean
): void {
  while (m.bodyPivot.children.length > 0) {
    m.bodyPivot.remove(m.bodyPivot.children[0]);
  }
  m.materials.forEach((rec) => rec.mat.dispose());
  m.materials = [];
  m.legs = [];

  const cfg = MONSTER_CONFIGS[m.kind];
  const cloned = (
    template.hasSkinnedMesh
      ? cloneSkeleton(template.scene)
      : template.scene.clone(true)
  ) as THREE.Group;

  const box = new THREE.Box3().setFromObject(cloned);
  const size = new THREE.Vector3();
  box.getSize(size);
  const targetH = cfg.targetHeight * m.stageScale;
  const scaleFactor = size.y > 0.01 ? targetH / size.y : 0.52;
  cloned.scale.setScalar(scaleFactor);
  cloned.updateMatrixWorld(true);
  const scaledBox = new THREE.Box3().setFromObject(cloned);
  cloned.position.y -= scaledBox.min.y;

  const matRecords: MonsterMaterialRecord[] = [];
  cloned.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      mesh.castShadow = enableShadows;
      mesh.receiveShadow = enableShadows;
      const srcMat = mesh.material as THREE.MeshStandardMaterial;
      if (srcMat && srcMat.isMeshStandardMaterial) {
        const clonedMat = srcMat.clone();
        tintMonsterMaterial(clonedMat, m.kind);
        mesh.material = clonedMat;
        matRecords.push({
          mat: clonedMat,
          origColor: clonedMat.color.clone(),
          origEmissive: clonedMat.emissive.clone(),
          origEmissiveIntensity: clonedMat.emissiveIntensity,
          origTransparent: clonedMat.transparent,
          origOpacity: clonedMat.opacity
        });
      }
    }
  });

  m.bodyPivot.position.y = cfg.hoverHeight;
  m.bodyPivot.add(cloned);
  m.hpBarGroup.position.set(0, cfg.hpBarHeight * m.stageScale, 0);

  const mixer = new THREE.AnimationMixer(cloned);
  let walkClip: THREE.AnimationClip | undefined;
  let attackClip: THREE.AnimationClip | undefined;
  let idleClip: THREE.AnimationClip | undefined;

  if (m.kind === "hound") {
    walkClip =
      THREE.AnimationClip.findByName(template.animations, "Run") ||
      THREE.AnimationClip.findByName(template.animations, "Walk") ||
      template.animations[0];
    attackClip =
      THREE.AnimationClip.findByName(template.animations, "Survey") || walkClip;
    idleClip = walkClip;
  } else if (m.kind === "raven" || m.kind === "charger") {
    walkClip = template.animations[0];
    attackClip = template.animations[0];
    idleClip = template.animations[0];
  } else {
    walkClip =
      THREE.AnimationClip.findByName(template.animations, "Walking") ||
      THREE.AnimationClip.findByName(template.animations, "Running") ||
      template.animations[0];
    attackClip =
      THREE.AnimationClip.findByName(template.animations, "Punch") ||
      THREE.AnimationClip.findByName(template.animations, "Jump") ||
      walkClip;
    idleClip =
      THREE.AnimationClip.findByName(template.animations, "Idle") || walkClip;
  }

  const walkAction = walkClip ? mixer.clipAction(walkClip) : null;
  const attackAction = attackClip ? mixer.clipAction(attackClip) : null;
  const idleAction = idleClip ? mixer.clipAction(idleClip) : null;

  if (walkAction) {
    walkAction.timeScale =
      m.kind === "hound"
        ? 1.55
        : m.kind === "charger"
          ? 1.35
          : m.kind === "raven"
            ? 1.4
            : 1.25;
    walkAction.reset().play();
  }
  if (attackAction) {
    attackAction.timeScale = m.kind === "boss" ? 1.15 : 1.4;
  }

  m.materials = matRecords;
  m.mixer = mixer;
  m.walkAction = walkAction;
  m.attackAction = attackAction;
  m.idleAction = idleAction;
  m.currentAnim = "walk";
  m.usingGltf = true;
}

export function createMonster(
  scene: THREE.Scene,
  x: number,
  z: number,
  enableShadows: boolean,
  templates: MonsterTemplateMap,
  kind: MonsterKind = "golem",
  stageNumber = 1
): MonsterEntity {
  const cfg = MONSTER_CONFIGS[kind];
  const stageScale = kind === "boss" ? (stageNumber >= 8 ? 1.12 : 1.0) : 1.0;
  const hpMult = 1 + (stageNumber - 1) * 0.1;

  const group = new THREE.Group();
  group.position.set(x, 0, z);

  const visualRoot = new THREE.Group();
  group.add(visualRoot);

  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = cfg.hoverHeight;
  visualRoot.add(bodyPivot);

  // Translucent light-blue custom ShaderMaterial overlay for hit-slow visualization
  const slowOverlayMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSlowAlpha: { value: 0 }
    },
    vertexShader: SLOW_OVERLAY_VERT,
    fragmentShader: SLOW_OVERLAY_FRAG,
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide
  });
  const slowOverlayMesh = new THREE.Mesh(
    sharedMonsterGeos.slowOverlay,
    slowOverlayMat
  );
  slowOverlayMesh.scale.set(
    cfg.overlayScale[0] * stageScale,
    cfg.overlayScale[1] * stageScale,
    cfg.overlayScale[2] * stageScale
  );
  slowOverlayMesh.position.y = cfg.overlayCenterY * stageScale;
  slowOverlayMesh.visible = false;
  slowOverlayMesh.renderOrder = 8;
  group.add(slowOverlayMesh);

  // Dark-fantasy decorative gothic HP bar with beveled border & etched tick notches
  const isBossVal = kind === "boss" ? 1.0 : 0.0;
  const hpBarGroup = new THREE.Group();
  hpBarGroup.position.set(0, cfg.hpBarHeight * stageScale, 0);
  hpBarGroup.scale.setScalar(cfg.hpBarScale);

  const hpFrameMat = new THREE.ShaderMaterial({
    uniforms: { uIsBoss: { value: isBossVal } },
    vertexShader: HP_FRAME_VERT,
    fragmentShader: HP_FRAME_FRAG,
    transparent: true,
    depthTest: false
  });
  const hpFrameMesh = new THREE.Mesh(sharedMonsterGeos.hpFrame, hpFrameMat);

  const hpBgMat = new THREE.ShaderMaterial({
    uniforms: { uIsBoss: { value: isBossVal } },
    vertexShader: HP_FRAME_VERT,
    fragmentShader: HP_BG_FRAG,
    transparent: true,
    depthTest: false
  });
  const hpBg = new THREE.Mesh(sharedMonsterGeos.hpBg, hpBgMat);
  hpBg.position.z = 0.005;

  const hpFillMat = new THREE.ShaderMaterial({
    uniforms: {
      uRatio: { value: 1.0 },
      uTime: { value: 0 },
      uIsBoss: { value: isBossVal },
      uHitFlash: { value: 0 }
    },
    vertexShader: HP_FRAME_VERT,
    fragmentShader: HP_FILL_FRAG,
    transparent: true,
    depthTest: false
  });
  const hpFill = new THREE.Mesh(sharedMonsterGeos.hpFill, hpFillMat);
  hpFill.position.z = 0.012;

  hpBarGroup.add(hpFrameMesh, hpBg, hpFill);
  hpBarGroup.renderOrder = 10;
  group.add(hpBarGroup);

  const baseSpeed = cfg.baseSpeed * (0.92 + Math.random() * 0.16);
  const maxHp = Math.round(cfg.maxHp * hpMult);

  const monster: MonsterEntity = {
    kind,
    stageScale,
    group,
    visualRoot,
    bodyPivot,
    materials: [],
    legs: [],
    slowOverlayMesh,
    slowOverlayMat,
    mixer: null,
    walkAction: null,
    attackAction: null,
    idleAction: null,
    currentAnim: "walk",
    attackCooldown: 0.4 + Math.random() * 0.6,
    attackRange: cfg.attackRange,
    attackDamage: cfg.attackDamage,
    isRanged: cfg.isRanged,
    hoverHeight: cfg.hoverHeight,
    hpBarGroup,
    hpFrameMat,
    hpBgMat,
    hpFill,
    hpFillMat,
    hp: maxHp,
    maxHp,
    hitFlash: 0,
    shake: 0,
    shakeOffsetX: 0,
    shakeOffsetZ: 0,
    vx: 0,
    vz: 0,
    baseSpeed,
    speed: baseSpeed,
    slowTimer: 0,
    phase: Math.random() * 10,
    usingGltf: false
  };

  const template = templates[kind];
  if (template) {
    populateMonsterGltfVisual(monster, template, enableShadows);
  } else {
    const fallbackColor =
      kind === "boss"
        ? 0x4f0f3b
        : kind === "raven"
          ? 0x452b78
          : kind === "hound"
            ? 0x3b2248
            : kind === "charger"
              ? 0x4a221c
              : 0x3b1824;
    const fallbackMat = new THREE.MeshStandardMaterial({
      color: fallbackColor,
      roughness: 0.72,
      metalness: 0.25,
      emissive: 0x000000,
      emissiveIntensity: 0
    });
    const scaleM = kind === "boss" ? 1.45 : kind === "hound" ? 0.78 : 1.0;
    const torso = new THREE.Mesh(sharedMonsterGeos.body, fallbackMat);
    torso.scale.setScalar(scaleM);
    torso.position.y = 0.85 * scaleM;
    torso.castShadow = enableShadows;
    const head = new THREE.Mesh(sharedMonsterGeos.head, fallbackMat);
    head.scale.setScalar(scaleM);
    head.position.set(0, 1.48 * scaleM, 0.12 * scaleM);
    head.castShadow = enableShadows;
    bodyPivot.add(torso, head);

    [-1, 1].forEach((side) => {
      const hip = new THREE.Group();
      hip.position.set(side * 0.22 * scaleM, 0.5 * scaleM, 0);
      const legMesh = new THREE.Mesh(sharedMonsterGeos.leg, fallbackMat);
      legMesh.position.y = -0.25 * scaleM;
      hip.add(legMesh);
      bodyPivot.add(hip);
      monster.legs.push({
        hip,
        side,
        baseYaw: 0,
        phase: side > 0 ? 0 : Math.PI
      });
    });

    monster.materials.push({
      mat: fallbackMat,
      origColor: fallbackMat.color.clone(),
      origEmissive: new THREE.Color(0x000000),
      origEmissiveIntensity: 0,
      origTransparent: fallbackMat.transparent,
      origOpacity: fallbackMat.opacity
    });
  }

  scene.add(group);
  return monster;
}

export function upgradeMonsterToGltf(
  m: MonsterEntity,
  templates: MonsterTemplateMap,
  enableShadows: boolean
): void {
  if (m.usingGltf) return;
  const tpl = templates[m.kind];
  if (!tpl) return;
  populateMonsterGltfVisual(m, tpl, enableShadows);
}

export function updateMonsterAnimation(
  m: MonsterEntity,
  dt: number,
  isAttacking: boolean,
  elapsedSec: number,
  speedScale = 1
): void {
  if (m.usingGltf && m.mixer) {
    const desired: "walk" | "attack" =
      isAttacking && m.attackAction !== m.walkAction ? "attack" : "walk";
    if (desired !== m.currentAnim) {
      const prevAction = m.currentAnim === "attack" ? m.attackAction : m.walkAction;
      const nextAction = desired === "attack" ? m.attackAction : m.walkAction;
      if (prevAction && nextAction && prevAction !== nextAction) {
        prevAction.fadeOut(0.18);
        nextAction.reset().fadeIn(0.18).play();
      }
      m.currentAnim = desired;
    }

    if (m.walkAction && m.currentAnim === "walk") {
      const baseRate =
        m.kind === "hound" ? 1.55 : m.kind === "charger" ? 1.35 : 1.25;
      m.walkAction.timeScale =
        baseRate * (m.speed / Math.max(0.1, m.baseSpeed)) * speedScale;
    }

    if (m.kind === "raven") {
      m.bodyPivot.position.y =
        m.hoverHeight + Math.sin(elapsedSec * 4.2 + m.phase) * 0.25;
    }

    m.mixer.update(dt);
  } else {
    const speedFactor = (m.speed / Math.max(0.1, m.baseSpeed)) * speedScale;
    m.bodyPivot.position.y =
      m.hoverHeight +
      Math.abs(Math.sin(elapsedSec * 10 * speedFactor + m.phase)) * 0.08;
    for (const leg of m.legs) {
      leg.hip.rotation.x =
        Math.sin(elapsedSec * 11 * speedFactor + leg.phase + m.phase) * 0.55;
    }
  }
}

export function disposeMonster(scene: THREE.Scene, m: MonsterEntity): void {
  if (m.mixer) {
    m.mixer.stopAllAction();
  }
  scene.remove(m.group);
  m.materials.forEach((rec) => rec.mat.dispose());
  m.slowOverlayMat.dispose();
  m.hpFrameMat.dispose();
  m.hpBgMat.dispose();
  m.hpFillMat.dispose();
}

export function loadGltfModel(url: string): Promise<GLTF> {
  const loader = new GLTFLoader();
  loader.setCrossOrigin("anonymous");
  return new Promise((resolve, reject) => {
    loader.load(url, resolve, undefined, reject);
  });
}

const pixelCubeGeo = new THREE.BoxGeometry(0.11, 0.11, 0.11);

interface LootSpec {
  name: string;
  beamColor: number;
  palette: Record<string, number>;
  grid: string[];
}

const LOOT_TYPES: LootSpec[] = [
  {
    name: "像素烈焰大劍",
    beamColor: 0xffaa22,
    palette: { A: 0xffd24d, B: 0xff5a1a, C: 0x5c3622, D: 0xfff4b8 },
    grid: [
      "........DD",
      ".......DDA",
      "......DDAB",
      ".....DDAB.",
      "....DDAB..",
      ".AA.DAB...",
      "..AADB....",
      "..CCAA....",
      ".CC..A....",
      "CC........"
    ]
  },
  {
    name: "像素秘法法杖",
    beamColor: 0x47d7ff,
    palette: { A: 0x47d7ff, B: 0xd9f8ff, C: 0x6e472b, D: 0xb967ff },
    grid: [
      ".......BBB",
      "......BADA",
      "......BAAB",
      ".....CCBB.",
      "....CC....",
      "...CC.....",
      "..CC......",
      ".CC.......",
      "CC........"
    ]
  },
  {
    name: "像素深淵戰斧",
    beamColor: 0xff2e4c,
    palette: { A: 0xff3b58, B: 0xd6d8e0, C: 0x543828, D: 0xffb3be },
    grid: [
      ".....AAA..",
      "....ADDBA.",
      "...ADDBBBA",
      "....CCBBBA",
      "...CC..AA.",
      "..CC......",
      ".CC.......",
      "CC........"
    ]
  },
  {
    name: "像素傳說神盾",
    beamColor: 0xc958ff,
    palette: { A: 0xf0c14b, B: 0x7d3cff, C: 0xd8b4ff, D: 0x2d1b4e },
    grid: [
      ".AAAAAAAA.",
      "ABBBBBBBBA",
      "ABCCCCCCBA",
      "ABCBBBBCCA",
      "ABCBDDDBCA",
      "ABBBBBBBBA",
      ".ABBBBBBA.",
      "..ABBBBA..",
      "...AAAA..."
    ]
  }
];

export function createPixelWeaponDrop(
  scene: THREE.Scene,
  pos: THREE.Vector3,
  enableShadows: boolean
): PixelLootDrop {
  const spec = LOOT_TYPES[Math.floor(Math.random() * LOOT_TYPES.length)];
  const root = new THREE.Group();
  root.position.set(pos.x, 0.7, pos.z);

  const weaponMesh = new THREE.Group();
  const rows = spec.grid.length;
  const cols = spec.grid[0].length;
  const matCache: Record<string, THREE.MeshStandardMaterial> = {};

  for (const key of Object.keys(spec.palette)) {
    matCache[key] = new THREE.MeshStandardMaterial({
      color: spec.palette[key],
      emissive: spec.palette[key],
      emissiveIntensity: 0.8,
      roughness: 0.25,
      metalness: 0.55
    });
  }

  const step = 0.11;
  for (let r = 0; r < rows; r++) {
    const line = spec.grid[r];
    for (let c = 0; c < line.length; c++) {
      const ch = line[c];
      if (ch === "." || !matCache[ch]) continue;
      const cube = new THREE.Mesh(pixelCubeGeo, matCache[ch]);
      cube.position.set(
        (c - cols * 0.5) * step,
        (rows * 0.5 - r) * step,
        0
      );
      cube.castShadow = enableShadows;
      weaponMesh.add(cube);
    }
  }

  weaponMesh.rotation.z = 0.18;
  root.add(weaponMesh);

  const beamMat = new THREE.MeshBasicMaterial({
    color: spec.beamColor,
    transparent: true,
    opacity: 0.36,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.42, 3.4, 12, 1, true),
    beamMat
  );
  beam.position.y = 1.15;
  root.add(beam);

  const ringMat = new THREE.MeshBasicMaterial({
    color: spec.beamColor,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.52, 24), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = -0.58;
  root.add(ring);

  scene.add(root);

  const angle = Math.random() * Math.PI * 2;
  const popSpd = 1.6 + Math.random() * 2.2;
  return {
    root,
    weaponMesh,
    beam,
    ring,
    beamColor: spec.beamColor,
    vx: Math.cos(angle) * popSpd,
    vy: 6.5 + Math.random() * 2.5,
    vz: Math.sin(angle) * popSpd,
    landed: false,
    age: 0,
    mats: [...Object.values(matCache), beamMat, ringMat]
  };
}
