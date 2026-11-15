import * as THREE from "three";

export interface ParticleEmitOptions {
  x: number;
  y: number;
  z: number;
  vx?: number;
  vy?: number;
  vz?: number;
  gravity?: number;
  drag?: number;
  life: number;
  startSize: number;
  endSize?: number;
  alpha?: number;
  c1: [number, number, number];
  c2?: [number, number, number];
  shape?: number;
}

const PARTICLE_VERT = `
  attribute float aSize;
  attribute vec3 aColor;
  attribute float aAlpha;
  attribute float aShape;
  uniform float uPixelRatio;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vShape;

  void main() {
    vColor = aColor;
    vAlpha = aAlpha;
    vShape = aShape;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    float dist = max(1.0, -mvPosition.z);
    gl_PointSize = clamp(aSize * (340.0 / dist) * uPixelRatio, 1.0, 220.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const ADDITIVE_PARTICLE_FRAG = `
  varying vec3 vColor;
  varying float vAlpha;
  varying float vShape;

  void main() {
    if (vAlpha <= 0.004) discard;
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;

    float strength = 0.0;
    if (vShape < 0.5) {
      strength = smoothstep(0.5, 0.0, d);
      strength = pow(strength, 1.85);
    } else {
      float core = smoothstep(0.32, 0.0, d);
      float crossX = exp(-abs(uv.y) * 18.0) * smoothstep(0.5, 0.0, abs(uv.x));
      float crossY = exp(-abs(uv.x) * 18.0) * smoothstep(0.5, 0.0, abs(uv.y));
      strength = clamp(core + (crossX + crossY) * 0.75, 0.0, 1.0);
    }

    vec3 finalCol = mix(vColor, vec3(1.0, 0.96, 0.88), strength * 0.35);
    gl_FragColor = vec4(finalCol, vAlpha * strength);
  }
`;

const SMOKE_PARTICLE_FRAG = `
  varying vec3 vColor;
  varying float vAlpha;
  varying float vShape;

  void main() {
    if (vAlpha <= 0.004) discard;
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    float angle = atan(uv.y, uv.x);
    float wobble = 0.06 * sin(angle * 5.0 + vShape * 6.28) + 0.04 * cos(angle * 3.0 - vShape * 10.0);
    float alphaEdge = smoothstep(0.48 + wobble, 0.08, d);
    alphaEdge = pow(alphaEdge, 1.4);
    gl_FragColor = vec4(vColor, vAlpha * alphaEdge);
  }
`;

export class ShaderParticlePool {
  public readonly maxCount: number;
  public activeCount = 0;
  public readonly points: THREE.Points;
  public readonly material: THREE.ShaderMaterial;
  private readonly geometry: THREE.BufferGeometry;

  private readonly positions: Float32Array;
  private readonly colors: Float32Array;
  private readonly sizes: Float32Array;
  private readonly alphas: Float32Array;
  private readonly shapes: Float32Array;

  private readonly vx: Float32Array;
  private readonly vy: Float32Array;
  private readonly vz: Float32Array;
  private readonly gravity: Float32Array;
  private readonly drag: Float32Array;
  private readonly life: Float32Array;
  private readonly maxLife: Float32Array;
  private readonly startSize: Float32Array;
  private readonly endSize: Float32Array;
  private readonly startAlpha: Float32Array;
  private readonly r1: Float32Array;
  private readonly g1: Float32Array;
  private readonly b1: Float32Array;
  private readonly r2: Float32Array;
  private readonly g2: Float32Array;
  private readonly b2: Float32Array;
  private cursor = 0;

  constructor(
    scene: THREE.Scene,
    maxCount: number,
    pixelRatio: number,
    isSmoke = false
  ) {
    this.maxCount = maxCount;
    this.positions = new Float32Array(maxCount * 3);
    this.colors = new Float32Array(maxCount * 3);
    this.sizes = new Float32Array(maxCount);
    this.alphas = new Float32Array(maxCount);
    this.shapes = new Float32Array(maxCount);

    this.vx = new Float32Array(maxCount);
    this.vy = new Float32Array(maxCount);
    this.vz = new Float32Array(maxCount);
    this.gravity = new Float32Array(maxCount);
    this.drag = new Float32Array(maxCount);
    this.life = new Float32Array(maxCount);
    this.maxLife = new Float32Array(maxCount);
    this.startSize = new Float32Array(maxCount);
    this.endSize = new Float32Array(maxCount);
    this.startAlpha = new Float32Array(maxCount);
    this.r1 = new Float32Array(maxCount);
    this.g1 = new Float32Array(maxCount);
    this.b1 = new Float32Array(maxCount);
    this.r2 = new Float32Array(maxCount);
    this.g2 = new Float32Array(maxCount);
    this.b2 = new Float32Array(maxCount);

    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute(
      "position",
      new THREE.BufferAttribute(this.positions, 3)
    );
    this.geometry.setAttribute(
      "aColor",
      new THREE.BufferAttribute(this.colors, 3)
    );
    this.geometry.setAttribute(
      "aSize",
      new THREE.BufferAttribute(this.sizes, 1)
    );
    this.geometry.setAttribute(
      "aAlpha",
      new THREE.BufferAttribute(this.alphas, 1)
    );
    this.geometry.setAttribute(
      "aShape",
      new THREE.BufferAttribute(this.shapes, 1)
    );

    this.material = new THREE.ShaderMaterial({
      uniforms: { uPixelRatio: { value: pixelRatio } },
      vertexShader: PARTICLE_VERT,
      fragmentShader: isSmoke ? SMOKE_PARTICLE_FRAG : ADDITIVE_PARTICLE_FRAG,
      transparent: true,
      depthWrite: false,
      blending: isSmoke ? THREE.NormalBlending : THREE.AdditiveBlending
    });

    this.points = new THREE.Points(this.geometry, this.material);
    this.points.frustumCulled = false;
    this.points.renderOrder = isSmoke ? 4 : 5;
    scene.add(this.points);
  }

  public emit(opts: ParticleEmitOptions): void {
    const i = this.cursor;
    this.cursor = (this.cursor + 1) % this.maxCount;
    const i3 = i * 3;
    this.positions[i3] = opts.x;
    this.positions[i3 + 1] = opts.y;
    this.positions[i3 + 2] = opts.z;

    this.vx[i] = opts.vx ?? 0;
    this.vy[i] = opts.vy ?? 0;
    this.vz[i] = opts.vz ?? 0;
    this.gravity[i] = opts.gravity ?? 0;
    this.drag[i] = opts.drag ?? 0.98;

    this.life[i] = opts.life;
    this.maxLife[i] = opts.life;
    this.startSize[i] = opts.startSize;
    this.endSize[i] = opts.endSize ?? 0.05;
    this.startAlpha[i] = opts.alpha ?? 1.0;

    this.r1[i] = opts.c1[0];
    this.g1[i] = opts.c1[1];
    this.b1[i] = opts.c1[2];
    const c2 = opts.c2 ?? opts.c1;
    this.r2[i] = c2[0];
    this.g2[i] = c2[1];
    this.b2[i] = c2[2];

    this.sizes[i] = opts.startSize;
    this.alphas[i] = this.startAlpha[i];
    this.shapes[i] = opts.shape ?? 0;
    this.colors[i3] = this.r1[i];
    this.colors[i3 + 1] = this.g1[i];
    this.colors[i3 + 2] = this.b1[i];
  }

  public update(dt: number): void {
    let alive = 0;
    const pos = this.positions;
    const col = this.colors;

    for (let i = 0; i < this.maxCount; i++) {
      if (this.life[i] <= 0) {
        this.alphas[i] = 0;
        continue;
      }
      this.life[i] -= dt;
      if (this.life[i] <= 0) {
        this.life[i] = 0;
        this.alphas[i] = 0;
        continue;
      }

      alive++;
      const t = 1.0 - this.life[i] / this.maxLife[i];
      this.vy[i] += this.gravity[i] * dt;
      const damp = Math.pow(this.drag[i], dt * 60);
      this.vx[i] *= damp;
      this.vy[i] *= damp;
      this.vz[i] *= damp;

      const i3 = i * 3;
      pos[i3] += this.vx[i] * dt;
      pos[i3 + 1] += this.vy[i] * dt;
      pos[i3 + 2] += this.vz[i] * dt;

      if (pos[i3 + 1] < 0.04) {
        pos[i3 + 1] = 0.04;
        this.vy[i] = Math.abs(this.vy[i]) * 0.35;
      }

      this.sizes[i] =
        this.startSize[i] + (this.endSize[i] - this.startSize[i]) * t;
      this.alphas[i] = this.startAlpha[i] * (1.0 - t * t);
      col[i3] = this.r1[i] + (this.r2[i] - this.r1[i]) * t;
      col[i3 + 1] = this.g1[i] + (this.g2[i] - this.g1[i]) * t;
      col[i3 + 2] = this.b1[i] + (this.b2[i] - this.b1[i]) * t;
    }

    this.activeCount = alive;
    (this.geometry.attributes.position as THREE.BufferAttribute).needsUpdate =
      true;
    (this.geometry.attributes.aColor as THREE.BufferAttribute).needsUpdate =
      true;
    (this.geometry.attributes.aSize as THREE.BufferAttribute).needsUpdate =
      true;
    (this.geometry.attributes.aAlpha as THREE.BufferAttribute).needsUpdate =
      true;
    (this.geometry.attributes.aShape as THREE.BufferAttribute).needsUpdate =
      true;
  }

  public dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
  }
}

const _sparkColor = new THREE.Color();

export class Physical3DSparkPool {
  public readonly maxCount: number;
  public activeCount = 0;
  public readonly mesh: THREE.InstancedMesh;
  private readonly geometry: THREE.BoxGeometry;
  private readonly material: THREE.MeshBasicMaterial;
  private readonly dummy = new THREE.Object3D();

  private readonly px: Float32Array;
  private readonly py: Float32Array;
  private readonly pz: Float32Array;
  private readonly vx: Float32Array;
  private readonly vy: Float32Array;
  private readonly vz: Float32Array;
  private readonly rx: Float32Array;
  private readonly ry: Float32Array;
  private readonly life: Float32Array;
  private readonly maxLife: Float32Array;
  private readonly baseScale: Float32Array;
  private cursor = 0;

  constructor(scene: THREE.Scene, maxCount: number) {
    this.maxCount = maxCount;
    this.geometry = new THREE.BoxGeometry(0.15, 0.15, 0.15);
    this.material = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.mesh = new THREE.InstancedMesh(
      this.geometry,
      this.material,
      maxCount
    );
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;

    this.px = new Float32Array(maxCount);
    this.py = new Float32Array(maxCount);
    this.pz = new Float32Array(maxCount);
    this.vx = new Float32Array(maxCount);
    this.vy = new Float32Array(maxCount);
    this.vz = new Float32Array(maxCount);
    this.rx = new Float32Array(maxCount);
    this.ry = new Float32Array(maxCount);
    this.life = new Float32Array(maxCount);
    this.maxLife = new Float32Array(maxCount);
    this.baseScale = new Float32Array(maxCount);

    _sparkColor.setHex(0xff8822);
    this.dummy.scale.set(0, 0, 0);
    this.dummy.updateMatrix();
    for (let i = 0; i < maxCount; i++) {
      this.mesh.setMatrixAt(i, this.dummy.matrix);
      this.mesh.setColorAt(i, _sparkColor);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    scene.add(this.mesh);
  }

  public spawn(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    life: number,
    scale: number,
    colorHex: number
  ): void {
    const i = this.cursor;
    this.cursor = (this.cursor + 1) % this.maxCount;
    this.px[i] = x;
    this.py[i] = y;
    this.pz[i] = z;
    this.vx[i] = vx;
    this.vy[i] = vy;
    this.vz[i] = vz;
    this.rx[i] = Math.random() * Math.PI;
    this.ry[i] = Math.random() * Math.PI;
    this.life[i] = life;
    this.maxLife[i] = life;
    this.baseScale[i] = scale;
    _sparkColor.setHex(colorHex);
    this.mesh.setColorAt(i, _sparkColor);
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  public update(dt: number): void {
    let alive = 0;
    const g = -26.0;
    for (let i = 0; i < this.maxCount; i++) {
      if (this.life[i] <= 0) {
        this.dummy.scale.set(0, 0, 0);
        this.dummy.position.set(0, -20, 0);
        this.dummy.updateMatrix();
        this.mesh.setMatrixAt(i, this.dummy.matrix);
        continue;
      }
      this.life[i] -= dt;
      if (this.life[i] <= 0) {
        this.life[i] = 0;
        this.dummy.scale.set(0, 0, 0);
        this.dummy.updateMatrix();
        this.mesh.setMatrixAt(i, this.dummy.matrix);
        continue;
      }

      alive++;
      this.vy[i] += g * dt;
      this.px[i] += this.vx[i] * dt;
      this.py[i] += this.vy[i] * dt;
      this.pz[i] += this.vz[i] * dt;

      if (this.py[i] < 0.08) {
        this.py[i] = 0.08;
        this.vy[i] = Math.abs(this.vy[i]) * 0.48;
        this.vx[i] *= 0.78;
        this.vz[i] *= 0.78;
      }

      this.rx[i] += dt * 11.0;
      this.ry[i] += dt * 8.5;

      const t = this.life[i] / this.maxLife[i];
      const s = this.baseScale[i] * (0.2 + 0.8 * t);
      this.dummy.position.set(this.px[i], this.py[i], this.pz[i]);
      this.dummy.rotation.set(this.rx[i], this.ry[i], 0);
      this.dummy.scale.set(s * 1.4, s * 0.8, s * 0.8);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.activeCount = alive;
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  public dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
  }
}

export interface LightSlot {
  light: THREE.PointLight;
  active: boolean;
  life: number;
  maxLife: number;
  baseIntensity: number;
}

export class DynamicLightPool {
  private readonly lights: LightSlot[] = [];

  constructor(scene: THREE.Scene, count: number) {
    for (let i = 0; i < count; i++) {
      const light = new THREE.PointLight(0xffffff, 0, 15, 1.5);
      light.position.set(0, -50, 0);
      scene.add(light);
      this.lights.push({
        light,
        active: false,
        life: 0,
        maxLife: 0,
        baseIntensity: 0
      });
    }
  }

  public resetFrame(): void {
    for (const item of this.lights) {
      if (!item.active && item.life <= 0) {
        item.light.intensity = 0;
      }
    }
  }

  public acquirePersistent(): LightSlot {
    for (const item of this.lights) {
      if (!item.active && item.life <= 0) {
        item.active = true;
        return item;
      }
    }
    const fallback = this.lights[0];
    fallback.active = true;
    fallback.life = 0;
    return fallback;
  }

  public releasePersistent(item: LightSlot | null): void {
    if (!item) return;
    item.active = false;
    item.light.intensity = 0;
  }

  public spawnFlash(
    pos: THREE.Vector3,
    colorHex: number,
    intensity: number,
    distance: number,
    duration: number
  ): void {
    let slot = this.lights.find((l) => !l.active && l.life <= 0);
    if (!slot) {
      slot =
        this.lights.find((l) => !l.active) ||
        this.lights[this.lights.length - 1];
    }
    slot.light.color.setHex(colorHex);
    slot.light.position.copy(pos);
    slot.light.distance = distance;
    slot.light.intensity = intensity;
    slot.baseIntensity = intensity;
    slot.life = duration;
    slot.maxLife = duration;
  }

  public update(dt: number): void {
    for (const item of this.lights) {
      if (!item.active && item.life > 0) {
        item.life -= dt;
        if (item.life <= 0) {
          item.life = 0;
          item.light.intensity = 0;
        } else {
          const t = item.life / item.maxLife;
          item.light.intensity = item.baseIntensity * t * t;
        }
      }
    }
  }
}

const FUSION_QUAD_VERT = `
  varying vec2 vNdc;
  void main() {
    vNdc = position.xy;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const FUSION_QUAD_FRAG = `
  uniform float uProgress;
  uniform float uTime;
  uniform float uAspect;
  uniform float uActive;
  uniform vec2 uEpicenter;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  varying vec2 vNdc;

  void main() {
    if (uActive < 0.5 || uProgress >= 1.0) discard;

    vec2 delta = (vNdc - uEpicenter) * vec2(uAspect, 1.0);
    float dist = length(delta);
    float angle = atan(delta.y, delta.x);

    float env = sin(clamp(uProgress, 0.0, 1.0) * 3.14159265) * (1.0 - uProgress * 0.72);
    float earlyFlash = exp(-uProgress * 7.5);

    // Dual expanding chromatic shockwave rings across full screen
    float ringRadiusA = 0.04 + uProgress * 2.35;
    float ringRadiusB = 0.02 + max(0.0, uProgress - 0.04) * 2.05;
    float ringA = exp(-abs(dist - ringRadiusA) * 14.0) * (1.0 - uProgress);
    float ringB = exp(-abs(dist - ringRadiusB) * 11.0) * (1.0 - uProgress * 0.85);

    // High-impact radial energy rays radiating from epicenter to screen corners
    float rays1 = pow(max(0.0, sin(angle * 26.0 + uTime * 7.0)), 6.0);
    float rays2 = pow(max(0.0, cos(angle * 15.0 - uTime * 5.0)), 5.0);
    float rayMask = smoothstep(0.04, 0.42, dist) * (rays1 * 0.7 + rays2 * 0.5) * (1.0 - uProgress);

    // Viewport-edge chromatic energy surge during hitstop
    float edgeMask = smoothstep(0.42, 1.38, length(vNdc));
    float swirlNoise = 0.5 + 0.5 * sin(angle * 9.0 + dist * 6.0 - uTime * 11.0);
    float edgeSurge = edgeMask * (0.35 + 0.65 * swirlNoise) * env;

    // Epicenter core flash
    float core = exp(-dist * 4.5) * earlyFlash;

    vec3 col = vec3(0.0);
    col += mix(uColorA, vec3(1.0), 0.55) * core * 0.85;
    col += uColorA * ringA * 0.78;
    col += uColorB * ringB * 0.72;
    col += mix(uColorA, uColorB, swirlNoise) * rayMask * 0.52;
    col += mix(uColorB, uColorA, swirlNoise) * edgeSurge * 0.42;

    float alpha = clamp(core * 0.65 + (ringA + ringB) * 0.62 + rayMask * 0.45 + edgeSurge * 0.45, 0.0, 0.88);
    if (alpha <= 0.004) discard;
    gl_FragColor = vec4(col, alpha);
  }
`;

const FUSION_FIELD_VERT = `
  attribute vec2 aStartNdc;
  attribute vec2 aVelNdc;
  attribute float aSwirl;
  attribute float aSize;
  attribute float aMix;
  attribute float aKind;
  attribute float aPhase;

  uniform float uProgress;
  uniform float uTime;
  uniform float uAspect;
  uniform float uPixelRatio;
  uniform float uActive;
  uniform vec2 uEpicenter;
  uniform vec3 uColorA;
  uniform vec3 uColorB;

  varying vec3 vColor;
  varying float vAlpha;
  varying float vKind;
  varying float vAngle;

  void main() {
    if (uActive < 0.5 || uProgress >= 1.0) {
      vAlpha = 0.0;
      gl_PointSize = 1.0;
      gl_Position = vec4(2.5, 2.5, 0.0, 1.0);
      return;
    }

    float localP = clamp((uProgress - aPhase * 0.14) / (1.0 - aPhase * 0.14), 0.0, 1.0);
    float burstEase = 1.0 - pow(1.0 - localP, 2.4);

    // Aspect-corrected radial + vortex displacement in NDC space
    vec2 rel = aStartNdc - uEpicenter;
    float ang = aSwirl * burstEase * 1.45;
    float c = cos(ang);
    float s = sin(ang);
    vec2 rotRel = vec2(rel.x * c - rel.y * s, rel.x * s + rel.y * c);
    vec2 pos = uEpicenter + rotRel + aVelNdc * burstEase;
    pos.x = pos.x / max(0.5, mix(1.0, uAspect, 0.25)) + uEpicenter.x * (1.0 - 1.0 / max(0.5, mix(1.0, uAspect, 0.25)));

    float fadeIn = smoothstep(0.0, 0.08, localP);
    float fadeOut = 1.0 - pow(localP, 1.65);
    float twinkle = 0.78 + 0.22 * sin(uTime * 22.0 + aPhase * 31.4);

    vColor = mix(uColorA, uColorB, aMix);
    vAlpha = fadeIn * fadeOut * twinkle;
    vKind = aKind;
    vAngle = atan(aVelNdc.y, aVelNdc.x);

    float sizeScale = 0.65 + 0.75 * sin(localP * 3.14159265);
    gl_PointSize = clamp(aSize * sizeScale * uPixelRatio, 2.0, 140.0);
    gl_Position = vec4(pos, 0.0, 1.0);
  }
`;

const FUSION_FIELD_FRAG = `
  varying vec3 vColor;
  varying float vAlpha;
  varying float vKind;
  varying float vAngle;

  void main() {
    if (vAlpha <= 0.005) discard;
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;

    float strength = 0.0;
    if (vKind < 0.5) {
      // Soft plasma orb
      strength = pow(smoothstep(0.5, 0.0, d), 1.9);
    } else if (vKind < 1.5) {
      // 4-point star flare
      float core = smoothstep(0.28, 0.0, d);
      float cx = exp(-abs(uv.y) * 20.0) * smoothstep(0.5, 0.0, abs(uv.x));
      float cy = exp(-abs(uv.x) * 20.0) * smoothstep(0.5, 0.0, abs(uv.y));
      strength = clamp(core + (cx + cy) * 0.85, 0.0, 1.0);
    } else {
      // Directional high-speed energy streak aligned with velocity
      float cs = cos(vAngle);
      float sn = sin(vAngle);
      vec2 ruv = vec2(uv.x * cs + uv.y * sn, -uv.x * sn + uv.y * cs);
      float streak = exp(-abs(ruv.y) * 22.0) * smoothstep(0.5, 0.0, abs(ruv.x));
      float tip = smoothstep(0.22, 0.0, d);
      strength = clamp(streak * 0.95 + tip * 0.65, 0.0, 1.0);
    }

    vec3 col = mix(vColor, vec3(1.0, 0.98, 0.92), strength * 0.45);
    gl_FragColor = vec4(col, vAlpha * strength);
  }
`;

export class FusionScreenParticleField {
  public readonly quadMesh: THREE.Mesh;
  public readonly pointsMesh: THREE.Points;
  public readonly quadMat: THREE.ShaderMaterial;
  public readonly pointsMat: THREE.ShaderMaterial;
  private readonly quadGeo: THREE.PlaneGeometry;
  private readonly pointsGeo: THREE.BufferGeometry;

  private readonly startNdc: Float32Array;
  private readonly velNdc: Float32Array;
  private readonly count: number;
  private elapsed = 0;
  private duration = 0.92;
  private active = false;

  constructor(
    scene: THREE.Scene,
    count: number,
    aspect: number,
    pixelRatio: number
  ) {
    this.count = count;
    this.quadGeo = new THREE.PlaneGeometry(2, 2);
    this.quadMat = new THREE.ShaderMaterial({
      uniforms: {
        uProgress: { value: 0 },
        uTime: { value: 0 },
        uAspect: { value: aspect },
        uActive: { value: 0 },
        uEpicenter: { value: new THREE.Vector2(0, 0) },
        uColorA: { value: new THREE.Color(0xff7722) },
        uColorB: { value: new THREE.Color(0x47e4ff) }
      },
      vertexShader: FUSION_QUAD_VERT,
      fragmentShader: FUSION_QUAD_FRAG,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    this.quadMesh = new THREE.Mesh(this.quadGeo, this.quadMat);
    this.quadMesh.frustumCulled = false;
    this.quadMesh.renderOrder = 998;
    scene.add(this.quadMesh);

    const dummyPos = new Float32Array(count * 3);
    this.startNdc = new Float32Array(count * 2);
    this.velNdc = new Float32Array(count * 2);
    const swirl = new Float32Array(count);
    const size = new Float32Array(count);
    const mixArr = new Float32Array(count);
    const kind = new Float32Array(count);
    const phase = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      swirl[i] = (Math.random() - 0.5) * 1.6;
      size[i] = 12 + Math.random() * 44;
      mixArr[i] = Math.random();
      kind[i] = i % 5 === 0 ? 1.0 : i % 3 === 0 ? 2.0 : 0.0;
      phase[i] = Math.random();
    }

    this.pointsGeo = new THREE.BufferGeometry();
    this.pointsGeo.setAttribute("position", new THREE.BufferAttribute(dummyPos, 3));
    this.pointsGeo.setAttribute("aStartNdc", new THREE.BufferAttribute(this.startNdc, 2));
    this.pointsGeo.setAttribute("aVelNdc", new THREE.BufferAttribute(this.velNdc, 2));
    this.pointsGeo.setAttribute("aSwirl", new THREE.BufferAttribute(swirl, 1));
    this.pointsGeo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
    this.pointsGeo.setAttribute("aMix", new THREE.BufferAttribute(mixArr, 1));
    this.pointsGeo.setAttribute("aKind", new THREE.BufferAttribute(kind, 1));
    this.pointsGeo.setAttribute("aPhase", new THREE.BufferAttribute(phase, 1));

    this.pointsMat = new THREE.ShaderMaterial({
      uniforms: {
        uProgress: { value: 0 },
        uTime: { value: 0 },
        uAspect: { value: aspect },
        uPixelRatio: { value: pixelRatio },
        uActive: { value: 0 },
        uEpicenter: { value: new THREE.Vector2(0, 0) },
        uColorA: { value: new THREE.Color(0xff7722) },
        uColorB: { value: new THREE.Color(0x47e4ff) }
      },
      vertexShader: FUSION_FIELD_VERT,
      fragmentShader: FUSION_FIELD_FRAG,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    this.pointsMesh = new THREE.Points(this.pointsGeo, this.pointsMat);
    this.pointsMesh.frustumCulled = false;
    this.pointsMesh.renderOrder = 999;
    scene.add(this.pointsMesh);
  }

  public trigger(
    epicX: number,
    epicY: number,
    colorAHex: number,
    colorBHex: number,
    duration = 0.92
  ): void {
    this.active = true;
    this.elapsed = 0;
    this.duration = duration;

    for (let i = 0; i < this.count; i++) {
      const i2 = i * 2;
      const angle = Math.random() * Math.PI * 2;
      const isEdgeMote = i % 4 === 0;
      const initR = isEdgeMote
        ? 0.25 + Math.random() * 0.95
        : Math.random() * 0.18;
      this.startNdc[i2] = epicX + Math.cos(angle) * initR;
      this.startNdc[i2 + 1] = epicY + Math.sin(angle) * initR;

      const speed = isEdgeMote
        ? 0.45 + Math.random() * 0.95
        : 0.75 + Math.random() * 1.45;
      this.velNdc[i2] = Math.cos(angle) * speed;
      this.velNdc[i2 + 1] = Math.sin(angle) * speed;
    }

    (this.pointsGeo.attributes.aStartNdc as THREE.BufferAttribute).needsUpdate = true;
    (this.pointsGeo.attributes.aVelNdc as THREE.BufferAttribute).needsUpdate = true;

    this.quadMat.uniforms.uEpicenter.value.set(epicX, epicY);
    this.pointsMat.uniforms.uEpicenter.value.set(epicX, epicY);
    this.quadMat.uniforms.uColorA.value.setHex(colorAHex);
    this.quadMat.uniforms.uColorB.value.setHex(colorBHex);
    this.pointsMat.uniforms.uColorA.value.setHex(colorAHex);
    this.pointsMat.uniforms.uColorB.value.setHex(colorBHex);
    this.quadMat.uniforms.uActive.value = 1;
    this.pointsMat.uniforms.uActive.value = 1;
    this.quadMat.uniforms.uProgress.value = 0;
    this.pointsMat.uniforms.uProgress.value = 0;
  }

  public setViewport(aspect: number, pixelRatio: number): void {
    this.quadMat.uniforms.uAspect.value = aspect;
    this.pointsMat.uniforms.uAspect.value = aspect;
    this.pointsMat.uniforms.uPixelRatio.value = pixelRatio;
  }

  public update(rawDt: number): void {
    if (!this.active) return;
    this.elapsed += rawDt;
    const progress = Math.min(1, this.elapsed / this.duration);
    this.quadMat.uniforms.uProgress.value = progress;
    this.pointsMat.uniforms.uProgress.value = progress;
    this.quadMat.uniforms.uTime.value += rawDt;
    this.pointsMat.uniforms.uTime.value += rawDt;

    if (progress >= 1) {
      this.active = false;
      this.quadMat.uniforms.uActive.value = 0;
      this.pointsMat.uniforms.uActive.value = 0;
    }
  }

  public dispose(): void {
    this.quadGeo.dispose();
    this.quadMat.dispose();
    this.pointsGeo.dispose();
    this.pointsMat.dispose();
  }
}
