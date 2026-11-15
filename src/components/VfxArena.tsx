import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  MONSTER_CHARGER_GLB_URL,
  MONSTER_GOLEM_GLB_URL,
  MONSTER_HOUND_GLB_URL,
  MONSTER_RAVEN_GLB_URL,
  STAGES,
  WIZARD_GLB_URL,
  attachWizardGltf,
  buildArenaEnvironment,
  createMonster,
  createPixelWeaponDrop,
  createWizardRig,
  disposeMonster,
  loadGltfModel,
  triggerWizardCastAnimation,
  updateMonsterAnimation,
  updateWizardAnimation,
  upgradeMonsterToGltf,
  type MonsterEntity,
  type MonsterGltfTemplate,
  type MonsterKind,
  type MonsterTemplateMap,
  type PixelLootDrop
} from "../vfx/models";
import {
  DynamicLightPool,
  FusionScreenParticleField,
  Physical3DSparkPool,
  ShaderParticlePool,
  type LightSlot
} from "../vfx/particles";
import type { SoundFX } from "../vfx/sound";

export type SpellId = 1 | 2 | 3;

export interface HudTelemetry {
  fps: number;
  particles: number;
  monsters: number;
  loot: number;
  charge: number;
  overload: boolean;
  kills: number;
  modelsReady: boolean;
  stageIndex: number;
  totalStages: number;
  stageTitle: string;
  stageSubtitle: string;
  isBossStage: boolean;
  stageCleared: boolean;
  campaignComplete: boolean;
  wizardHp: number;
  wizardMaxHp: number;
  gameOver: boolean;
  comboSpell: SpellId | null;
  comboProgress: number;
  fusionBannerTitle: string;
  fusionBannerSubtitle: string;
  fusionBannerColor: string;
  timeScale: number;
}

export interface StageActionCommand {
  type: "retry" | "restart" | "next" | "goto" | "purge_next";
  stageIndex?: number;
  nonce: number;
}

interface VfxArenaProps {
  currentSpell: SpellId;
  spawnMode: boolean;
  paused: boolean;
  monsterSpeedScale: number;
  soundFx: SoundFX;
  onSelectSpell: (spell: SpellId) => void;
  onToggleSpawnMode: () => void;
  onTogglePause: () => void;
  onTelemetry: (data: HudTelemetry) => void;
  onImpactFlash: (alpha: number) => void;
  spawnNowTrigger: number;
  stageCommand: StageActionCommand;
}

interface ActiveFireball {
  group: THREE.Group;
  shell: THREE.Mesh;
  startPos: THREE.Vector3;
  targetPos: THREE.Vector3;
  elapsed: number;
  travelTime: number;
  trailAccumulator: number;
  lightSlot: LightSlot;
}

interface ActiveBolt {
  coreLine: THREE.Line;
  outerLine: THREE.Line;
  coreGeo: THREE.BufferGeometry;
  outerGeo: THREE.BufferGeometry;
  coreMat: THREE.LineBasicMaterial;
  outerMat: THREE.LineBasicMaterial;
  start: THREE.Vector3;
  end: THREE.Vector3;
  segments: number;
  jitter: number;
  life: number;
  maxLife: number;
}

interface ActiveMeteor {
  group: THREE.Group;
  warnRing: THREE.Mesh;
  warnMat: THREE.MeshBasicMaterial;
  startPos: THREE.Vector3;
  targetPos: THREE.Vector3;
  elapsed: number;
  duration: number;
  lightSlot: LightSlot;
}

interface ActiveEnemyBolt {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  damage: number;
  life: number;
  colorHex: number;
  trailAcc: number;
}

interface ScorchZone {
  mesh: THREE.Mesh;
  mat: THREE.ShaderMaterial;
  pos: THREE.Vector3;
  life: number;
  maxLife: number;
  smokeAcc: number;
  craterLight: LightSlot;
}

interface Shockwave {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  life: number;
  maxLife: number;
  maxRadius: number;
}

const SPELLS: Record<SpellId, { color: number; cooldown: number }> = {
  1: { color: 0xff6a1a, cooldown: 0.16 },
  2: { color: 0x47d7ff, cooldown: 0.22 },
  3: { color: 0xff2e4c, cooldown: 0.34 }
};

const SCORCH_VERT = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SCORCH_FRAG = `
  uniform float uTime;
  uniform float uFade;
  varying vec2 vUv;
  void main() {
    vec2 p = vUv - 0.5;
    float r = length(p);
    if (r > 0.5) discard;

    float angle = atan(p.y, p.x);
    float crack1 = abs(sin(angle * 7.0 + r * 18.0 + sin(r * 12.0)));
    float crack2 = abs(cos(angle * 5.0 - r * 14.0));
    float veins = smoothstep(0.18, 0.0, crack1 * crack2);

    float heatPulse = 0.7 + 0.3 * sin(uTime * 5.0 + r * 8.0);
    float charEdge = smoothstep(0.5, 0.22, r);

    vec3 charred = vec3(0.05, 0.03, 0.03);
    vec3 lava = vec3(1.0, 0.34, 0.05) * heatPulse * 1.6;
    vec3 col = mix(charred, lava, veins * smoothstep(0.45, 0.05, r));

    float alpha = charEdge * uFade * (0.85 + veins * 0.15);
    gl_FragColor = vec4(col, alpha);
  }
`;

const CAST_CIRCLE_VERT = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const CAST_CIRCLE_FRAG = `
  uniform float uTime;
  uniform float uCharge;
  uniform float uIntensity;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  varying vec2 vUv;

  float sdEquilateralTri(vec2 p, float r) {
    float k = 1.7320508;
    p.x = abs(p.x) - r;
    p.y = p.y + r / k;
    if (p.x + k * p.y > 0.0) p = vec2(p.x - k * p.y, -k * p.x - p.y) * 0.5;
    p.x -= clamp(p.x, -2.0 * r, 0.0);
    return -length(p) * sign(p.y);
  }

  void main() {
    if (uIntensity <= 0.004) discard;
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    if (r > 1.0) discard;

    float angle = atan(p.y, p.x);
    float charge = clamp(uCharge, 0.0, 1.0);

    // 1. Progressive outer charge gauge arc (fills clockwise with uCharge)
    float normAngle = fract((angle + 3.14159265) / 6.2831853 + uTime * 0.14);
    float arcFill = smoothstep(charge + 0.03, charge - 0.02, normAngle);
    float outerGauge = smoothstep(0.024, 0.004, abs(r - 0.90)) * (0.18 + 0.82 * arcFill);
    float leadingTip = exp(-abs(r - 0.90) * 32.0) * exp(-abs(normAngle - charge) * 26.0) * step(0.02, charge);

    // 2. Counter-rotating procedural arcane glyph band
    float spinA = angle + uTime * (0.95 + charge * 1.9);
    float runeSegs = step(0.32, fract(spinA * 3.8197)) * step(0.28, sin(spinA * 24.0 + r * 20.0));
    float runeBand = smoothstep(0.06, 0.03, abs(r - 0.78)) * (0.28 + 0.72 * runeSegs);

    // 3. Sacred double-triangle hexagram seal igniting as charge rises
    float rot1 = uTime * (0.55 + charge * 1.15);
    float rot2 = -uTime * (0.75 + charge * 1.35);
    mat2 m1 = mat2(cos(rot1), -sin(rot1), sin(rot1), cos(rot1));
    mat2 m2 = mat2(cos(rot2), -sin(rot2), sin(rot2), cos(rot2));
    float tri1 = smoothstep(0.022, 0.003, abs(sdEquilateralTri(m1 * p, 0.44)));
    float tri2 = smoothstep(0.022, 0.003, abs(sdEquilateralTri(m2 * p, 0.44)));
    float hexSeal = (tri1 + tri2) * smoothstep(0.15, 0.72, charge);

    // 4. Inner containment ring & 4 cardinal orbital nodes
    float innerRing = smoothstep(0.018, 0.003, abs(r - 0.48)) + smoothstep(0.015, 0.003, abs(r - 0.68));
    float nodeWave = pow(max(0.0, cos((angle - uTime * 1.6) * 2.0)), 14.0);
    float nodes = exp(-abs(r - 0.68) * 28.0) * nodeWave * (0.35 + 0.65 * charge);

    // 5. Inward-converging energy filaments reflecting active charging
    float rays = pow(max(0.0, sin(angle * 12.0 + r * 9.0 + uTime * 7.5)), 5.0);
    float filaments = rays * smoothstep(0.95, 0.25, r) * smoothstep(0.12, 0.42, r) * (0.2 + 0.8 * charge);

    // Soft ground projection halo
    float groundGlow = exp(-r * 2.2) * 0.26 * (0.35 + 0.65 * charge);

    vec3 col = vec3(0.0);
    col += uColorA * (outerGauge + runeBand * 0.85 + innerRing * 0.65 + groundGlow);
    col += uColorB * (hexSeal * 0.95 + filaments * 0.85 + nodes * 1.1);
    col += vec3(1.0, 0.96, 0.88) * (leadingTip * 1.2 + hexSeal * charge * 0.35 + nodes * 0.45);

    float alpha = clamp((outerGauge + runeBand * 0.8 + hexSeal * 0.9 + innerRing * 0.65 + nodes + filaments * 0.65 + leadingTip + groundGlow) * uIntensity, 0.0, 0.95);
    gl_FragColor = vec4(col, alpha);
  }
`;

// Pre-allocated scratch vectors & colors to keep the animation loop GC-free
const _hit = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _perp = new THREE.Vector3();
const _toWiz = new THREE.Vector3();
const _midPoint = new THREE.Vector3();
const _forkTarget = new THREE.Vector3();
const _sPos = new THREE.Vector3();
const _flashPos = new THREE.Vector3();
const _staffTipWorld = new THREE.Vector3();
const _boltStart = new THREE.Vector3();
const _boltTarget = new THREE.Vector3();
const _boltDir = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _whiteColor = new THREE.Color(0xffffff);
const _slowBlueColor = new THREE.Color(0x47d7ff);

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement("canvas");
    const gl = probeCanvas.getContext("webgl2") || probeCanvas.getContext("webgl");
    if (!gl) return true;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export function VfxArena({
  currentSpell,
  spawnMode,
  paused,
  monsterSpeedScale,
  soundFx,
  onSelectSpell,
  onToggleSpawnMode,
  onTogglePause,
  onTelemetry,
  onImpactFlash,
  spawnNowTrigger,
  stageCommand
}: VfxArenaProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const spellRef = useRef<SpellId>(currentSpell);
  const spawnModeRef = useRef<boolean>(spawnMode);
  const pausedRef = useRef<boolean>(paused);
  const monsterSpeedScaleRef = useRef<number>(monsterSpeedScale);
  const soundRef = useRef<SoundFX>(soundFx);
  const callbacksRef = useRef({
    onSelectSpell,
    onToggleSpawnMode,
    onTogglePause,
    onTelemetry,
    onImpactFlash
  });
  const externalSpawnRef = useRef<(() => void) | null>(null);
  const externalStageCmdRef = useRef<((cmd: StageActionCommand) => void) | null>(
    null
  );

  spellRef.current = currentSpell;
  spawnModeRef.current = spawnMode;
  pausedRef.current = paused;
  monsterSpeedScaleRef.current = monsterSpeedScale;
  soundRef.current = soundFx;
  callbacksRef.current = {
    onSelectSpell,
    onToggleSpawnMode,
    onTogglePause,
    onTelemetry,
    onImpactFlash
  };

  useEffect(() => {
    if (spawnNowTrigger > 0 && externalSpawnRef.current) {
      externalSpawnRef.current();
    }
  }, [spawnNowTrigger]);

  useEffect(() => {
    if (stageCommand.nonce > 0 && externalStageCmdRef.current) {
      externalStageCmdRef.current(stageCommand);
    }
  }, [stageCommand]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: "high-performance"
    });
    const pixelRatio = isSoftwareGl
      ? 1
      : Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.className = "block w-full h-full touch-none cursor-crosshair";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x06070b);
    scene.fog = new THREE.FogExp2(0x07080e, 0.022);

    // Studio environment reflection for metallic trims and glowing voxel weapons
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      44,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.5,
      140
    );
    const CAM_LOOK_HEIGHT = 0.9;
    const camTarget = new THREE.Vector3(0, CAM_LOOK_HEIGHT, 0);
    let camAzimuth = 0;
    let targetAzimuth = 0;
    let camPolar = Math.atan2(16.5, 19.5 - CAM_LOOK_HEIGHT);
    let targetPolar = camPolar;
    let camDistance = Math.hypot(16.5, 19.5 - CAM_LOOK_HEIGHT);
    let targetDistance = camDistance;

    const updateCameraPosition = (
      rawDt: number,
      shakeX = 0,
      shakeY = 0,
      shakeZ = 0
    ) => {
      const k = 1 - Math.exp(-16 * rawDt);
      camAzimuth += (targetAzimuth - camAzimuth) * k;
      camPolar += (targetPolar - camPolar) * k;
      camDistance += (targetDistance - camDistance) * k;

      camTarget.set(
        wizardRig.group.position.x,
        CAM_LOOK_HEIGHT,
        wizardRig.group.position.z
      );

      const sinPhi = Math.sin(camPolar);
      const ox = camDistance * sinPhi * Math.sin(camAzimuth);
      const oy = camDistance * Math.cos(camPolar);
      const oz = camDistance * sinPhi * Math.cos(camAzimuth);

      camera.position.set(
        camTarget.x + ox + shakeX,
        camTarget.y + oy + shakeY,
        camTarget.z + oz + shakeZ
      );
      camera.lookAt(camTarget);
    };
    camera.position.set(0, 19.5, 16.5);
    camera.lookAt(camTarget);

    const hemiLight = new THREE.HemisphereLight(0x313b66, 0x0c0b10, 0.95);
    scene.add(hemiLight);

    const moonDirLight = new THREE.DirectionalLight(0x96b0ff, 1.5);
    moonDirLight.position.set(-14, 24, 12);
    if (!isSoftwareGl) {
      moonDirLight.castShadow = true;
      moonDirLight.shadow.mapSize.width = 2048;
      moonDirLight.shadow.mapSize.height = 2048;
      moonDirLight.shadow.camera.near = 2;
      moonDirLight.shadow.camera.far = 65;
      const dShadow = 22;
      moonDirLight.shadow.camera.left = -dShadow;
      moonDirLight.shadow.camera.right = dShadow;
      moonDirLight.shadow.camera.top = dShadow;
      moonDirLight.shadow.camera.bottom = -dShadow;
      moonDirLight.shadow.bias = -0.0005;
      moonDirLight.shadow.normalBias = 0.02;
    }
    scene.add(moonDirLight);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const monolithTargets = buildArenaEnvironment(
      scene,
      maxAniso,
      !isSoftwareGl
    );
    const wizardRig = createWizardRig(scene, !isSoftwareGl);
    updateCameraPosition(1);

    const monsterTemplates: MonsterTemplateMap = {
      golem: null,
      hound: null,
      raven: null,
      charger: null,
      boss: null
    };
    let wizardGltfReady = false;
    let monstersGltfReady = false;

    const lightPool = new DynamicLightPool(scene, 8);
    const glowParticles = new ShaderParticlePool(scene, 3500, pixelRatio, false);
    const smokeParticles = new ShaderParticlePool(scene, 1200, pixelRatio, true);
    const physicalSparks = new Physical3DSparkPool(scene, 450);
    const fusionField = new FusionScreenParticleField(
      scene,
      280,
      camera.aspect,
      pixelRatio
    );

    const reticleMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(SPELLS[1].color) }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uColor;
        varying vec2 vUv;
        void main() {
          vec2 p = vUv - 0.5;
          float r = length(p);
          float a = atan(p.y, p.x);

          float outerRing = smoothstep(0.018, 0.0, abs(r - 0.44));
          float ticks = step(0.3, sin(a * 12.0 + uTime * 2.5)) * smoothstep(0.025, 0.0, abs(r - 0.39));
          float innerRing = smoothstep(0.014, 0.0, abs(r - 0.22)) * (0.6 + 0.4 * sin(a * 4.0 - uTime * 4.0));
          float centerDot = smoothstep(0.05, 0.01, r);

          float alpha = clamp(outerRing + ticks * 0.75 + innerRing * 0.8 + centerDot, 0.0, 1.0);
          gl_FragColor = vec4(uColor, alpha * 0.9);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const reticleMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2, 2.2),
      reticleMat
    );
    reticleMesh.rotation.x = -Math.PI / 2;
    reticleMesh.position.set(0, 0.04, -6);
    scene.add(reticleMesh);

    // Ground-projected charging Magic Circle shader beneath the wizard for high-tier spells
    const magicCircleMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uCharge: { value: 0 },
        uIntensity: { value: 0 },
        uColorA: { value: new THREE.Color(0xff2e4c) },
        uColorB: { value: new THREE.Color(0xffbb44) }
      },
      vertexShader: CAST_CIRCLE_VERT,
      fragmentShader: CAST_CIRCLE_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1
    });
    const magicCircleMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(6.2, 6.2),
      magicCircleMat
    );
    magicCircleMesh.rotation.x = -Math.PI / 2;
    magicCircleMesh.position.set(0, 0.048, 0);
    magicCircleMesh.renderOrder = 3;
    scene.add(magicCircleMesh);

    const monsters: MonsterEntity[] = [];
    const lootDrops: PixelLootDrop[] = [];
    const shockwaves: Shockwave[] = [];
    const activeFireballs: ActiveFireball[] = [];
    const activeBolts: ActiveBolt[] = [];
    const activeMeteors: ActiveMeteor[] = [];
    const activeEnemyBolts: ActiveEnemyBolt[] = [];
    const scorchZones: ScorchZone[] = [];

    let castCooldown = 0;
    let wizardYaw = Math.PI;
    let wizardRecoil = 0;
    let cameraTrauma = 0;
    let hitCharge = 0;
    let totalKills = 0;
    let overloadTimer = 0;

    // 8-stage campaign + wizard Arcane Ward HP + Spell Fusion Combo state
    let stageIndex = 0;
    let stageCleared = false;
    let campaignComplete = false;
    let wizardHp = 100;
    const wizardMaxHp = 100;
    let wizardLastHurtTime = -10;
    let wardShieldFlash = 0;
    let wardCrackAcc = 0;
    let simTimeSec = 0;
    let gameOver = false;

    const COMBO_WINDOW = 2.0;
    const HIT_STOP_RECOVERY_DUR = 0.18;
    let lastCastSpell: SpellId | null = null;
    let lastCastTime = -10;
    let fusionBannerTitle = "";
    let fusionBannerSubtitle = "";
    let fusionBannerColor = "#e5b869";
    let fusionBannerTimer = 0;
    let timeScale = 1.0;
    let hitStopHoldTimer = 0;
    let hitStopRecoverTimer = 0;

    let castCircleBurstTimer = 0;
    let castCircleBurstDur = 0.85;
    let castCircleCharge = 0;
    let castCircleIntensity = 0;
    const castCircleColorA = new THREE.Color(0xff2e4c);
    const castCircleColorB = new THREE.Color(0xffbb44);

    const triggerCastMagicCircle = (
      colorAHex: number,
      colorBHex: number,
      duration = 0.9
    ) => {
      castCircleColorA.setHex(colorAHex);
      castCircleColorB.setHex(colorBHex);
      castCircleBurstDur = duration;
      castCircleBurstTimer = duration;
      castCircleCharge = 1.0;
      castCircleIntensity = 1.35;
    };

    const fireballCoreGeo = new THREE.SphereGeometry(0.32, 12, 12);
    const fireballShellGeo = new THREE.IcosahedronGeometry(0.48, 1);
    const meteorRockGeo = new THREE.BoxGeometry(2.35, 2.35, 2.35);
    const meteorGlowGeo = new THREE.BoxGeometry(2.55, 2.55, 2.55);
    const enemyBoltGeo = new THREE.SphereGeometry(0.24, 10, 10);

    const emitTelemetryNow = (fpsVal: number) => {
      const stage = STAGES[stageIndex];
      const comboProgress =
        lastCastSpell !== null
          ? Math.max(0, Math.min(1, 1 - (simTimeSec - lastCastTime) / COMBO_WINDOW))
          : 0;
      callbacksRef.current.onTelemetry({
        fps: fpsVal,
        particles: glowParticles.activeCount + smokeParticles.activeCount,
        monsters: monsters.length,
        loot: lootDrops.length,
        charge: hitCharge,
        overload: overloadTimer > 0,
        kills: totalKills,
        modelsReady: wizardGltfReady && monstersGltfReady,
        stageIndex,
        totalStages: STAGES.length,
        stageTitle: stage.title,
        stageSubtitle: stage.subtitle,
        isBossStage: Boolean(stage.isBoss),
        stageCleared,
        campaignComplete,
        wizardHp: Math.max(0, Math.ceil(wizardHp)),
        wizardMaxHp,
        gameOver,
        comboSpell: comboProgress > 0 ? lastCastSpell : null,
        comboProgress,
        fusionBannerTitle: fusionBannerTimer > 0 ? fusionBannerTitle : "",
        fusionBannerSubtitle: fusionBannerTimer > 0 ? fusionBannerSubtitle : "",
        fusionBannerColor,
        timeScale
      });
    };

    const spawnShockwave = (
      pos: THREE.Vector3,
      colorHex: number,
      maxRadius: number,
      duration: number
    ) => {
      const mat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      const mesh = new THREE.Mesh(new THREE.RingGeometry(0.65, 1.0, 32), mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(pos.x, 0.09, pos.z);
      scene.add(mesh);
      shockwaves.push({ mesh, mat, life: duration, maxLife: duration, maxRadius });
    };

    const damageWizard = (amount: number, hitPos: THREE.Vector3) => {
      if (gameOver) return;
      wizardHp = Math.max(0, wizardHp - amount);
      wizardLastHurtTime = simTimeSec;
      wardShieldFlash = 0.85;
      wizardRig.wardShieldMat.color.setHex(wizardHp <= 30 ? 0xff3b58 : 0x47d7ff);
      wizardRig.wardShieldMat.opacity = 0.68;
      cameraTrauma = Math.min(1, cameraTrauma + 0.18);
      soundRef.current.playWizardHurt();

      for (let i = 0; i < 14; i++) {
        const a = Math.random() * Math.PI * 2;
        const s = 2.0 + Math.random() * 4.5;
        glowParticles.emit({
          x: hitPos.x,
          y: 1.05 + Math.random() * 0.4,
          z: hitPos.z,
          vx: Math.cos(a) * s,
          vy: 1.5 + Math.random() * 3.0,
          vz: Math.sin(a) * s,
          life: 0.28,
          startSize: 0.65,
          endSize: 0.04,
          c1: [0.35, 0.85, 1.0],
          c2: [1.0, 0.25, 0.45],
          shape: 1
        });
      }

      if (wizardHp <= 0) {
        gameOver = true;
        stageCleared = false;
        callbacksRef.current.onImpactFlash(0.65);
        emitTelemetryNow(60);
      }
    };

    const spawnEnemyVoidBolt = (
      startX: number,
      startY: number,
      startZ: number,
      angleOffset: number,
      damage: number,
      colorHex: number,
      speed = 11.5
    ) => {
      soundRef.current.playEnemyCast();
      _boltStart.set(startX, startY, startZ);
      _boltTarget.set(
        wizardRig.group.position.x,
        1.15,
        wizardRig.group.position.z
      );
      _boltDir.subVectors(_boltTarget, _boltStart);
      _boltDir.y = 0;
      _boltDir.normalize();

      if (angleOffset !== 0) {
        const cos = Math.cos(angleOffset);
        const sin = Math.sin(angleOffset);
        const rx = _boltDir.x * cos - _boltDir.z * sin;
        const rz = _boltDir.x * sin + _boltDir.z * cos;
        _boltDir.x = rx;
        _boltDir.z = rz;
      }

      const mat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.95
      });
      const mesh = new THREE.Mesh(enemyBoltGeo, mat);
      mesh.position.copy(_boltStart);
      scene.add(mesh);

      activeEnemyBolts.push({
        mesh,
        mat,
        pos: _boltStart.clone(),
        vel: new THREE.Vector3(_boltDir.x * speed, 0, _boltDir.z * speed),
        damage,
        life: 3.0,
        colorHex,
        trailAcc: 0
      });
    };

    const addHitCharge = (
      amount: number,
      hitPos: THREE.Vector3,
      bigOrb: boolean
    ) => {
      if (overloadTimer > 0) return;
      hitCharge = Math.min(100, hitCharge + amount);

      const orbCount = bigOrb ? 10 : 3;
      _toWiz.subVectors(wizardRig.group.position, hitPos);
      for (let i = 0; i < orbCount; i++) {
        glowParticles.emit({
          x: hitPos.x + (Math.random() - 0.5) * 0.6,
          y: 0.5 + Math.random() * 0.8,
          z: hitPos.z + (Math.random() - 0.5) * 0.6,
          vx: _toWiz.x * (1.2 + Math.random() * 0.5),
          vy: 2.0 + Math.random() * 2.0,
          vz: _toWiz.z * (1.2 + Math.random() * 0.5),
          life: 0.55,
          startSize: 0.7,
          endSize: 0.1,
          c1: [0.85, 0.45, 1.0],
          c2: [1.0, 0.85, 0.5],
          shape: 1
        });
      }

      if (hitCharge >= 100) {
        overloadTimer = 6.5;
        soundRef.current.playOverload();
        spawnShockwave(
          wizardRig.group.position.clone().setY(0.25),
          0xc958ff,
          7.5,
          0.45
        );
      }
    };

    const checkMonolithHits = (
      pos: THREE.Vector3,
      radius: number,
      colorHex: number
    ) => {
      let hitAny = false;
      for (const m of monolithTargets) {
        const dx = m.pos.x - pos.x;
        const dz = m.pos.z - pos.z;
        if (Math.hypot(dx, dz) <= radius) {
          hitAny = true;
          m.hitFlash = 1.0;
          m.shake = 1.0;
          m.crystalMat.emissive.setHex(colorHex);
          for (let i = 0; i < 12; i++) {
            const a = Math.random() * Math.PI * 2;
            const spd = 2 + Math.random() * 5;
            glowParticles.emit({
              x: m.pos.x,
              y: m.pos.y,
              z: m.pos.z,
              vx: Math.cos(a) * spd,
              vy: 2 + Math.random() * 5,
              vz: Math.sin(a) * spd,
              gravity: -10,
              life: 0.4,
              startSize: 0.8,
              endSize: 0.05,
              c1: [1.0, 0.9, 0.6],
              c2: [0.7, 0.3, 1.0],
              shape: 1
            });
          }
          addHitCharge(16, m.pos, true);
        }
      }
      return hitAny;
    };

    const spawnSingleMonsterWithEffect = (
      sx: number,
      sz: number,
      kind: MonsterKind,
      stageNum: number
    ) => {
      const monster = createMonster(
        scene,
        sx,
        sz,
        !isSoftwareGl,
        monsterTemplates,
        kind,
        stageNum
      );
      monsters.push(monster);

      const isBoss = kind === "boss";
      for (let p = 0; p < (isBoss ? 24 : 12); p++) {
        glowParticles.emit({
          x: sx + (Math.random() - 0.5) * (isBoss ? 1.5 : 0.7),
          y: 0.25 + Math.random() * (isBoss ? 2.0 : 0.8),
          z: sz + (Math.random() - 0.5) * (isBoss ? 1.5 : 0.7),
          vx: (Math.random() - 0.5) * 2.5,
          vy: 1.8 + Math.random() * 3.0,
          vz: (Math.random() - 0.5) * 2.5,
          life: 0.5,
          startSize: isBoss ? 1.3 : 0.9,
          endSize: 0.05,
          c1: isBoss ? [1.0, 0.3, 0.45] : [0.25, 0.95, 0.55],
          c2: isBoss ? [0.7, 0.1, 0.95] : [0.65, 0.25, 0.95],
          shape: 1
        });
      }
    };

    const clearAllLootDrops = (withBurst: boolean) => {
      for (let i = lootDrops.length - 1; i >= 0; i--) {
        const drop = lootDrops[i];
        if (withBurst) {
          const p = drop.root.position;
          for (let k = 0; k < 8; k++) {
            const a = Math.random() * Math.PI * 2;
            const s = 1.2 + Math.random() * 2.8;
            glowParticles.emit({
              x: p.x + (Math.random() - 0.5) * 0.35,
              y: 0.4 + Math.random() * 1.4,
              z: p.z + (Math.random() - 0.5) * 0.35,
              vx: Math.cos(a) * s,
              vy: 2.8 + Math.random() * 4.2,
              vz: Math.sin(a) * s,
              life: 0.42,
              startSize: 0.72,
              endSize: 0.04,
              c1: [1.0, 0.9, 0.45],
              c2: [0.45, 0.85, 1.0],
              shape: 1
            });
          }
        }
        scene.remove(drop.root);
        drop.beam.geometry.dispose();
        drop.ring.geometry.dispose();
        drop.mats.forEach((mat) => mat.dispose());
      }
      lootDrops.length = 0;
    };

    const clearScorchZones = () => {
      for (let i = scorchZones.length - 1; i >= 0; i--) {
        const z = scorchZones[i];
        scene.remove(z.mesh);
        z.mesh.geometry.dispose();
        z.mat.dispose();
        lightPool.releasePersistent(z.craterLight);
      }
      scorchZones.length = 0;
    };

    const startStage = (nextIdx: number, restoreFullHp: boolean) => {
      const clampedIdx = Math.max(0, Math.min(STAGES.length - 1, nextIdx));
      stageIndex = clampedIdx;
      stageCleared = false;
      campaignComplete = false;
      gameOver = false;
      hitStopHoldTimer = 0;
      hitStopRecoverTimer = 0;
      timeScale = 1.0;

      if (restoreFullHp) {
        wizardHp = wizardMaxHp;
        clearAllLootDrops(false);
        clearScorchZones();
      } else {
        wizardHp = Math.min(wizardMaxHp, wizardHp + 35);
      }

      // Clear any leftover enemy bolts & stage monsters cleanly
      for (let i = monsters.length - 1; i >= 0; i--) {
        disposeMonster(scene, monsters[i]);
      }
      monsters.length = 0;

      for (let i = activeEnemyBolts.length - 1; i >= 0; i--) {
        const eb = activeEnemyBolts[i];
        scene.remove(eb.mesh);
        eb.mat.dispose();
      }
      activeEnemyBolts.length = 0;

      const stage = STAGES[stageIndex];
      const spawnList: MonsterKind[] = [];
      for (const wave of stage.waves) {
        for (let c = 0; c < wave.count; c++) {
          spawnList.push(wave.kind);
        }
      }

      soundRef.current.playSpawn();
      const total = spawnList.length;
      spawnList.forEach((kind, idx) => {
        if (kind === "boss") {
          const bossPos = new THREE.Vector3(0, 0, -10.5);
          spawnShockwave(bossPos, 0xff2e4c, 6.2, 0.55);
          spawnSingleMonsterWithEffect(bossPos.x, bossPos.z, "boss", stage.id);
        } else {
          // Fan monsters across northern and side arcs so all remain clearly visible in camera
          const arcSpan = Math.PI * 1.35;
          const angle =
            -Math.PI / 2 +
            (idx / Math.max(1, total - 1) - 0.5) * arcSpan +
            (Math.random() - 0.5) * 0.2;
          const radius = 8.5 + (idx % 3) * 2.1 + Math.random() * 1.4;
          const sx = THREE.MathUtils.clamp(
            Math.cos(angle) * radius,
            -18.5,
            18.5
          );
          const sz = THREE.MathUtils.clamp(
            Math.sin(angle) * radius,
            -17.5,
            10.5
          );
          spawnSingleMonsterWithEffect(sx, sz, kind, stage.id);
        }
      });

      emitTelemetryNow(60);
    };

    const purgeAllMonstersAndStartNextStage = () => {
      // Remove ALL dead-monster triangular-cone loot drops + any remaining monsters + enemy bolts + scorch zones
      clearAllLootDrops(true);
      clearScorchZones();

      for (let i = monsters.length - 1; i >= 0; i--) {
        const m = monsters[i];
        const p = m.group.position;
        for (let k = 0; k < 14; k++) {
          const a = Math.random() * Math.PI * 2;
          const s = 2.0 + Math.random() * 4.5;
          glowParticles.emit({
            x: p.x,
            y: 0.7 + m.hoverHeight + Math.random() * 0.8,
            z: p.z,
            vx: Math.cos(a) * s,
            vy: 2.2 + Math.random() * 3.8,
            vz: Math.sin(a) * s,
            life: 0.45,
            startSize: 0.85,
            endSize: 0.04,
            c1: [0.95, 0.78, 0.35],
            c2: [0.65, 0.32, 1.0],
            shape: 1
          });
        }
        disposeMonster(scene, m);
      }
      monsters.length = 0;

      for (let i = activeEnemyBolts.length - 1; i >= 0; i--) {
        const eb = activeEnemyBolts[i];
        scene.remove(eb.mesh);
        eb.mat.dispose();
      }
      activeEnemyBolts.length = 0;

      spawnShockwave(wizardRig.group.position, 0xe5b869, 13.5, 0.48);
      const nextStageIdx = (stageIndex + 1) % STAGES.length;
      startStage(nextStageIdx, false);
    };

    const spawnMonsterPackAt = (pos: THREE.Vector3) => {
      soundRef.current.playSpawn();
      spawnShockwave(pos, 0x42e88a, 3.4, 0.38);
      stageCleared = false;
      campaignComplete = false;

      const stage = STAGES[stageIndex];
      const pool: MonsterKind[] = stage.waves
        .map((w) => w.kind)
        .filter((k) => k !== "boss");
      const allowedKinds: MonsterKind[] =
        pool.length > 0 ? pool : ["golem", "hound", "raven"];

      for (let i = 0; i < 5; i++) {
        const angle = (i / 5) * Math.PI * 2 + Math.random() * 0.4;
        const radius = i === 0 ? 0.35 : 1.15 + Math.random() * 0.85;
        const sx = THREE.MathUtils.clamp(
          pos.x + Math.cos(angle) * radius,
          -19,
          19
        );
        const sz = THREE.MathUtils.clamp(
          pos.z + Math.sin(angle) * radius,
          -19,
          16
        );
        const kind = allowedKinds[i % allowedKinds.length];
        spawnSingleMonsterWithEffect(sx, sz, kind, stage.id);
      }
    };

    const damageMonstersInRadius = (
      pos: THREE.Vector3,
      radius: number,
      damage: number,
      knockbackForce: number
    ): boolean => {
      let hitCount = 0;
      for (let i = monsters.length - 1; i >= 0; i--) {
        const m = monsters[i];
        const dx = m.group.position.x - pos.x;
        const dz = m.group.position.z - pos.z;
        const dist = Math.hypot(dx, dz);

        if (dist <= radius) {
          hitCount++;
          m.hp -= damage;
          m.hitFlash = 1.0;

          // Immediate bright white hit-flash + translucent light-blue (0x47d7ff) slow state across cloned materials
          for (const rec of m.materials) {
            rec.mat.transparent = true;
            rec.mat.opacity = 0.62;
            rec.mat.color.copy(_whiteColor);
            rec.mat.emissive.copy(_whiteColor);
            rec.mat.emissiveIntensity = 4.2;
          }

          // Brief hit shake: micro-jitter group.position x/z on impact for hit feel
          m.group.position.x -= m.shakeOffsetX;
          m.group.position.z -= m.shakeOffsetZ;
          m.shake = 1.0;
          m.shakeOffsetX = (Math.random() - 0.5) * 0.34;
          m.shakeOffsetZ = (Math.random() - 0.5) * 0.34;
          m.group.position.x += m.shakeOffsetX;
          m.group.position.z += m.shakeOffsetZ;

          // Reduce monster speed for 0.5s & activate translucent light-blue slow shader overlay
          m.slowTimer = 0.5;
          m.speed = m.baseSpeed * 0.25;
          m.slowOverlayMesh.visible = true;
          m.slowOverlayMat.uniforms.uSlowAlpha.value = 1.0;

          soundRef.current.playSpiderHit();

          const kbScale = m.kind === "boss" ? 0.35 : 1.0;
          const nx = dist > 0.01 ? dx / dist : Math.random() - 0.5;
          const nz = dist > 0.01 ? dz / dist : Math.random() - 0.5;
          m.vx += nx * knockbackForce * kbScale;
          m.vz += nz * knockbackForce * kbScale;

          const ratio = Math.max(0.001, m.hp / m.maxHp);
          m.hpFillMat.uniforms.uRatio.value = ratio;

          for (let k = 0; k < 10; k++) {
            const a = Math.random() * Math.PI * 2;
            const s = 2 + Math.random() * 4.5;
            glowParticles.emit({
              x: m.group.position.x,
              y: 1.0 + m.hoverHeight + Math.random() * 0.6,
              z: m.group.position.z,
              vx: Math.cos(a) * s,
              vy: 2 + Math.random() * 4,
              vz: Math.sin(a) * s,
              gravity: -12,
              life: 0.35,
              startSize: 0.75,
              endSize: 0.05,
              c1: [0.45, 0.85, 1.0],
              c2: [1.0, 0.45, 0.25],
              shape: 1
            });
          }

          if (m.hp <= 0) {
            const deadPos = m.group.position.clone();
            totalKills++;
            addHitCharge(20, deadPos, true);
            soundRef.current.playKillReward();

            const burstCount = m.kind === "boss" ? 40 : 22;
            for (let b = 0; b < burstCount; b++) {
              const a = Math.random() * Math.PI * 2;
              const s = 2.5 + Math.random() * (m.kind === "boss" ? 9.5 : 6.5);
              physicalSparks.spawn(
                deadPos.x,
                0.8 + m.hoverHeight,
                deadPos.z,
                Math.cos(a) * s,
                4 + Math.random() * 8,
                Math.sin(a) * s,
                0.55 + Math.random() * 0.35,
                (m.kind === "boss" ? 1.4 : 1.0) + Math.random() * 0.8,
                b % 3 === 0 ? 0xff2233 : 0x2a2438
              );
            }

            soundRef.current.playLootDrop();
            const drop = createPixelWeaponDrop(scene, deadPos, !isSoftwareGl);
            lootDrops.push(drop);
            if (lootDrops.length > 30) {
              const old = lootDrops.shift()!;
              scene.remove(old.root);
              old.beam.geometry.dispose();
              old.ring.geometry.dispose();
              old.mats.forEach((mat) => mat.dispose());
            }

            disposeMonster(scene, m);
            monsters.splice(i, 1);
          } else {
            addHitCharge(8, m.group.position, false);
          }
        }
      }
      return hitCount > 0;
    };

    const castFireball = (startPos: THREE.Vector3, targetPos: THREE.Vector3) => {
      soundRef.current.playFireCast();
      const group = new THREE.Group();
      group.position.copy(startPos);

      const core = new THREE.Mesh(
        fireballCoreGeo,
        new THREE.MeshBasicMaterial({ color: 0xfff5c0 })
      );
      const shell = new THREE.Mesh(
        fireballShellGeo,
        new THREE.MeshBasicMaterial({
          color: 0xff5a12,
          transparent: true,
          opacity: 0.78,
          blending: THREE.AdditiveBlending
        })
      );
      group.add(core, shell);
      scene.add(group);

      _dir.subVectors(targetPos, startPos);
      _dir.y = 0;
      const dist = Math.max(0.5, _dir.length());
      const speed = overloadTimer > 0 ? 28 : 22;
      const travelTime = dist / speed;

      const lightSlot = lightPool.acquirePersistent();
      lightSlot.light.color.setHex(0xff6a1a);
      lightSlot.light.distance = 12;
      lightSlot.light.intensity = 4.5;
      lightSlot.light.position.copy(startPos);

      activeFireballs.push({
        group,
        shell,
        startPos: startPos.clone(),
        targetPos: new THREE.Vector3(targetPos.x, 0.55, targetPos.z),
        elapsed: 0,
        travelTime,
        trailAccumulator: 0,
        lightSlot
      });
    };

    const detonateFireball = (pos: THREE.Vector3) => {
      soundRef.current.playExplosion(false);
      _flashPos.set(pos.x, 1.2, pos.z);
      lightPool.spawnFlash(_flashPos, 0xff6a1a, 7.5, 16, 0.36);
      spawnShockwave(pos, 0xff7722, 4.4, 0.32);
      cameraTrauma = Math.min(1, cameraTrauma + 0.28);

      const sparkColors = [0xffdd55, 0xff7711, 0xff3300, 0xffaa22];
      for (let i = 0; i < 60; i++) {
        const theta = Math.random() * Math.PI * 2;
        const spd = 4.5 + Math.random() * 11.5;
        const vy = 4.5 + Math.random() * 10.5;
        physicalSparks.spawn(
          pos.x,
          0.4,
          pos.z,
          Math.cos(theta) * spd,
          vy,
          Math.sin(theta) * spd,
          0.55 + Math.random() * 0.45,
          0.75 + Math.random() * 0.85,
          sparkColors[i % sparkColors.length]
        );
      }

      for (let i = 0; i < 48; i++) {
        const theta = Math.random() * Math.PI * 2;
        const spd = 1.5 + Math.random() * 8.5;
        glowParticles.emit({
          x: pos.x + (Math.random() - 0.5) * 0.4,
          y: 0.35 + Math.random() * 0.5,
          z: pos.z + (Math.random() - 0.5) * 0.4,
          vx: Math.cos(theta) * spd,
          vy: 1.5 + Math.random() * 6.0,
          vz: Math.sin(theta) * spd,
          gravity: -6.0,
          drag: 0.93,
          life: 0.32 + Math.random() * 0.25,
          startSize: 1.8 + Math.random() * 1.2,
          endSize: 0.1,
          c1: [1.0, 0.72, 0.22],
          c2: [0.88, 0.12, 0.02],
          shape: 0
        });
      }

      const hitMonsters = damageMonstersInRadius(pos, 3.2, 45, 7.5);
      const hitMono = checkMonolithHits(pos, 3.2, 0xff6a1a);
      if (!hitMonsters && !hitMono) addHitCharge(5, pos, false);
    };

    const createLightningGeometry = (segments: number) => {
      const positions = new Float32Array((segments + 1) * 3);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      return geo;
    };

    const updateJaggedBolt = (
      geo: THREE.BufferGeometry,
      start: THREE.Vector3,
      end: THREE.Vector3,
      segments: number,
      jitterScale: number
    ) => {
      const attr = geo.attributes.position as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      _dir.subVectors(end, start);
      _perp.set(-_dir.z, 0, _dir.x).normalize();

      for (let i = 0; i <= segments; i++) {
        const t = i / segments;
        const envelope = Math.sin(t * Math.PI);
        const j1 = (Math.random() - 0.5) * 2 * jitterScale * envelope;
        const j2 = (Math.random() - 0.5) * 1.2 * jitterScale * envelope;
        arr[i * 3] = start.x + _dir.x * t + _perp.x * j1;
        arr[i * 3 + 1] = start.y + _dir.y * t + j2;
        arr[i * 3 + 2] = start.z + _dir.z * t + _perp.z * j1;
      }
      attr.needsUpdate = true;
    };

    const spawnLightningBolt = (
      start: THREE.Vector3,
      end: THREE.Vector3,
      segments = 22,
      jitter = 1.05,
      isBranch = false
    ) => {
      const coreGeo = createLightningGeometry(segments);
      const outerGeo = createLightningGeometry(segments);
      const coreMat = new THREE.LineBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: isBranch ? 0.8 : 1.0,
        blending: THREE.AdditiveBlending
      });
      const outerMat = new THREE.LineBasicMaterial({
        color: 0x35b8ff,
        transparent: true,
        opacity: isBranch ? 0.65 : 0.9,
        blending: THREE.AdditiveBlending
      });
      const coreLine = new THREE.Line(coreGeo, coreMat);
      const outerLine = new THREE.Line(outerGeo, outerMat);
      updateJaggedBolt(coreGeo, start, end, segments, jitter * 0.65);
      updateJaggedBolt(outerGeo, start, end, segments, jitter * 1.25);

      scene.add(coreLine, outerLine);
      activeBolts.push({
        coreLine,
        outerLine,
        coreGeo,
        outerGeo,
        coreMat,
        outerMat,
        start: start.clone(),
        end: end.clone(),
        segments,
        jitter,
        life: isBranch ? 0.22 : 0.3,
        maxLife: isBranch ? 0.22 : 0.3
      });
    };

    const spawnElectricImpact = (pos: THREE.Vector3) => {
      _flashPos.set(pos.x, 1.5, pos.z);
      lightPool.spawnFlash(_flashPos, 0x47d7ff, 7.0, 15, 0.24);
      spawnShockwave(pos, 0x47d7ff, 3.6, 0.26);

      for (let i = 0; i < 34; i++) {
        const a = (i / 34) * Math.PI * 2 + Math.random() * 0.2;
        const spd = 2.5 + Math.random() * 7.5;
        glowParticles.emit({
          x: pos.x,
          y: 0.22,
          z: pos.z,
          vx: Math.cos(a) * spd,
          vy: i % 3 === 0 ? 5.5 + Math.random() * 5 : 0.5,
          vz: Math.sin(a) * spd,
          gravity: i % 3 === 0 ? -16 : 0,
          drag: 0.92,
          life: 0.26 + Math.random() * 0.16,
          startSize: 0.95,
          endSize: 0.05,
          c1: [0.85, 0.98, 1.0],
          c2: [0.15, 0.65, 1.0],
          shape: 1
        });
      }
    };

    const castChainLightning = (
      startPos: THREE.Vector3,
      targetPos: THREE.Vector3
    ) => {
      soundRef.current.playLightning();
      cameraTrauma = Math.min(1, cameraTrauma + 0.18);

      const impactPos = new THREE.Vector3(targetPos.x, 0.35, targetPos.z);
      spawnLightningBolt(startPos, impactPos, 24, 1.15, false);

      _midPoint.lerpVectors(startPos, impactPos, 0.55);
      _midPoint.x += (Math.random() - 0.5) * 1.4;
      _forkTarget.set(
        impactPos.x + (Math.random() - 0.5) * 3.5,
        0.15,
        impactPos.z + (Math.random() - 0.5) * 3.5
      );
      spawnLightningBolt(_midPoint, _forkTarget, 12, 0.75, true);

      spawnElectricImpact(impactPos);
      damageMonstersInRadius(impactPos, 2.9, 40, 4.0);
      checkMonolithHits(impactPos, 3.0, 0x47d7ff);

      let chained = 0;
      for (let i = monsters.length - 1; i >= 0 && chained < 3; i--) {
        const m = monsters[i];
        _sPos.set(m.group.position.x, 1.0 + m.hoverHeight, m.group.position.z);
        const d = Math.hypot(_sPos.x - impactPos.x, _sPos.z - impactPos.z);
        if (d > 1.0 && d < 8.5) {
          chained++;
          spawnLightningBolt(impactPos, _sPos, 15, 0.8, true);
          spawnElectricImpact(_sPos);
          damageMonstersInRadius(_sPos, 1.35, 34, 3.0);
        }
      }

      for (const m of monolithTargets) {
        if (chained >= 3) break;
        const d = Math.hypot(m.pos.x - impactPos.x, m.pos.z - impactPos.z);
        if (d > 1.2 && d < 8.5) {
          chained++;
          spawnLightningBolt(impactPos, m.pos, 16, 0.85, true);
          spawnElectricImpact(m.pos);
          checkMonolithHits(m.pos, 1.5, 0x47d7ff);
        }
      }
    };

    const castMeteor = (targetPos: THREE.Vector3) => {
      soundRef.current.playFireCast();
      const spawnPos = new THREE.Vector3(
        targetPos.x + (Math.random() - 0.5) * 4.5,
        24.0,
        targetPos.z - 5.5
      );

      const meteorGroup = new THREE.Group();
      meteorGroup.position.copy(spawnPos);

      const rockMesh = new THREE.Mesh(
        meteorRockGeo,
        new THREE.MeshStandardMaterial({
          color: 0x3b0b0e,
          emissive: 0xff2211,
          emissiveIntensity: 1.5,
          roughness: 0.7
        })
      );
      rockMesh.castShadow = !isSoftwareGl;

      const glowShell = new THREE.Mesh(
        meteorGlowGeo,
        new THREE.MeshBasicMaterial({
          color: 0xff3b1f,
          transparent: true,
          opacity: 0.38,
          blending: THREE.AdditiveBlending
        })
      );
      meteorGroup.add(rockMesh, glowShell);
      scene.add(meteorGroup);

      const warnMat = new THREE.MeshBasicMaterial({
        color: 0xff2e4c,
        transparent: true,
        opacity: 0.75,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending
      });
      const warnRing = new THREE.Mesh(
        new THREE.RingGeometry(2.5, 2.85, 32),
        warnMat
      );
      warnRing.rotation.x = -Math.PI / 2;
      warnRing.position.set(targetPos.x, 0.06, targetPos.z);
      scene.add(warnRing);

      const lightSlot = lightPool.acquirePersistent();
      lightSlot.light.color.setHex(0xff3311);
      lightSlot.light.distance = 18;
      lightSlot.light.intensity = 6.0;
      lightSlot.light.position.copy(spawnPos);

      activeMeteors.push({
        group: meteorGroup,
        warnRing,
        warnMat,
        startPos: spawnPos,
        targetPos: new THREE.Vector3(targetPos.x, 1.0, targetPos.z),
        elapsed: 0,
        duration: overloadTimer > 0 ? 0.38 : 0.48,
        lightSlot
      });
    };

    const detonateMeteor = (pos: THREE.Vector3) => {
      soundRef.current.playExplosion(true);
      cameraTrauma = 1.0;
      callbacksRef.current.onImpactFlash(0.85);

      _flashPos.set(pos.x, 2.2, pos.z);
      lightPool.spawnFlash(_flashPos, 0xff3311, 10.0, 22, 0.55);
      spawnShockwave(pos, 0xff3322, 7.6, 0.45);

      for (let i = 0; i < 65; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 4 + Math.random() * 14;
        physicalSparks.spawn(
          pos.x,
          0.6,
          pos.z,
          Math.cos(a) * spd,
          6 + Math.random() * 13,
          Math.sin(a) * spd,
          0.7 + Math.random() * 0.5,
          1.1 + Math.random() * 1.1,
          i % 2 === 0 ? 0xff3b1f : 0xffaa33
        );
      }

      for (let i = 0; i < 55; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 2 + Math.random() * 10;
        glowParticles.emit({
          x: pos.x + (Math.random() - 0.5) * 1.2,
          y: 0.6,
          z: pos.z + (Math.random() - 0.5) * 1.2,
          vx: Math.cos(a) * spd,
          vy: 3 + Math.random() * 8,
          vz: Math.sin(a) * spd,
          gravity: -5,
          drag: 0.94,
          life: 0.45 + Math.random() * 0.3,
          startSize: 2.6,
          endSize: 0.2,
          c1: [1.0, 0.5, 0.15],
          c2: [0.65, 0.05, 0.02],
          shape: 0
        });
      }

      damageMonstersInRadius(pos, 5.2, 110, 12.0);
      checkMonolithHits(pos, 5.2, 0xff2e4c);

      const scorchMat = new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uFade: { value: 1.0 } },
        vertexShader: SCORCH_VERT,
        fragmentShader: SCORCH_FRAG,
        transparent: true,
        depthWrite: false
      });
      const scorchMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(6.8, 6.8),
        scorchMat
      );
      scorchMesh.rotation.x = -Math.PI / 2;
      scorchMesh.position.set(pos.x, 0.035, pos.z);
      scene.add(scorchMesh);

      const craterLight = lightPool.acquirePersistent();
      craterLight.light.color.setHex(0xff3d14);
      craterLight.light.distance = 10;
      craterLight.light.intensity = 3.2;
      craterLight.light.position.set(pos.x, 1.0, pos.z);

      scorchZones.push({
        mesh: scorchMesh,
        mat: scorchMat,
        pos: new THREE.Vector3(pos.x, 0.1, pos.z),
        life: 7.0,
        maxLife: 7.0,
        smokeAcc: 0,
        craterLight
      });
    };

    const raycaster = new THREE.Raycaster();
    const pointerNDC = new THREE.Vector2(0, 0);
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const cursorWorldPos = new THREE.Vector3(0, 0, -6);
    let isPointerDown = false;
    let isOrbiting = false;
    let orbitPointerId: number | null = null;
    let lastOrbitX = 0;
    let lastOrbitY = 0;
    let hasPointerMoved = false;
    let lastClientX = 0;
    let lastClientY = 0;

    const updateAimFromClientXY = (clientX: number, clientY: number) => {
      hasPointerMoved = true;
      lastClientX = clientX;
      lastClientY = clientY;
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNDC.x = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      pointerNDC.y = -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
      raycaster.setFromCamera(pointerNDC, camera);
      if (raycaster.ray.intersectPlane(groundPlane, _hit)) {
        _hit.x = THREE.MathUtils.clamp(_hit.x, -21, 21);
        _hit.z = THREE.MathUtils.clamp(_hit.z, -21, 21);
        _hit.y = 0;
        cursorWorldPos.copy(_hit);
        reticleMesh.position.set(_hit.x, 0.05, _hit.z);
      }
    };

    const triggerSpellFusion = (
      firstSpell: SpellId,
      secondSpell: SpellId,
      targetPos: THREE.Vector3
    ) => {
      const pairKey = (
        [firstSpell, secondSpell].sort((a, b) => a - b).join("+") as
          | "1+2"
          | "2+3"
          | "1+3"
      );
      soundRef.current.playFusion(pairKey);

      const impact = new THREE.Vector3(targetPos.x, 0.4, targetPos.z);

      // Project world impact to NDC for the full-screen fusion particle field & trigger hit-stop timeScale pause
      _projVec.copy(impact).project(camera);
      const epicX = THREE.MathUtils.clamp(_projVec.x, -0.82, 0.82);
      const epicY = THREE.MathUtils.clamp(_projVec.y, -0.82, 0.82);

      if (pairKey === "1+2") {
        fusionField.trigger(epicX, epicY, 0xff7722, 0x47e4ff, 0.92);
        triggerCastMagicCircle(0xff7722, 0x47e4ff, 1.2);
        hitStopHoldTimer = 0.15;
        hitStopRecoverTimer = HIT_STOP_RECOVERY_DUR;
        timeScale = 0.0;

        // 烈焰雷暴 (Fireball + Chain Lightning)
        fusionBannerTitle = "融合連招 · 烈焰雷暴";
        fusionBannerSubtitle = "火雷等離子爆震 (+90 疊加傷害)";
        fusionBannerColor = "#ffb84d";
        fusionBannerTimer = 2.1;

        _flashPos.set(impact.x, 1.8, impact.z);
        lightPool.spawnFlash(_flashPos, 0xffaa33, 9.5, 20, 0.45);
        spawnShockwave(impact, 0xff7722, 6.8, 0.38);
        spawnShockwave(impact, 0x55eeff, 8.2, 0.44);
        cameraTrauma = Math.min(1, cameraTrauma + 0.45);
        callbacksRef.current.onImpactFlash(0.32);

        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 + Math.random() * 0.35;
          const r = 3.2 + Math.random() * 2.2;
          const arcEnd = new THREE.Vector3(
            impact.x + Math.cos(a) * r,
            0.25,
            impact.z + Math.sin(a) * r
          );
          spawnLightningBolt(impact, arcEnd, 14, 0.9, true);
        }

        for (let i = 0; i < 72; i++) {
          const a = (i / 72) * Math.PI * 4 + Math.random() * 0.4;
          const spd = 3.0 + Math.random() * 10.5;
          const isCyan = i % 2 === 0;
          glowParticles.emit({
            x: impact.x + Math.cos(a) * 0.35,
            y: 0.45 + Math.random() * 0.6,
            z: impact.z + Math.sin(a) * 0.35,
            vx: Math.cos(a) * spd - Math.sin(a) * 2.4,
            vy: 2.2 + Math.random() * 6.5,
            vz: Math.sin(a) * spd + Math.cos(a) * 2.4,
            gravity: -6.5,
            drag: 0.93,
            life: 0.42 + Math.random() * 0.28,
            startSize: 1.65 + Math.random() * 0.95,
            endSize: 0.08,
            c1: isCyan ? [0.45, 0.95, 1.0] : [1.0, 0.82, 0.25],
            c2: isCyan ? [0.15, 0.55, 1.0] : [1.0, 0.2, 0.05],
            shape: isCyan ? 1 : 0
          });
        }
        for (let i = 0; i < 36; i++) {
          const a = Math.random() * Math.PI * 2;
          const spd = 4.0 + Math.random() * 12.0;
          physicalSparks.spawn(
            impact.x,
            0.55,
            impact.z,
            Math.cos(a) * spd,
            5.0 + Math.random() * 9.0,
            Math.sin(a) * spd,
            0.55 + Math.random() * 0.35,
            0.9 + Math.random() * 0.7,
            i % 2 === 0 ? 0xff9922 : 0x66ebff
          );
        }

        damageMonstersInRadius(impact, 5.2, 90, 11.0);
        checkMonolithHits(impact, 5.2, 0xffaa33);
        addHitCharge(12, impact, true);
      } else if (pairKey === "2+3") {
        fusionField.trigger(epicX, epicY, 0x47d7ff, 0xb86bff, 0.98);
        triggerCastMagicCircle(0x47d7ff, 0xb86bff, 1.25);
        hitStopHoldTimer = 0.18;
        hitStopRecoverTimer = HIT_STOP_RECOVERY_DUR;
        timeScale = 0.0;

        // 天雷隕滅 (Chain Lightning + Meteor Shower)
        fusionBannerTitle = "融合連招 · 天雷隕滅";
        fusionBannerSubtitle = "天穹雷柱審判轟擊 (+110 疊加傷害)";
        fusionBannerColor = "#8ee6ff";
        fusionBannerTimer = 2.1;

        _flashPos.set(impact.x, 2.5, impact.z);
        lightPool.spawnFlash(_flashPos, 0x88ccff, 11.0, 24, 0.52);
        spawnShockwave(impact, 0x8d52ff, 8.5, 0.46);
        spawnShockwave(impact, 0x47d7ff, 6.2, 0.36);
        cameraTrauma = Math.min(1, cameraTrauma + 0.65);
        callbacksRef.current.onImpactFlash(0.45);

        for (let p = 0; p < 4; p++) {
          const a = (p / 4) * Math.PI * 2 + Math.random() * 0.5;
          const offR = p === 0 ? 0 : 1.7;
          const gnd = new THREE.Vector3(
            impact.x + Math.cos(a) * offR,
            0.2,
            impact.z + Math.sin(a) * offR
          );
          const sky = new THREE.Vector3(
            gnd.x + (Math.random() - 0.5) * 1.4,
            24.0,
            gnd.z + (Math.random() - 0.5) * 1.4
          );
          spawnLightningBolt(sky, gnd, 26, 1.35, false);
        }

        for (let i = 0; i < 85; i++) {
          const a = Math.random() * Math.PI * 2;
          const spd = 2.5 + Math.random() * 12.5;
          const isViolet = i % 3 === 0;
          glowParticles.emit({
            x: impact.x + (Math.random() - 0.5) * 0.9,
            y: 0.4 + Math.random() * 3.2,
            z: impact.z + (Math.random() - 0.5) * 0.9,
            vx: Math.cos(a) * spd,
            vy: 3.5 + Math.random() * 9.5,
            vz: Math.sin(a) * spd,
            gravity: -9.5,
            drag: 0.93,
            life: 0.38 + Math.random() * 0.28,
            startSize: 1.55 + Math.random() * 0.85,
            endSize: 0.06,
            c1: isViolet ? [0.78, 0.42, 1.0] : [0.75, 0.98, 1.0],
            c2: isViolet ? [0.35, 0.08, 0.95] : [0.15, 0.65, 1.0],
            shape: 1
          });
        }
        for (let i = 0; i < 40; i++) {
          const a = Math.random() * Math.PI * 2;
          const spd = 4.5 + Math.random() * 13.0;
          physicalSparks.spawn(
            impact.x,
            0.6,
            impact.z,
            Math.cos(a) * spd,
            6.0 + Math.random() * 11.0,
            Math.sin(a) * spd,
            0.6 + Math.random() * 0.4,
            0.95 + Math.random() * 0.8,
            i % 2 === 0 ? 0x6be4ff : 0xc958ff
          );
        }

        damageMonstersInRadius(impact, 5.8, 110, 12.5);
        checkMonolithHits(impact, 5.8, 0x8d52ff);
        addHitCharge(14, impact, true);
      } else {
        fusionField.trigger(epicX, epicY, 0xffd866, 0xff2e4c, 1.02);
        triggerCastMagicCircle(0xffd866, 0xff2e4c, 1.3);
        hitStopHoldTimer = 0.18;
        hitStopRecoverTimer = HIT_STOP_RECOVERY_DUR;
        timeScale = 0.0;

        // 煉獄星爆 (Fireball + Meteor Shower)
        fusionBannerTitle = "融合連招 · 煉獄星爆";
        fusionBannerSubtitle = "熔岩星環二次連鎖大爆發 (+125 疊加傷害)";
        fusionBannerColor = "#ff5a36";
        fusionBannerTimer = 2.1;

        _flashPos.set(impact.x, 2.4, impact.z);
        lightPool.spawnFlash(_flashPos, 0xff4411, 12.0, 26, 0.58);
        spawnShockwave(impact, 0xff2e4c, 9.0, 0.48);
        spawnShockwave(impact, 0xffbb33, 6.5, 0.36);
        cameraTrauma = Math.min(1, cameraTrauma + 0.75);
        callbacksRef.current.onImpactFlash(0.55);

        for (let i = 0; i < 95; i++) {
          const a = Math.random() * Math.PI * 2;
          const spd = 3.0 + Math.random() * 13.5;
          glowParticles.emit({
            x: impact.x + (Math.random() - 0.5) * 1.1,
            y: 0.4 + Math.random() * 1.2,
            z: impact.z + (Math.random() - 0.5) * 1.1,
            vx: Math.cos(a) * spd,
            vy: 4.5 + Math.random() * 10.5,
            vz: Math.sin(a) * spd,
            gravity: -8.0,
            drag: 0.94,
            life: 0.48 + Math.random() * 0.35,
            startSize: 2.35 + Math.random() * 1.1,
            endSize: 0.14,
            c1: [1.0, 0.94, 0.62],
            c2: [0.95, 0.12, 0.03],
            shape: 0
          });
        }
        for (let s = 0; s < 18; s++) {
          const a = (s / 18) * Math.PI * 2;
          smokeParticles.emit({
            x: impact.x + Math.cos(a) * 1.6,
            y: 0.4,
            z: impact.z + Math.sin(a) * 1.6,
            vx: Math.cos(a) * 3.5,
            vy: 2.5 + Math.random() * 3.0,
            vz: Math.sin(a) * 3.5,
            drag: 0.97,
            life: 1.0 + Math.random() * 0.5,
            startSize: 2.0,
            endSize: 5.0,
            alpha: 0.58,
            c1: [0.16, 0.08, 0.06],
            c2: [0.03, 0.02, 0.03],
            shape: Math.random()
          });
        }
        for (let i = 0; i < 45; i++) {
          const a = Math.random() * Math.PI * 2;
          const spd = 5.0 + Math.random() * 14.0;
          physicalSparks.spawn(
            impact.x,
            0.65,
            impact.z,
            Math.cos(a) * spd,
            6.5 + Math.random() * 12.0,
            Math.sin(a) * spd,
            0.65 + Math.random() * 0.45,
            1.15 + Math.random() * 0.9,
            i % 2 === 0 ? 0xffdd55 : 0xff3311
          );
        }

        damageMonstersInRadius(impact, 6.2, 125, 13.5);
        checkMonolithHits(impact, 6.2, 0xff5a36);
        addHitCharge(16, impact, true);
      }
    };

    const executeCast = () => {
      if (pausedRef.current || gameOver || castCooldown > 0) return;
      const dx = cursorWorldPos.x - wizardRig.group.position.x;
      const dz = cursorWorldPos.z - wizardRig.group.position.z;
      wizardYaw = Math.atan2(dx, dz);
      wizardRig.group.rotation.y = wizardYaw;
      wizardRig.group.updateMatrixWorld();
      wizardRig.staffCrystal.getWorldPosition(_staffTipWorld);
      wizardRecoil = 1.0;
      triggerWizardCastAnimation(wizardRig);

      const spellId = spellRef.current;
      const spellData = SPELLS[spellId];
      castCooldown =
        overloadTimer > 0 ? spellData.cooldown * 0.55 : spellData.cooldown;

      if (spellId === 1) {
        castFireball(_staffTipWorld, cursorWorldPos);
      } else if (spellId === 2) {
        castChainLightning(_staffTipWorld, cursorWorldPos);
      } else if (spellId === 3) {
        castMeteor(cursorWorldPos);
        triggerCastMagicCircle(0xff2e4c, 0xffbb44, 0.9);
      }

      if (overloadTimer > 0 && spellId !== 3) {
        triggerCastMagicCircle(spellData.color, 0xc958ff, 0.55);
      }

      if (
        lastCastSpell !== null &&
        lastCastSpell !== spellId &&
        simTimeSec - lastCastTime <= COMBO_WINDOW
      ) {
        triggerSpellFusion(lastCastSpell, spellId, cursorWorldPos);
        lastCastSpell = null;
        lastCastTime = -10;
      } else {
        lastCastSpell = spellId;
        lastCastTime = simTimeSec;
      }
      emitTelemetryNow(currentFps);
    };

    externalSpawnRef.current = () => {
      soundRef.current.ensureContext();
      spawnMonsterPackAt(cursorWorldPos);
    };

    externalStageCmdRef.current = (cmd: StageActionCommand) => {
      soundRef.current.ensureContext();
      if (cmd.type === "retry") {
        startStage(stageIndex, true);
      } else if (cmd.type === "restart") {
        startStage(0, true);
      } else if (cmd.type === "next") {
        const next = (stageIndex + 1) % STAGES.length;
        startStage(next, false);
      } else if (cmd.type === "purge_next") {
        purgeAllMonstersAndStartNextStage();
      } else if (cmd.type === "goto" && cmd.stageIndex !== undefined) {
        startStage(cmd.stageIndex, true);
      }
    };

    const domEl = renderer.domElement;

    let lastMoveTime = 0;
    const onPointerMove = (e: PointerEvent) => {
      if (isOrbiting && (orbitPointerId === null || e.pointerId === orbitPointerId)) {
        const dx = e.clientX - lastOrbitX;
        const dy = e.clientY - lastOrbitY;
        lastOrbitX = e.clientX;
        lastOrbitY = e.clientY;
        targetAzimuth -= dx * 0.0075;
        targetPolar = THREE.MathUtils.clamp(targetPolar - dy * 0.0055, 0.22, 1.18);
        return;
      }
      const now = performance.now();
      if (now - lastMoveTime < 12) return;
      lastMoveTime = now;
      updateAimFromClientXY(e.clientX, e.clientY);
    };

    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    const onPointerDown = (e: PointerEvent) => {
      soundRef.current.ensureContext();

      // Right mouse drag OR Shift + Left mouse drag rotates the camera 360° around the locked wizard
      const wantsOrbit = e.button === 2 || (e.button === 0 && e.shiftKey);
      if (wantsOrbit) {
        e.preventDefault();
        isOrbiting = true;
        isPointerDown = false;
        orbitPointerId = e.pointerId;
        lastOrbitX = e.clientX;
        lastOrbitY = e.clientY;
        domEl.style.cursor = "grabbing";
        try {
          domEl.setPointerCapture(e.pointerId);
        } catch {
          // ignore if capture is unsupported
        }
        return;
      }

      updateAimFromClientXY(e.clientX, e.clientY);
      if (pausedRef.current) return;

      if (e.button !== undefined && e.button !== 0 && e.pointerType === "mouse") {
        return;
      }

      if (spawnModeRef.current) {
        spawnMonsterPackAt(cursorWorldPos);
        return;
      }

      isPointerDown = true;
      executeCast();
    };

    const onPointerUp = (e?: PointerEvent) => {
      if (isOrbiting && (!e || orbitPointerId === null || e.pointerId === orbitPointerId)) {
        isOrbiting = false;
        if (e) {
          try {
            domEl.releasePointerCapture(e.pointerId);
          } catch {
            // ignore
          }
        }
        orbitPointerId = null;
        domEl.style.cursor = "crosshair";
      }
      isPointerDown = false;
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      targetDistance = THREE.MathUtils.clamp(
        targetDistance + e.deltaY * 0.018,
        10.5,
        42.0
      );
    };

    const onWindowBlur = () => {
      onPointerUp();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "p" || e.key === "P" || e.key === " ") {
        if (e.key === " ") e.preventDefault();
        callbacksRef.current.onTogglePause();
        return;
      }
      if (e.key === "1") callbacksRef.current.onSelectSpell(1);
      if (e.key === "2") callbacksRef.current.onSelectSpell(2);
      if (e.key === "3") callbacksRef.current.onSelectSpell(3);
      if ((e.key === "e" || e.key === "E") && !pausedRef.current) {
        soundRef.current.ensureContext();
        spawnMonsterPackAt(cursorWorldPos);
      }
      if (e.key === "m" || e.key === "M") {
        callbacksRef.current.onToggleSpawnMode();
      }
    };

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      const nextRatio = isSoftwareGl
        ? 1
        : Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(nextRatio);
      renderer.setSize(w, h);
      glowParticles.material.uniforms.uPixelRatio.value = nextRatio;
      smokeParticles.material.uniforms.uPixelRatio.value = nextRatio;
      fusionField.setViewport(camera.aspect, nextRatio);
    };

    let contextLost = false;
    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
    };
    const onContextRestored = () => {
      contextLost = false;
    };

    domEl.addEventListener("pointermove", onPointerMove);
    domEl.addEventListener("contextmenu", onContextMenu);
    domEl.addEventListener("pointerdown", onPointerDown);
    domEl.addEventListener("pointercancel", onPointerUp);
    domEl.addEventListener("wheel", onWheel, { passive: false });
    domEl.addEventListener("webglcontextlost", onContextLost);
    domEl.addEventListener("webglcontextrestored", onContextRestored);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("blur", onWindowBlur);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onResize);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Begin Campaign at Stage 1
    startStage(0, true);

    let lastTime = performance.now();
    let fpsCounter = 0;
    let fpsTimer = 0;
    let currentFps = 60;
    let ambientDustTimer = 0;
    let frameId = 0;
    let disposed = false;

    const createTemplateFromGltf = (gltf: {
      scene: THREE.Group;
      animations: THREE.AnimationClip[];
    }): MonsterGltfTemplate => {
      let hasSkinnedMesh = false;
      gltf.scene.traverse((obj) => {
        if ((obj as THREE.SkinnedMesh).isSkinnedMesh) {
          hasSkinnedMesh = true;
        }
      });
      return {
        scene: gltf.scene,
        animations: gltf.animations,
        hasSkinnedMesh
      };
    };

    void loadGltfModel(WIZARD_GLB_URL)
      .then((gltf) => {
        if (disposed) return;
        attachWizardGltf(wizardRig, gltf, !isSoftwareGl);
        wizardGltfReady = true;
      })
      .catch(() => {
        wizardGltfReady = true;
      });

    void Promise.allSettled([
      loadGltfModel(MONSTER_GOLEM_GLB_URL),
      loadGltfModel(MONSTER_HOUND_GLB_URL),
      loadGltfModel(MONSTER_RAVEN_GLB_URL),
      loadGltfModel(MONSTER_CHARGER_GLB_URL)
    ]).then(([golemRes, houndRes, ravenRes, chargerRes]) => {
      if (disposed) return;
      if (golemRes.status === "fulfilled") {
        const tpl = createTemplateFromGltf(golemRes.value);
        monsterTemplates.golem = tpl;
        monsterTemplates.boss = tpl;
      }
      if (houndRes.status === "fulfilled") {
        monsterTemplates.hound = createTemplateFromGltf(houndRes.value);
      }
      if (ravenRes.status === "fulfilled") {
        monsterTemplates.raven = createTemplateFromGltf(ravenRes.value);
      }
      if (chargerRes.status === "fulfilled") {
        monsterTemplates.charger = createTemplateFromGltf(chargerRes.value);
      }
      for (const m of monsters) {
        upgradeMonsterToGltf(m, monsterTemplates, !isSoftwareGl);
      }
      monstersGltfReady = true;
    });

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== "function") {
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

    const tick = () => {
      if (disposed) return;
      if (contextLost) {
        frameId = requestAnimationFrame(tick);
        return;
      }

      const now = performance.now();
      const rawDt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (spawnModeRef.current) {
        reticleMat.uniforms.uColor.value.setHex(0x42e88a);
        reticleMesh.scale.setScalar(1.35);
      } else {
        const sId = spellRef.current;
        const col = SPELLS[sId].color;
        reticleMat.uniforms.uColor.value.setHex(col);
        wizardRig.staffCrystalMat.color.setHex(col);
        wizardRig.eyeMat.color.setHex(col);
        if (wizardRig.visorMat) {
          wizardRig.visorMat.emissive.setHex(col);
        }
        reticleMesh.scale.setScalar(sId === 3 ? 1.55 : sId === 2 ? 0.95 : 1.05);
      }

      fpsCounter++;
      fpsTimer += rawDt;
      if (fpsTimer >= 0.3) {
        currentFps = Math.round(fpsCounter / fpsTimer);
        fpsCounter = 0;
        fpsTimer = 0;
        emitTelemetryNow(currentFps);
      }

      if (pausedRef.current) {
        updateCameraPosition(rawDt);
        if (hasPointerMoved && !isOrbiting) {
          updateAimFromClientXY(lastClientX, lastClientY);
        }
        renderer.render(scene, camera);
        if (isSoftwareGl) {
          afterDraw(tick);
        } else {
          frameId = requestAnimationFrame(tick);
        }
        return;
      }

      // Hit-stop timeScale pause + exponential ramp recovery on Fusion Spell trigger
      if (hitStopHoldTimer > 0) {
        hitStopHoldTimer = Math.max(0, hitStopHoldTimer - rawDt);
        timeScale = 0.0;
      } else if (hitStopRecoverTimer > 0) {
        hitStopRecoverTimer = Math.max(0, hitStopRecoverTimer - rawDt);
        const rec = 1.0 - hitStopRecoverTimer / HIT_STOP_RECOVERY_DUR;
        timeScale = 0.08 + 0.92 * (rec * rec);
      } else {
        timeScale = 1.0;
      }

      // Full-screen fusion particle field & banner advance on wall-clock rawDt even while timeScale == 0
      fusionField.update(rawDt);
      if (fusionBannerTimer > 0) {
        fusionBannerTimer = Math.max(0, fusionBannerTimer - rawDt);
      }

      const dt = rawDt * timeScale;
      simTimeSec += dt;
      const elapsedSec = simTimeSec;

      if (lastCastSpell !== null && simTimeSec - lastCastTime > COMBO_WINDOW) {
        lastCastSpell = null;
      }

      lightPool.resetFrame();
      reticleMat.uniforms.uTime.value = elapsedSec;

      if (!gameOver) {
        if (castCooldown > 0) castCooldown -= dt;
        if (isPointerDown && !spawnModeRef.current && castCooldown <= 0) {
          executeCast();
        }
        // Passive Arcane Ward regeneration out of recent hits
        if (wizardHp < wizardMaxHp && elapsedSec - wizardLastHurtTime > 2.6) {
          wizardHp = Math.min(wizardMaxHp, wizardHp + dt * 3.5);
        }

        // Critical ward warning (< 30%): continuously emit fine white shatter particles around wizard
        const criticalThreshold = wizardMaxHp * 0.3;
        if (wizardHp > 0 && wizardHp < criticalThreshold) {
          const danger = 1 - wizardHp / criticalThreshold;
          const shatterRate = 28 + danger * 64;
          wardCrackAcc += dt * shatterRate;
          while (wardCrackAcc >= 1) {
            wardCrackAcc -= 1;
            const theta = Math.random() * Math.PI * 2;
            const r = 1.05 + Math.random() * 0.45;
            const py = 0.45 + Math.random() * 1.55;
            glowParticles.emit({
              x: wizardRig.group.position.x + Math.cos(theta) * r,
              y: py,
              z: wizardRig.group.position.z + Math.sin(theta) * r,
              vx: Math.cos(theta) * (0.9 + Math.random() * 1.4),
              vy: 0.4 + Math.random() * 1.8,
              vz: Math.sin(theta) * (0.9 + Math.random() * 1.4),
              gravity: -4.5,
              drag: 0.94,
              life: 0.28 + Math.random() * 0.22,
              startSize: 0.28 + Math.random() * 0.16,
              endSize: 0.02,
              alpha: 0.92,
              c1: [1.0, 1.0, 1.0],
              c2: [0.82, 0.94, 1.0],
              shape: 1
            });
          }
        } else {
          wardCrackAcc = 0;
        }
      }

      if (wardShieldFlash > 0) {
        wardShieldFlash = Math.max(0, wardShieldFlash - dt * 2.8);
        wizardRig.wardShieldMat.opacity = wardShieldFlash * 0.65;
        wizardRig.wardShield.rotation.y += dt * 4.5;
      } else {
        wizardRig.wardShieldMat.opacity = 0;
      }

      // Stage Clear check: automatically halt next stage's attack until player clicks button
      if (!gameOver && !stageCleared && !campaignComplete && monsters.length === 0) {
        stageCleared = true;
        for (let i = activeEnemyBolts.length - 1; i >= 0; i--) {
          const eb = activeEnemyBolts[i];
          scene.remove(eb.mesh);
          eb.mat.dispose();
        }
        activeEnemyBolts.length = 0;
        soundRef.current.playStageClear();
        if (stageIndex >= STAGES.length - 1) {
          campaignComplete = true;
        }
        emitTelemetryNow(currentFps);
      }

      if (overloadTimer > 0) {
        overloadTimer -= dt;
        wizardRig.overloadRingMat.opacity =
          0.55 + 0.3 * Math.sin(elapsedSec * 12);
        wizardRig.overloadRing.rotation.z += dt * 3.5;
        if (Math.random() < 0.45) {
          const a = Math.random() * Math.PI * 2;
          glowParticles.emit({
            x: wizardRig.group.position.x + Math.cos(a) * 1.4,
            y: 0.3,
            z: wizardRig.group.position.z + Math.sin(a) * 1.4,
            vx: 0,
            vy: 2.5 + Math.random() * 2,
            vz: 0,
            life: 0.5,
            startSize: 0.6,
            endSize: 0.05,
            c1: [0.85, 0.45, 1.0],
            c2: [1.0, 0.8, 0.4],
            shape: 1
          });
        }
        if (overloadTimer <= 0) {
          overloadTimer = 0;
          hitCharge = 0;
          wizardRig.overloadRingMat.opacity = 0;
        }
      }

      // Ground-projected charging Magic Circle shader beneath wizard for high-tier spells & combo/overload charge
      if (castCircleBurstTimer > 0) {
        castCircleBurstTimer = Math.max(0, castCircleBurstTimer - rawDt);
        const burstRatio = castCircleBurstTimer / Math.max(0.01, castCircleBurstDur);
        castCircleCharge = Math.max(castCircleCharge, 0.72 + 0.28 * burstRatio);
        castCircleIntensity = THREE.MathUtils.damp(
          castCircleIntensity,
          0.65 + 0.75 * burstRatio,
          12,
          rawDt
        );
        if (Math.random() < 0.55) {
          const ra = Math.random() * Math.PI * 2;
          const rr = 2.0 + Math.random() * 0.75;
          glowParticles.emit({
            x: wizardRig.group.position.x + Math.cos(ra) * rr,
            y: 0.14,
            z: wizardRig.group.position.z + Math.sin(ra) * rr,
            vx: -Math.cos(ra) * 0.55,
            vy: 1.8 + Math.random() * 2.2,
            vz: -Math.sin(ra) * 0.55,
            life: 0.45,
            startSize: 0.52,
            endSize: 0.04,
            c1: [castCircleColorA.r, castCircleColorA.g, castCircleColorA.b],
            c2: [castCircleColorB.r, castCircleColorB.g, castCircleColorB.b],
            shape: 1
          });
        }
      } else {
        const isHighTierSelected = !spawnModeRef.current && spellRef.current === 3;
        const isComboPrimed = lastCastSpell !== null && !stageCleared && !gameOver;
        const isOverloaded = overloadTimer > 0;
        if (isOverloaded) {
          castCircleColorA.setHex(0xc958ff);
          castCircleColorB.setHex(0xffd584);
          castCircleCharge = THREE.MathUtils.damp(castCircleCharge, 0.82, 5, rawDt);
          castCircleIntensity = THREE.MathUtils.damp(castCircleIntensity, 0.85, 6, rawDt);
        } else if (isComboPrimed) {
          const primerCol = SPELLS[lastCastSpell!].color;
          castCircleColorA.setHex(primerCol);
          castCircleColorB.setHex(0xffe194);
          const comboElapsed = Math.min(1, (simTimeSec - lastCastTime) / COMBO_WINDOW);
          castCircleCharge = THREE.MathUtils.damp(
            castCircleCharge,
            0.42 + (1 - comboElapsed) * 0.38,
            7,
            rawDt
          );
          castCircleIntensity = THREE.MathUtils.damp(castCircleIntensity, 0.72, 7, rawDt);
        } else if (isHighTierSelected && !gameOver) {
          castCircleColorA.setHex(0xff2e4c);
          castCircleColorB.setHex(0xffaa33);
          const holdCharge = isPointerDown ? 0.86 : 0.48;
          castCircleCharge = THREE.MathUtils.damp(castCircleCharge, holdCharge, 5, rawDt);
          castCircleIntensity = THREE.MathUtils.damp(
            castCircleIntensity,
            isPointerDown ? 0.92 : 0.52,
            6,
            rawDt
          );
        } else {
          castCircleCharge = THREE.MathUtils.damp(castCircleCharge, 0, 6, rawDt);
          castCircleIntensity = THREE.MathUtils.damp(castCircleIntensity, 0, 7, rawDt);
        }
      }

      magicCircleMesh.position.set(
        wizardRig.group.position.x,
        0.048,
        wizardRig.group.position.z
      );
      magicCircleMat.uniforms.uTime.value += rawDt;
      magicCircleMat.uniforms.uCharge.value = castCircleCharge;
      magicCircleMat.uniforms.uIntensity.value = castCircleIntensity;
      magicCircleMat.uniforms.uColorA.value.copy(castCircleColorA);
      magicCircleMat.uniforms.uColorB.value.copy(castCircleColorB);
      magicCircleMesh.scale.setScalar(0.88 + castCircleCharge * 0.24);

      ambientDustTimer += dt * 16;
      while (ambientDustTimer >= 1) {
        ambientDustTimer -= 1;
        glowParticles.emit({
          x: (Math.random() - 0.5) * 32,
          y: 0.2 + Math.random() * 4.5,
          z: (Math.random() - 0.5) * 28,
          vx: (Math.random() - 0.5) * 0.6,
          vy: 0.25 + Math.random() * 0.45,
          vz: (Math.random() - 0.5) * 0.6,
          life: 2.2 + Math.random() * 1.5,
          startSize: 0.38,
          endSize: 0.05,
          alpha: 0.45,
          c1: [0.45, 0.55, 0.85],
          c2: [0.25, 0.3, 0.55],
          shape: 0
        });
      }

      const targetYaw = Math.atan2(
        cursorWorldPos.x - wizardRig.group.position.x,
        cursorWorldPos.z - wizardRig.group.position.z
      );
      let diff = targetYaw - wizardYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      wizardYaw += diff * Math.min(1, dt * 16);
      wizardRig.group.rotation.y = wizardYaw;

      if (wizardRecoil > 0) wizardRecoil = Math.max(0, wizardRecoil - dt * 5.5);
      updateWizardAnimation(wizardRig, dt, wizardRecoil, elapsedSec);

      for (const m of monolithTargets) {
        m.crystal.rotation.y += dt * 1.1;
        m.crystal.position.y =
          m.baseY + Math.sin(elapsedSec * 2.5 + m.phase) * 0.16;
        if (m.hitFlash > 0) {
          m.hitFlash = Math.max(0, m.hitFlash - dt * 4.0);
          m.crystalMat.emissiveIntensity = 0.85 + m.hitFlash * 3.0;
          if (m.hitFlash === 0) m.crystalMat.emissive.setHex(0x5c24b8);
        }
        if (m.shake > 0) {
          m.shake = Math.max(0, m.shake - dt * 5.0);
          m.crystal.position.x = (Math.random() - 0.5) * 0.25 * m.shake;
          m.crystal.position.z = (Math.random() - 0.5) * 0.25 * m.shake;
        } else {
          m.crystal.position.x = 0;
          m.crystal.position.z = 0;
        }
      }

      // Update Monsters: 5 archetypes, adjustable speed scale, hit shake, melee & ranged attacks, 0.5s light-blue slow shader overlay
      const speedScale = monsterSpeedScaleRef.current;
      for (let i = 0; i < monsters.length; i++) {
        const m = monsters[i];

        // Remove previous frame's hit-shake offset before advancing movement
        m.group.position.x -= m.shakeOffsetX;
        m.group.position.z -= m.shakeOffsetZ;

        if (m.slowTimer > 0) {
          m.slowTimer -= dt;
          m.speed = m.baseSpeed * 0.25;
          m.slowOverlayMat.uniforms.uTime.value = elapsedSec;
          m.slowOverlayMat.uniforms.uSlowAlpha.value = Math.min(
            1,
            m.slowTimer / 0.5
          );
          if (m.slowTimer <= 0) {
            m.slowTimer = 0;
            m.speed = m.baseSpeed;
            m.slowOverlayMesh.visible = false;
            m.slowOverlayMat.uniforms.uSlowAlpha.value = 0;
            if (m.hitFlash === 0) {
              for (const rec of m.materials) {
                rec.mat.emissive.copy(rec.origEmissive);
                rec.mat.emissiveIntensity = rec.origEmissiveIntensity;
                rec.mat.color.copy(rec.origColor);
                rec.mat.transparent = rec.origTransparent;
                rec.mat.opacity = rec.origOpacity;
              }
            }
          }
        }

        const effectiveSpeed = m.speed * speedScale;
        const dx = wizardRig.group.position.x - m.group.position.x;
        const dz = wizardRig.group.position.z - m.group.position.z;
        const dist = Math.hypot(dx, dz);
        const isInMeleeRange = dist <= m.attackRange;
        const isRangedOrbit =
          m.kind === "raven" && dist <= m.attackRange && dist >= 4.2;

        if (!gameOver) {
          if (m.kind === "raven") {
            if (dist > m.attackRange) {
              const inv = 1 / Math.max(0.01, dist);
              m.group.position.x += dx * inv * effectiveSpeed * dt;
              m.group.position.z += dz * inv * effectiveSpeed * dt;
            } else {
              const inv = 1 / Math.max(0.01, dist);
              const tx = -dz * inv;
              const tz = dx * inv;
              const radial = dist < 5.5 ? -0.45 : 0;
              m.group.position.x +=
                (tx * 0.8 + dx * inv * radial) * effectiveSpeed * dt;
              m.group.position.z +=
                (tz * 0.8 + dz * inv * radial) * effectiveSpeed * dt;
            }

            m.attackCooldown -= dt;
            if (m.attackCooldown <= 0 && dist <= 13.5) {
              m.attackCooldown = m.slowTimer > 0 ? 2.8 : 1.95;
              spawnEnemyVoidBolt(
                m.group.position.x,
                m.hoverHeight + 0.35,
                m.group.position.z,
                0,
                m.attackDamage,
                0xa54dff,
                10.5
              );
            }
          } else if (m.kind === "boss") {
            if (!isInMeleeRange) {
              const inv = 1 / Math.max(0.01, dist);
              m.group.position.x += dx * inv * effectiveSpeed * dt;
              m.group.position.z += dz * inv * effectiveSpeed * dt;

              m.attackCooldown -= dt;
              if (m.attackCooldown <= 0 && dist <= 16.0) {
                m.attackCooldown = m.slowTimer > 0 ? 3.2 : 2.35;
                [-0.24, 0, 0.24].forEach((offset) => {
                  spawnEnemyVoidBolt(
                    m.group.position.x,
                    1.85,
                    m.group.position.z,
                    offset,
                    9,
                    0xff2e63,
                    12.0
                  );
                });
              }
            } else {
              const tx = -dz / Math.max(0.01, dist);
              const tz = dx / Math.max(0.01, dist);
              m.group.position.x += tx * effectiveSpeed * 0.3 * dt;
              m.group.position.z += tz * effectiveSpeed * 0.3 * dt;
              m.attackCooldown -= dt;
              if (m.attackCooldown <= 0) {
                m.attackCooldown = 1.25;
                const hitX =
                  m.group.position.x + (dx / Math.max(0.1, dist)) * 1.1;
                const hitZ =
                  m.group.position.z + (dz / Math.max(0.1, dist)) * 1.1;
                damageWizard(
                  m.attackDamage,
                  new THREE.Vector3(hitX, 1.1, hitZ)
                );
              }
            }
          } else {
            // Melee monsters: golem, hound, charger
            if (!isInMeleeRange) {
              const inv = 1 / Math.max(0.01, dist);
              m.group.position.x += dx * inv * effectiveSpeed * dt;
              m.group.position.z += dz * inv * effectiveSpeed * dt;
            } else {
              const tx = -dz / Math.max(0.01, dist);
              const tz = dx / Math.max(0.01, dist);
              m.group.position.x += tx * effectiveSpeed * 0.35 * dt;
              m.group.position.z += tz * effectiveSpeed * 0.35 * dt;
              m.attackCooldown -= dt;
              if (m.attackCooldown <= 0) {
                m.attackCooldown =
                  m.kind === "hound" ? 0.85 : m.kind === "charger" ? 1.1 : 1.05;
                const hitX =
                  m.group.position.x + (dx / Math.max(0.1, dist)) * 0.9;
                const hitZ =
                  m.group.position.z + (dz / Math.max(0.1, dist)) * 0.9;
                damageWizard(
                  m.attackDamage,
                  new THREE.Vector3(hitX, 1.05, hitZ)
                );
              }
            }
          }
        }

        m.group.position.x = THREE.MathUtils.clamp(
          m.group.position.x + m.vx * dt,
          -20,
          20
        );
        m.group.position.z = THREE.MathUtils.clamp(
          m.group.position.z + m.vz * dt,
          -20,
          17
        );
        const damp = Math.pow(0.86, dt * 60);
        m.vx *= damp;
        m.vz *= damp;

        // Apply decaying hit-shake jitter on group.position x and z
        if (m.shake > 0) {
          m.shake = Math.max(0, m.shake - dt * 6.5);
          m.shakeOffsetX = (Math.random() - 0.5) * 0.34 * m.shake;
          m.shakeOffsetZ = (Math.random() - 0.5) * 0.34 * m.shake;
          m.group.position.x += m.shakeOffsetX;
          m.group.position.z += m.shakeOffsetZ;
        } else {
          m.shakeOffsetX = 0;
          m.shakeOffsetZ = 0;
        }

        m.bodyPivot.rotation.y = Math.atan2(dx, dz);
        updateMonsterAnimation(
          m,
          dt,
          isInMeleeRange || isRangedOrbit,
          elapsedSec,
          speedScale
        );

        if (m.hitFlash > 0) {
          m.hitFlash = Math.max(0, m.hitFlash - dt * 8.5);
          const isSlowed = m.slowTimer > 0;
          for (const rec of m.materials) {
            if (isSlowed) {
              rec.mat.transparent = true;
              rec.mat.opacity = 0.62;
              rec.mat.color.lerpColors(_slowBlueColor, _whiteColor, m.hitFlash);
              rec.mat.emissive.lerpColors(_slowBlueColor, _whiteColor, m.hitFlash);
              rec.mat.emissiveIntensity = 0.72 + m.hitFlash * 3.4;
            } else {
              rec.mat.transparent = rec.origTransparent;
              rec.mat.opacity = rec.origOpacity;
              rec.mat.color.lerpColors(rec.origColor, _whiteColor, m.hitFlash);
              rec.mat.emissive.copy(_whiteColor);
              rec.mat.emissiveIntensity = m.hitFlash * 4.2;
            }
          }
          if (m.hitFlash === 0) {
            for (const rec of m.materials) {
              if (isSlowed) {
                rec.mat.transparent = true;
                rec.mat.opacity = 0.62;
                rec.mat.color.copy(_slowBlueColor);
                rec.mat.emissive.copy(_slowBlueColor);
                rec.mat.emissiveIntensity = 0.72;
              } else {
                rec.mat.emissive.copy(rec.origEmissive);
                rec.mat.emissiveIntensity = rec.origEmissiveIntensity;
                rec.mat.color.copy(rec.origColor);
                rec.mat.transparent = rec.origTransparent;
                rec.mat.opacity = rec.origOpacity;
              }
            }
          }
        } else if (m.slowTimer > 0) {
          const slowRatio = Math.min(1, m.slowTimer / 0.5);
          for (const rec of m.materials) {
            rec.mat.transparent = true;
            rec.mat.opacity = 0.62 + (rec.origOpacity - 0.62) * (1 - slowRatio) * 0.25;
            rec.mat.color.copy(_slowBlueColor);
            rec.mat.emissive.copy(_slowBlueColor);
            rec.mat.emissiveIntensity = 0.72 * slowRatio;
          }
        }

        m.hpFillMat.uniforms.uTime.value = elapsedSec;
        m.hpFillMat.uniforms.uHitFlash.value = m.hitFlash;
        m.hpBarGroup.quaternion.copy(camera.quaternion);
      }

      // Update enemy ranged void bolts
      for (let i = activeEnemyBolts.length - 1; i >= 0; i--) {
        const eb = activeEnemyBolts[i];
        eb.life -= dt;
        eb.pos.addScaledVector(eb.vel, dt);
        eb.mesh.position.copy(eb.pos);

        eb.trailAcc += dt * 45;
        while (eb.trailAcc >= 1) {
          eb.trailAcc -= 1;
          const isCrimson = eb.colorHex === 0xff2e63;
          glowParticles.emit({
            x: eb.pos.x + (Math.random() - 0.5) * 0.16,
            y: eb.pos.y + (Math.random() - 0.5) * 0.16,
            z: eb.pos.z + (Math.random() - 0.5) * 0.16,
            vx: 0,
            vy: 0.4,
            vz: 0,
            life: 0.24,
            startSize: 0.72,
            endSize: 0.04,
            c1: isCrimson ? [1.0, 0.22, 0.42] : [0.75, 0.35, 1.0],
            c2: [0.3, 0.05, 0.55],
            shape: 0
          });
        }

        const dx = eb.pos.x - wizardRig.group.position.x;
        const dz = eb.pos.z - wizardRig.group.position.z;
        const hitWizard = dx * dx + dz * dz <= 1.25 * 1.25;
        if (hitWizard) {
          damageWizard(eb.damage, eb.pos);
        }

        if (hitWizard || eb.life <= 0) {
          scene.remove(eb.mesh);
          eb.mat.dispose();
          activeEnemyBolts.splice(i, 1);
        }
      }

      // Update glowing 3D pixel weapon drops
      for (const drop of lootDrops) {
        drop.age += dt;
        if (!drop.landed) {
          drop.vy -= 22.0 * dt;
          drop.root.position.x += drop.vx * dt;
          drop.root.position.y += drop.vy * dt;
          drop.root.position.z += drop.vz * dt;
          if (drop.root.position.y <= 0.65) {
            drop.root.position.y = 0.65;
            if (Math.abs(drop.vy) > 1.8) {
              drop.vy = Math.abs(drop.vy) * 0.42;
              drop.vx *= 0.6;
              drop.vz *= 0.6;
            } else {
              drop.landed = true;
            }
          }
        } else {
          drop.weaponMesh.position.y = Math.sin(drop.age * 3.2) * 0.14;
          drop.weaponMesh.rotation.y += dt * 1.9;
          drop.ring.scale.setScalar(1 + Math.sin(drop.age * 4) * 0.08);
          if (Math.random() < 0.12) {
            glowParticles.emit({
              x: drop.root.position.x + (Math.random() - 0.5) * 0.5,
              y: 0.3,
              z: drop.root.position.z + (Math.random() - 0.5) * 0.5,
              vx: 0,
              vy: 1.4 + Math.random() * 1.2,
              vz: 0,
              life: 0.55,
              startSize: 0.45,
              endSize: 0.02,
              c1: [1.0, 0.9, 0.5],
              c2: [0.5, 0.8, 1.0],
              shape: 1
            });
          }
        }
      }

      // Update fireballs
      for (let i = activeFireballs.length - 1; i >= 0; i--) {
        const fb = activeFireballs[i];
        fb.elapsed += dt;
        const t = Math.min(1, fb.elapsed / fb.travelTime);

        fb.group.position.lerpVectors(fb.startPos, fb.targetPos, t);
        fb.shell.rotation.x += dt * 12;
        fb.shell.rotation.y += dt * 15;
        fb.lightSlot.light.position.copy(fb.group.position);

        fb.trailAccumulator += dt * 220;
        while (fb.trailAccumulator >= 1) {
          fb.trailAccumulator -= 1;
          const jitterR = 0.26;
          glowParticles.emit({
            x: fb.group.position.x + (Math.random() - 0.5) * jitterR,
            y: fb.group.position.y + (Math.random() - 0.5) * jitterR,
            z: fb.group.position.z + (Math.random() - 0.5) * jitterR,
            vx: (Math.random() - 0.5) * 1.4,
            vy: 0.6 + Math.random() * 1.6,
            vz: (Math.random() - 0.5) * 1.4,
            drag: 0.92,
            life: 0.28 + Math.random() * 0.16,
            startSize: 1.45 + Math.random() * 0.6,
            endSize: 0.02,
            c1: [1.0, 0.72, 0.18],
            c2: [0.85, 0.08, 0.02],
            shape: 0
          });
        }

        let hitMonsterMidFlight = false;
        for (let s = 0; s < monsters.length; s++) {
          const m = monsters[s];
          const dx = fb.group.position.x - m.group.position.x;
          const dz = fb.group.position.z - m.group.position.z;
          const hitRadius = m.kind === "boss" ? 1.85 : 1.3;
          if (dx * dx + dz * dz < hitRadius * hitRadius) {
            hitMonsterMidFlight = true;
            break;
          }
        }

        if (t >= 1 || hitMonsterMidFlight) {
          detonateFireball(fb.group.position);
          scene.remove(fb.group);
          lightPool.releasePersistent(fb.lightSlot);
          activeFireballs.splice(i, 1);
        }
      }

      // Update chain lightning bolts
      for (let i = activeBolts.length - 1; i >= 0; i--) {
        const b = activeBolts[i];
        b.life -= dt;
        if (b.life <= 0) {
          scene.remove(b.coreLine, b.outerLine);
          b.coreGeo.dispose();
          b.outerGeo.dispose();
          b.coreMat.dispose();
          b.outerMat.dispose();
          activeBolts.splice(i, 1);
          continue;
        }
        const ratio = b.life / b.maxLife;
        b.coreMat.opacity = ratio;
        b.outerMat.opacity = ratio * 0.85;
        updateJaggedBolt(b.coreGeo, b.start, b.end, b.segments, b.jitter * 0.65);
        updateJaggedBolt(
          b.outerGeo,
          b.start,
          b.end,
          b.segments,
          b.jitter * 1.25
        );
      }

      // Update meteors
      for (let i = activeMeteors.length - 1; i >= 0; i--) {
        const m = activeMeteors[i];
        m.elapsed += dt;
        const t = Math.min(1, m.elapsed / m.duration);
        const easeIn = t * t * 0.6 + t * 0.4;

        m.group.position.lerpVectors(m.startPos, m.targetPos, easeIn);
        m.group.rotation.x += dt * 7.5;
        m.group.rotation.y += dt * 6.0;
        m.lightSlot.light.position.copy(m.group.position);

        m.warnRing.scale.setScalar(1.15 - t * 0.35);
        m.warnMat.opacity = 0.35 + 0.5 * t;

        for (let k = 0; k < 3; k++) {
          glowParticles.emit({
            x: m.group.position.x + (Math.random() - 0.5) * 1.2,
            y: m.group.position.y + (Math.random() - 0.5) * 1.2,
            z: m.group.position.z + (Math.random() - 0.5) * 1.2,
            vx: (Math.random() - 0.5) * 2,
            vy: 2 + Math.random() * 3,
            vz: (Math.random() - 0.5) * 2,
            life: 0.36,
            startSize: 2.5,
            endSize: 0.2,
            c1: [1.0, 0.35, 0.1],
            c2: [0.55, 0.05, 0.02],
            shape: 0
          });
        }
        smokeParticles.emit({
          x: m.group.position.x + (Math.random() - 0.5) * 1.0,
          y: m.group.position.y + 0.5,
          z: m.group.position.z + (Math.random() - 0.5) * 1.0,
          vx: (Math.random() - 0.5) * 1.5,
          vy: 1.5 + Math.random() * 2,
          vz: (Math.random() - 0.5) * 1.5,
          life: 0.75,
          startSize: 2.2,
          endSize: 4.5,
          alpha: 0.55,
          c1: [0.12, 0.1, 0.1],
          c2: [0.04, 0.04, 0.05],
          shape: Math.random()
        });

        if (t >= 1) {
          detonateMeteor(m.targetPos);
          scene.remove(m.group, m.warnRing);
          m.warnMat.dispose();
          lightPool.releasePersistent(m.lightSlot);
          activeMeteors.splice(i, 1);
        }
      }

      // Update scorch zones
      for (let i = scorchZones.length - 1; i >= 0; i--) {
        const z = scorchZones[i];
        z.life -= dt;
        if (z.life <= 0) {
          scene.remove(z.mesh);
          z.mesh.geometry.dispose();
          z.mat.dispose();
          lightPool.releasePersistent(z.craterLight);
          scorchZones.splice(i, 1);
          continue;
        }

        const fade = Math.min(1, z.life / 1.8);
        z.mat.uniforms.uTime.value = elapsedSec;
        z.mat.uniforms.uFade.value = fade;
        z.craterLight.light.intensity =
          (2.6 + Math.sin(elapsedSec * 14 + i) * 0.8) * fade;

        z.smokeAcc += dt * 28 * fade;
        while (z.smokeAcc >= 1) {
          z.smokeAcc -= 1;
          const r = Math.random() * 2.1;
          const a = Math.random() * Math.PI * 2;
          const sx = z.pos.x + Math.cos(a) * r;
          const sz = z.pos.z + Math.sin(a) * r;

          smokeParticles.emit({
            x: sx,
            y: 0.25,
            z: sz,
            vx: (Math.random() - 0.5) * 0.9,
            vy: 2.0 + Math.random() * 2.2,
            vz: (Math.random() - 0.5) * 0.9,
            drag: 0.985,
            life: 1.4 + Math.random() * 0.9,
            startSize: 1.6 + Math.random() * 0.9,
            endSize: 4.8 + Math.random() * 1.5,
            alpha: 0.62 * fade,
            c1: [0.09, 0.08, 0.08],
            c2: [0.02, 0.02, 0.03],
            shape: Math.random()
          });

          if (Math.random() < 0.45) {
            glowParticles.emit({
              x: sx,
              y: 0.15,
              z: sz,
              vx: (Math.random() - 0.5) * 1.4,
              vy: 2.2 + Math.random() * 3.0,
              vz: (Math.random() - 0.5) * 1.4,
              life: 0.55 + Math.random() * 0.35,
              startSize: 0.85,
              endSize: 0.05,
              c1: [1.0, 0.45, 0.08],
              c2: [0.8, 0.08, 0.02],
              shape: 0
            });
          }
        }
      }

      // Update shockwaves
      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const sw = shockwaves[i];
        sw.life -= dt;
        if (sw.life <= 0) {
          scene.remove(sw.mesh);
          sw.mesh.geometry.dispose();
          sw.mat.dispose();
          shockwaves.splice(i, 1);
          continue;
        }
        const p = 1.0 - sw.life / sw.maxLife;
        sw.mesh.scale.setScalar(0.4 + p * sw.maxRadius);
        sw.mat.opacity = (1.0 - p) * 0.85;
      }

      lightPool.update(dt);
      glowParticles.update(dt);
      smokeParticles.update(dt);
      physicalSparks.update(dt);

      if (cameraTrauma > 0) {
        cameraTrauma = Math.max(0, cameraTrauma - rawDt * 2.2);
        const shake = cameraTrauma * cameraTrauma * 0.72;
        updateCameraPosition(
          rawDt,
          (Math.random() * 2 - 1) * shake,
          (Math.random() * 2 - 1) * shake * 0.7,
          (Math.random() * 2 - 1) * shake
        );
      } else {
        updateCameraPosition(rawDt);
      }
      if (hasPointerMoved && !isOrbiting) {
        updateAimFromClientXY(lastClientX, lastClientY);
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);

      domEl.removeEventListener("pointermove", onPointerMove);
      domEl.removeEventListener("contextmenu", onContextMenu);
      domEl.removeEventListener("pointerdown", onPointerDown);
      domEl.removeEventListener("pointercancel", onPointerUp);
      domEl.removeEventListener("wheel", onWheel);
      domEl.removeEventListener("webglcontextlost", onContextLost);
      domEl.removeEventListener("webglcontextrestored", onContextRestored);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("blur", onWindowBlur);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onResize);

      for (const m of monsters) {
        disposeMonster(scene, m);
      }
      monsters.length = 0;

      for (const eb of activeEnemyBolts) {
        scene.remove(eb.mesh);
        eb.mat.dispose();
      }
      activeEnemyBolts.length = 0;

      clearAllLootDrops(false);
      clearScorchZones();

      glowParticles.dispose();
      smokeParticles.dispose();
      physicalSparks.dispose();
      fusionField.dispose();
      fireballCoreGeo.dispose();
      fireballShellGeo.dispose();
      meteorRockGeo.dispose();
      meteorGlowGeo.dispose();
      enemyBoltGeo.dispose();
      reticleMesh.geometry.dispose();
      reticleMat.dispose();
      magicCircleMesh.geometry.dispose();
      magicCircleMat.dispose();
      envTex.dispose();
      renderer.dispose();

      if (domEl.parentNode === container) {
        container.removeChild(domEl);
      }
    };
  }, []);

  return <div ref={mountRef} className="fixed inset-0 w-full h-full z-0" />;
}
