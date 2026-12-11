import { LayerConfig, StillProject } from '../types';

const LAYER_VS = `#version 300 es
precision highp float;

layout(location = 0) in vec2 aPos;
layout(location = 1) in vec2 aUv;
layout(location = 2) in float aWeight;

uniform vec2 uCamOffset;
uniform float uCamZoom;

out vec2 vUv;
out float vWeight;

void main() {
  // Convert normalized [0..1] top-left canvas coords to clip space [-1..1]
  vec2 centered = (aPos - 0.5) * uCamZoom + uCamOffset;
  vec2 clip = vec2(centered.x * 2.0, -centered.y * 2.0);
  gl_Position = vec4(clip, 0.0, 1.0);
  vUv = aUv;
  vWeight = aWeight;
}
`;

const LAYER_FS = `#version 300 es
precision highp float;

in vec2 vUv;
in float vWeight;

uniform sampler2D uTex;
uniform float uOpacity;
uniform float uShowWeightOverlay;
uniform float uGlintStrength;
uniform float uGlintPhase;
uniform float uGlintDark;
uniform vec2 uGlintDir;
uniform vec2 uGlintSweep;

out vec4 outColor;

void main() {
  vec4 tex = texture(uTex, vUv);
  float alpha = tex.a * uOpacity;
  if (alpha < 0.004) discard;

  vec3 col = tex.rgb;

  // Optional sweeping metallic/crystal specular glint on weapon/accessories
  if (uGlintStrength > 0.001) {
    float diag = dot(vUv, uGlintDir);
    float sweep = uGlintSweep.x + fract(uGlintPhase) * uGlintSweep.y;
    float band = exp(-pow((diag - sweep) * 14.0, 2.0));
    float luma = dot(col, vec3(0.299, 0.587, 0.114));
    float hi = max(smoothstep(0.45, 0.92, luma), uGlintDark * smoothstep(0.04, 0.30, luma));
    float coolRatio = smoothstep(-0.04, 0.14, col.b - col.r);
    vec3 glintTint = mix(vec3(1.0, 0.93, 0.72), vec3(0.76, 0.97, 1.0), coolRatio);
    col += glintTint * band * hi * uGlintStrength * 1.35;
  }

  // Optional Weight Painting green overlay (LuminaSpine style)
  if (uShowWeightOverlay > 0.5) {
    vec3 heat = mix(vec3(0.10, 0.25, 0.45), vec3(0.18, 0.96, 0.48), clamp(vWeight, 0.0, 1.0));
    col = mix(col, heat, 0.35 + 0.45 * vWeight);
  }

  outColor = vec4(col, alpha);
}
`;

const WIRE_FS = `#version 300 es
precision highp float;

in vec2 vUv;
in float vWeight;

uniform vec4 uWireColor;
out vec4 outColor;

void main() {
  vec3 col = mix(uWireColor.rgb, vec3(0.3, 1.0, 0.65), vWeight);
  outColor = vec4(col, uWireColor.a);
}
`;

const FX_VS = `#version 300 es
precision highp float;

const vec2 POS[3] = vec2[3](
  vec2(-1.0, -1.0),
  vec2( 3.0, -1.0),
  vec2(-1.0,  3.0)
);

out vec2 vUv;

void main() {
  vec2 p = POS[gl_VertexID];
  gl_Position = vec4(p, 0.0, 1.0);
  vUv = vec2(p.x * 0.5 + 0.5, 0.5 - p.y * 0.5);
}
`;

const FX_FS = `#version 300 es
precision highp float;

in vec2 vUv;

uniform float uPhase;        // [0..1) periodic phase
uniform float uAspect;       // width / height
uniform int uMode;           // 0 = godrays, 1 = bokeh, 2 = particles, 3 = entrance_overlay
uniform float uOpacity;
uniform float uAngleDeg;
uniform float uSpeed;
uniform float uCount;
uniform vec3 uColor;
uniform vec3 uFadeColor;
uniform float uFadeAlpha;
uniform float uFlashAlpha;

out vec4 outColor;

const float TAU = 6.28318530718;

float hash11(float p) {
  p = fract(p * 0.1031);
  p *= p + 33.33;
  p *= p + p;
  return fract(p);
}

vec2 hash21(float p) {
  vec3 p3 = fract(vec3(p) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy);
}

void main() {
  vec2 uv = vUv;

  if (uMode == 0) {
    // Volumetric cathedral godrays (seamless periodic)
    float rad = radians(uAngleDeg);
    vec2 dir = vec2(cos(rad), sin(rad));
    vec2 perp = vec2(-dir.y, dir.x);
    vec2 p = (uv - vec2(0.72, 0.08));
    p.x *= uAspect;
    float across = dot(p, perp);
    float along = dot(p, dir);

    float t = uPhase * TAU * max(1.0, floor(uSpeed + 0.5));
    float ray1 = 0.5 + 0.5 * sin(across * 9.0 + 0.5 * sin(t) + 0.3);
    float ray2 = 0.5 + 0.5 * sin(across * 17.0 - 0.7 * cos(t) + 1.9);
    float ray3 = 0.5 + 0.5 * sin(across * 5.2 + 0.35 * sin(t + 1.1));
    float beam = pow(ray1 * 0.55 + ray2 * 0.25 + ray3 * 0.20, 2.2);

    float fadeAlong = smoothstep(-0.3, 0.15, along) * (1.0 - smoothstep(0.35, 1.45, along));
    float fadeTop = smoothstep(0.95, 0.05, uv.y);
    float pulse = 0.82 + 0.18 * sin(t + across * 2.0);
    float intensity = beam * fadeAlong * (0.45 + 0.55 * fadeTop) * pulse * uOpacity;

    vec3 col = mix(vec3(0.55, 0.76, 1.0), vec3(1.0, 0.92, 0.78), 0.32);
    outColor = vec4(col * intensity, intensity);
    return;
  }

  if (uMode == 1) {
    // Soft floating depth-of-field bokeh orbs (strictly seamless wrap on Y)
    vec3 acc = vec3(0.0);
    int n = int(clamp(uCount, 1.0, 40.0));
    for (int i = 0; i < 40; i++) {
      if (i >= n) break;
      float fi = float(i) + 1.0;
      vec2 rnd = hash21(fi * 17.13);
      float size = mix(0.018, 0.068, hash11(fi * 9.7));
      float speedMult = (hash11(fi * 3.1) > 0.55) ? 2.0 : 1.0;
      float y = fract(rnd.y - uPhase * speedMult * 0.35);
      float x = rnd.x + 0.025 * sin(uPhase * TAU + fi * 2.3);
      vec2 d = uv - vec2(x, y);
      d.x *= uAspect;
      float dist = length(d);
      float ring = smoothstep(size, size * 0.25, dist);
      float rim = smoothstep(size * 0.55, size * 0.88, dist) * smoothstep(size, size * 0.82, dist);
      float twinkle = 0.55 + 0.45 * sin(uPhase * TAU * speedMult + fi * 4.1);
      float edgeFade = smoothstep(0.0, 0.12, y) * smoothstep(1.0, 0.88, y);
      vec3 tint = mix(uColor, vec3(0.68, 0.86, 1.0), hash11(fi * 23.4) * 0.45);
      acc += tint * (ring * 0.38 + rim * 0.45) * twinkle * edgeFade;
    }
    acc *= uOpacity;
    outColor = vec4(acc, clamp(max(acc.r, max(acc.g, acc.b)), 0.0, 1.0));
    return;
  }

  if (uMode == 2) {
    // Twinkling golden/astral star motes & luminous dust (strictly seamless)
    vec3 acc = vec3(0.0);
    int n = int(clamp(uCount, 1.0, 80.0));
    for (int i = 0; i < 80; i++) {
      if (i >= n) break;
      float fi = float(i) + 1.0;
      vec2 rnd = hash21(fi * 31.7 + 5.2);
      float spd = (hash11(fi * 7.3) > 0.65) ? 2.0 : 1.0;
      float y = fract(rnd.y - uPhase * spd * 0.5);
      float x = fract(rnd.x + 0.04 * sin(uPhase * TAU * spd + fi * 1.9) + uPhase * 0.08);
      vec2 d = uv - vec2(x, y);
      d.x *= uAspect;
      float dist = length(d);
      float r = mix(0.0022, 0.0075, hash11(fi * 11.9));
      float core = exp(-pow(dist / r, 2.0));
      // 4-point star cross flare on brighter motes
      float crossFlare = exp(-abs(d.x) / (r * 0.55)) * exp(-abs(d.y) / (r * 3.8))
                       + exp(-abs(d.y) / (r * 0.55)) * exp(-abs(d.x) / (r * 3.8));
      float isStar = step(0.68, hash11(fi * 19.3));
      float twinkle = 0.3 + 0.7 * pow(0.5 + 0.5 * sin(uPhase * TAU * (spd + 1.0) + fi * 5.7), 2.0);
      float edgeFade = smoothstep(0.0, 0.1, y) * smoothstep(1.0, 0.9, y);
      vec3 c = mix(uColor, vec3(1.0, 0.90, 0.62), hash11(fi * 41.2));
      acc += c * (core + crossFlare * 0.45 * isStar) * twinkle * edgeFade;
    }
    acc *= uOpacity;
    outColor = vec4(acc, clamp(max(acc.r, max(acc.g, acc.b)), 0.0, 1.0));
    return;
  }

  // Mode 3: SSR Entrance Fade + Radial Luminous Burst
  vec2 c = uv - 0.5;
  c.x *= uAspect;
  float rad = length(c);
  float glow = exp(-rad * 2.2) * uFlashAlpha;
  vec3 flashCol = vec3(0.95, 0.97, 1.0) * glow;
  vec3 finalCol = mix(flashCol, uFadeColor, uFadeAlpha);
  float finalAlpha = clamp(uFadeAlpha + glow * 0.85, 0.0, 1.0);
  outColor = vec4(finalCol, finalAlpha);
}
`;

interface GpuLayer {
  id: string;
  texture: WebGLTexture;
  vao: WebGLVertexArrayObject;
  vbo: WebGLBuffer;
  ibo: WebGLBuffer;
  wireIbo: WebGLBuffer;
  indexCount: number;
  wireIndexCount: number;
  divX: number;
  divY: number;
  basePositions: Float32Array; // 2 floats per vertex (u, v)
  weights: Float32Array;       // 1 float per vertex [0..1]
  vertexData: Float32Array;    // interleaved: x, y, u, v, w (5 floats per vertex)
}

function compileShader(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    throw new Error(`Shader error: ${gl.getShaderInfoLog(s)}`);
  }
  return s;
}

function createProgram(gl: WebGL2RenderingContext, vsSrc: string, fsSrc: string): WebGLProgram {
  const p = gl.createProgram()!;
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
  gl.attachShader(p, vs);
  gl.attachShader(p, fs);
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    throw new Error(`Program link error: ${gl.getProgramInfoLog(p)}`);
  }
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  return p;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
  return [((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255];
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(1e-5, edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function closestPointOnSegmentAspect(
  px: number,
  py: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  aspect: number
): { cx: number; cy: number; rx: number; ry: number; dist: number } {
  const ax = x0 * aspect;
  const ay = y0;
  const bx = x1 * aspect;
  const by = y1;
  const qx = px * aspect;
  const qy = py;
  const vx = bx - ax;
  const vy = by - ay;
  const wx = qx - ax;
  const wy = qy - ay;
  const lenSq = vx * vx + vy * vy;
  const t = lenSq > 1e-6 ? Math.max(0, Math.min(1, (wx * vx + wy * vy) / lenSq)) : 0;
  const cx = ax + t * vx;
  const cy = ay + t * vy;
  const rx = qx - cx;
  const ry = qy - cy;
  return { cx, cy, rx, ry, dist: Math.hypot(rx, ry) };
}

function distToSegmentAspect(
  px: number,
  py: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  aspect: number
): number {
  return closestPointOnSegmentAspect(px, py, x0, y0, x1, y1, aspect).dist;
}

export class LuminaStillEngine {
  private gl: WebGL2RenderingContext;
  private layerProg: WebGLProgram;
  private wireProg: WebGLProgram;
  private fxProg: WebGLProgram;
  private fxVao: WebGLVertexArrayObject;

  private gpuLayers = new Map<string, GpuLayer>();
  private masterTexture: WebGLTexture | null = null;
  private masterQuadVao: WebGLVertexArrayObject;
  private masterQuadVbo: WebGLBuffer;

  public project: StillProject | null = null;
  public showMesh = false;
  public showWeightForLayerId: string | null = null;
  public compareStatic = false;
  public whiteBackground = false;
  public transparentCanvas = true;
  public mouseParallax = { x: 0, y: 0 };
  private smoothParallax = { x: 0, y: 0 };
  public parallaxInteractive = false;
  /** Global real-time wind sway multiplier (0.0 .. 2.0) */
  public windScale = 1.0;
  /** Global real-time chest breathing multiplier (0.0 .. 2.0) */
  public chestScale = 1.0;

  // Entrance playback state
  public entranceElapsed: number | null = null;

  constructor(private canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', {
      alpha: true,
      antialias: true,
      premultipliedAlpha: false,
      preserveDrawingBuffer: true,
    });
    if (!gl) {
      throw new Error('WebGL2 is required for LuminaStill Studio.');
    }
    this.gl = gl;
    this.layerProg = createProgram(gl, LAYER_VS, LAYER_FS);
    this.wireProg = createProgram(gl, LAYER_VS, WIRE_FS);
    this.fxProg = createProgram(gl, FX_VS, FX_FS);
    this.fxVao = gl.createVertexArray()!;

    // Fullscreen quad for master static hold-to-compare
    this.masterQuadVao = gl.createVertexArray()!;
    this.masterQuadVbo = gl.createBuffer()!;
    gl.bindVertexArray(this.masterQuadVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.masterQuadVbo);
    const quad = new Float32Array([
      0, 0, 0, 0, 0,
      1, 0, 1, 0, 0,
      0, 1, 0, 1, 0,
      1, 0, 1, 0, 0,
      1, 1, 1, 1, 0,
      0, 1, 0, 1, 0,
    ]);
    gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 20, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 8);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 20, 16);
    gl.bindVertexArray(null);
  }

  private async loadImageTexture(url: string): Promise<WebGLTexture> {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error(`Failed to load image: ${url}`));
      img.src = url;
    });
    const gl = this.gl;
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);
    return tex;
  }

  public async loadProject(project: StillProject, basePath: string): Promise<void> {
    this.disposeLayers();
    this.project = project;
    this.canvas.width = project.width;
    this.canvas.height = project.height;

    const resolveUrl = (rel: string) =>
      rel.startsWith('blob:') || rel.startsWith('data:') || rel.startsWith('http')
        ? rel
        : `${basePath.replace(/\/$/, '')}/${rel}`;

    if (project.masterImage) {
      try {
        this.masterTexture = await this.loadImageTexture(resolveUrl(project.masterImage));
      } catch {
        this.masterTexture = null;
      }
    }

    for (const layer of project.layers) {
      const tex = await this.loadImageTexture(resolveUrl(layer.image));
      const gpu = this.createGpuLayer(layer, tex);
      this.gpuLayers.set(layer.id, gpu);
    }
  }

  public async addCustomLayer(layer: LayerConfig, imageUrl: string): Promise<void> {
    if (!this.project) return;
    const tex = await this.loadImageTexture(imageUrl);
    this.project.layers.push(layer);
    const gpu = this.createGpuLayer(layer, tex);
    this.gpuLayers.set(layer.id, gpu);
  }

  public rebuildLayerMesh(layer: LayerConfig, preserveWeights = false): void {
    const existing = this.gpuLayers.get(layer.id);
    if (!existing) return;
    const tex = existing.texture;
    this.gl.deleteVertexArray(existing.vao);
    this.gl.deleteBuffer(existing.vbo);
    this.gl.deleteBuffer(existing.ibo);
    this.gl.deleteBuffer(existing.wireIbo);

    if (!preserveWeights) {
      layer.customWeights = null;
    }
    const gpu = this.createGpuLayer(layer, tex);
    this.gpuLayers.set(layer.id, gpu);
  }

  public recomputeWeightsFromPin(layer: LayerConfig): void {
    const gpu = this.gpuLayers.get(layer.id);
    if (!gpu || !this.project) return;
    const aspect = this.project.width / this.project.height;
    const count = gpu.weights.length;
    for (let i = 0; i < count; i++) {
      const u = gpu.basePositions[i * 2];
      const v = gpu.basePositions[i * 2 + 1];
      const d = distToSegmentAspect(u, v, layer.pin.x0, layer.pin.y0, layer.pin.x1, layer.pin.y1, aspect);
      gpu.weights[i] = smoothstep(
        layer.sway.fixedRadius,
        layer.sway.fixedRadius + Math.max(0.01, layer.sway.influenceRadius),
        d
      );
    }
    layer.customWeights = null;
  }

  public paintWeight(
    layer: LayerConfig,
    normX: number,
    normY: number,
    radius: number,
    strength: number,
    mode: 'paint' | 'erase'
  ): void {
    const gpu = this.gpuLayers.get(layer.id);
    if (!gpu || !this.project) return;
    const aspect = this.project.width / this.project.height;
    const count = gpu.weights.length;
    let changed = false;
    for (let i = 0; i < count; i++) {
      const u = gpu.basePositions[i * 2];
      const v = gpu.basePositions[i * 2 + 1];
      const dx = (u - normX) * aspect;
      const dy = v - normY;
      const dist = Math.hypot(dx, dy);
      if (dist < radius) {
        const falloff = smoothstep(radius, 0, dist);
        const delta = falloff * strength * 0.25;
        gpu.weights[i] =
          mode === 'paint'
            ? Math.min(1, gpu.weights[i] + delta)
            : Math.max(0, gpu.weights[i] - delta);
        changed = true;
      }
    }
    if (changed) {
      layer.customWeights = Array.from(gpu.weights, (w) => Math.round(w * 1000) / 1000);
    }
  }

  private createGpuLayer(layer: LayerConfig, texture: WebGLTexture): GpuLayer {
    const gl = this.gl;
    const divX = Math.max(2, Math.min(64, Math.round(layer.meshDivX)));
    const divY = Math.max(2, Math.min(64, Math.round(layer.meshDivY)));
    const [bx0, by0, bx1, by1] = layer.bbox || [0, 0, 1, 1];
    // Pad bbox slightly so edges never clamp tightly
    const pad = layer.role === 'background' ? 0.0 : 0.025;
    const x0 = Math.max(0, bx0 - pad);
    const y0 = Math.max(0, by0 - pad);
    const x1 = Math.min(1, bx1 + pad);
    const y1 = Math.min(1, by1 + pad);

    const cols = divX + 1;
    const rows = divY + 1;
    const vCount = cols * rows;
    const basePositions = new Float32Array(vCount * 2);
    const weights = new Float32Array(vCount);
    const vertexData = new Float32Array(vCount * 5);

    const aspect = this.project ? this.project.width / this.project.height : 16 / 9;

    for (let j = 0; j < rows; j++) {
      const ty = j / divY;
      const v = y0 + (y1 - y0) * ty;
      for (let i = 0; i < cols; i++) {
        const tx = i / divX;
        const u = x0 + (x1 - x0) * tx;
        const idx = j * cols + i;
        basePositions[idx * 2] = u;
        basePositions[idx * 2 + 1] = v;

        if (layer.customWeights && layer.customWeights.length === vCount) {
          weights[idx] = layer.customWeights[idx];
        } else {
          const d = distToSegmentAspect(u, v, layer.pin.x0, layer.pin.y0, layer.pin.x1, layer.pin.y1, aspect);
          weights[idx] = smoothstep(
            layer.sway.fixedRadius,
            layer.sway.fixedRadius + Math.max(0.01, layer.sway.influenceRadius),
            d
          );
        }

        vertexData[idx * 5 + 0] = u;
        vertexData[idx * 5 + 1] = v;
        vertexData[idx * 5 + 2] = u;
        vertexData[idx * 5 + 3] = v;
        vertexData[idx * 5 + 4] = weights[idx];
      }
    }

    const triIndices: number[] = [];
    const wireIndices: number[] = [];
    for (let j = 0; j < divY; j++) {
      for (let i = 0; i < divX; i++) {
        const a = j * cols + i;
        const b = a + 1;
        const c = a + cols;
        const d = c + 1;
        triIndices.push(a, b, c, b, d, c);
        wireIndices.push(a, b, a, c);
        if (i === divX - 1) wireIndices.push(b, d);
        if (j === divY - 1) wireIndices.push(c, d);
      }
    }

    const vao = gl.createVertexArray()!;
    const vbo = gl.createBuffer()!;
    const ibo = gl.createBuffer()!;
    const wireIbo = gl.createBuffer()!;

    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, vertexData, gl.DYNAMIC_DRAW);

    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 20, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 8);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 20, 16);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(triIndices), gl.STATIC_DRAW);

    gl.bindVertexArray(null);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, wireIbo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(wireIndices), gl.STATIC_DRAW);

    return {
      id: layer.id,
      texture,
      vao,
      vbo,
      ibo,
      wireIbo,
      indexCount: triIndices.length,
      wireIndexCount: wireIndices.length,
      divX,
      divY,
      basePositions,
      weights,
      vertexData,
    };
  }

  private computeBlinkAlpha(layer: LayerConfig, phase: number, loopDuration: number): number {
    if (!layer.blink || !layer.blink.enabled) return 0;
    const count = Math.max(1, Math.round(layer.blink.blinksPerLoop));
    const durPhase = Math.min(0.15, layer.blink.blinkDurationSec / Math.max(1, loopDuration));
    const evalSingleBlink = (center: number) => {
      // Signed phase offset relative to blink center in [-0.5 .. 0.5]
      let dt = phase - center;
      if (dt > 0.5) dt -= 1;
      if (dt < -0.5) dt += 1;
      const half = durPhase * 0.5;
      if (Math.abs(dt) > half) return 0;
      // Normalized position u in [0..1] across the blink
      const u = (dt + half) / durPhase;
      // Snappy anime blink envelope: fast close (0..0.28), crisp full hold (0.28..0.56), smooth open (0.56..1.0)
      if (u < 0.28) {
        return smoothstep(0.0, 0.28, u);
      }
      if (u <= 0.56) {
        return 1.0;
      }
      return 1.0 - smoothstep(0.56, 1.0, u);
    };

    let alpha = 0;
    for (let k = 0; k < count; k++) {
      const center = (k + 0.35) / count;
      alpha = Math.max(alpha, evalSingleBlink(center));
      if (layer.blink.doubleBlink && k === count - 1) {
        alpha = Math.max(alpha, evalSingleBlink((center + durPhase * 1.55) % 1));
      }
    }
    return alpha;
  }

  private deformLayerVertices(layer: LayerConfig, gpu: GpuLayer, phase: number, aspect: number): void {
    const TAU = Math.PI * 2;
    const { pin, sway, motion } = layer;
    const mode = sway.mode || 'linear';

    const dirRad = (sway.directionDeg * Math.PI) / 180;
    const dirX = Math.cos(dirRad) / aspect;
    const dirY = Math.sin(dirRad);
    const perpX = -Math.sin(dirRad) / aspect;
    const perpY = Math.cos(dirRad);

    const swayTime = (phase * Math.max(1, Math.round(sway.periodMult)) + sway.phaseOffset) * TAU;
    const effWind = mode === 'rigid' ? 1.0 : this.windScale;
    const effAmp = sway.amplitude * effWind;
    const pendRad = ((sway.pendulumDeg * effWind * Math.PI) / 180) * Math.sin(swayTime);

    // Optional parent rigid pivot (e.g. front hair inheriting exact head tilt around neck)
    const pp = sway.parentPivot;
    const parentTime = pp ? (phase * Math.max(1, Math.round(pp.periodMult)) + pp.phaseOffset) * TAU : 0;
    const parentRad = pp ? ((pp.pendulumDeg * Math.PI) / 180) * Math.sin(parentTime) : 0;
    const pCa = Math.cos(parentRad);
    const pSa = Math.sin(parentRad);

    const breathPhase = phase * Math.max(1, Math.round(motion.breathPeriodMult)) * TAU;
    const breathWave = motion.breathEnabled ? Math.sin(breathPhase) : 0;
    const bScale = 1 + breathWave * motion.breathScale;
    const bLiftY = -breathWave * motion.breathLiftY;

    const floatPhase = (phase * Math.max(1, Math.round(motion.floatPeriodMult)) + motion.floatPhaseOffset) * TAU;
    const floatX = motion.floatEnabled ? Math.sin(floatPhase) * motion.floatAmpX : 0;
    const floatY = motion.floatEnabled ? Math.cos(floatPhase) * motion.floatAmpY : 0;

    const pivotX = pp ? pp.x : pin.x0;
    const pivotY = pp ? pp.y : pin.y0;
    const strandSpread = sway.strandSpread ?? 1.35;

    // Precompute smooth global bone axis from Pin root -> tip for C-infinity 'spline_flow' silk field
    const bAx = (pin.x1 - pin.x0) * aspect;
    const bAy = pin.y1 - pin.y0;
    const bLen = Math.max(1e-4, Math.hypot(bAx, bAy));
    const boneAxisX = bAx / bLen;
    const boneAxisY = bAy / bLen;
    const boneNormX = -boneAxisY;
    const boneNormY = boneAxisX;

    // Optional localized anatomical chest breathing + elastic bounce
    const cb = layer.chestBounce;
    const cbActive = !!(cb && cb.enabled);
    const cbPhase = cbActive ? phase * Math.max(1, Math.round(cb!.periodMult)) * TAU : 0;
    const cbBreath = cbActive ? Math.sin(cbPhase) : 0;
    // Soft phase-lagged secondary + tertiary elastic spring bounce right after breath peaks
    const cbJiggle = cbActive
      ? Math.sin(cbPhase * 2.0 - 0.65) + 0.42 * Math.sin(cbPhase * 3.0 - 1.25)
      : 0;

    const vCount = gpu.weights.length;
    const base = gpu.basePositions;
    const weights = gpu.weights;
    const out = gpu.vertexData;

    for (let i = 0; i < vCount; i++) {
      const u = base[i * 2];
      const v = base[i * 2 + 1];
      const w = weights[i];

      let x = u;
      let y = v;

      // 1. Local Spine Wave Deformation (computed in rest space before rigid head/breath transform)
      if (sway.enabled && mode === 'spline_flow' && effAmp > 1e-5) {
        // C-infinity Globally Smooth 2D Silk Flow Field (ZERO Voronoi segment jumps, ZERO mesh folding on U-turns!):
        // Strictly smooth Euclidean distance from single root anchor (pin.x0, pin.y0) + gentle bounded traveling S-wave
        const rx = (u - pin.x0) * aspect;
        const ry = v - pin.y0;
        const dist = Math.hypot(rx, ry);
        const ramp = smoothstep(sway.fixedRadius, sway.fixedRadius + Math.max(0.06, sway.influenceRadius), dist);
        const flex = ramp * ramp;
        if (flex > 1e-4) {
          const across = rx * boneNormX + ry * boneNormY;
          const spreadFactor = Math.min(0.85, sway.strandSpread ?? 0.45);
          const theta = swayTime - dist * sway.waveFreq * TAU + across * spreadFactor * 1.4;
          const waveN = Math.sin(theta) + sway.irregularity * 0.30 * Math.sin(2.0 * theta + 1.1);
          const waveT = Math.cos(theta - 0.65) * 0.24 + sway.irregularity * 0.12 * Math.sin(2.0 * theta - 0.5);
          const dispN = waveN * effAmp * flex;
          const dispT = waveT * effAmp * flex;
          x += (boneNormX * dispN + boneAxisX * dispT) / aspect;
          y += boneNormY * dispN + boneAxisY * dispT;
        }
      } else if (sway.enabled && mode === 'strand_flow' && effAmp > 1e-5 && w > 1e-4) {
        // Inextensible radial-perpendicular hair strand physics:
        // Strands bend PERPENDICULAR to their root->tip vector with quadratic tip flex & arc-length preservation
        const seg = closestPointOnSegmentAspect(u, v, pin.x0, pin.y0, pin.x1, pin.y1, aspect);
        if (seg.dist > 1e-4) {
          const rHatX = seg.rx / seg.dist;
          const rHatY = seg.ry / seg.dist;
          // Perpendicular normal to strand direction (never stretches hair lengthwise!)
          const tHatX = -rHatY;
          const tHatY = rHatX;
          const strandAngle = Math.atan2(seg.ry, seg.rx);
          // Quadratic cantilever stiffness: rock-solid roots, fluid silk tips
          const flex = Math.pow(w, 1.8);
          const theta = swayTime - seg.dist * sway.waveFreq * TAU + strandAngle * strandSpread;
          const primary = Math.sin(theta);
          const sec = sway.irregularity * 0.36 * Math.sin(2.0 * theta + 1.15);
          const ter = sway.irregularity * 0.16 * Math.cos(3.0 * theta - 0.7);
          const disp = (primary + sec + ter) * effAmp * flex;
          // Arc-length compensation pulls tip gently inward along -rHat as it bends
          const arcPull = (0.45 * disp * disp) / Math.max(seg.dist, 0.08);
          x += (tHatX * disp - rHatX * arcPull) / aspect;
          y += tHatY * disp - rHatY * arcPull;
        }
      } else if (sway.enabled && mode === 'linear' && effAmp > 1e-5 && w > 1e-4) {
        const d = distToSegmentAspect(u, v, pin.x0, pin.y0, pin.x1, pin.y1, aspect);
        const flex = Math.pow(w, 1.35);
        // Optional explicit strandSpread adds smooth lateral phase staggering (e.g. unified bangs)
        const lateralPhase = sway.strandSpread ? (u - pin.x0) * aspect * sway.strandSpread * 14.0 : 0.0;
        const theta = swayTime - d * sway.waveFreq * TAU + lateralPhase;
        const primary = Math.sin(theta);
        const sec = sway.irregularity * 0.40 * Math.sin(2.0 * theta + 1.37 + u * 2.5);
        const ter = sway.irregularity * 0.20 * Math.cos(3.0 * theta - 0.8 + v * 2.2);
        const wave = primary + sec + ter;
        const disp = wave * effAmp * flex;
        const ripple = Math.cos(theta) * effAmp * 0.16 * flex;
        x += dirX * disp + perpX * ripple;
        y += dirY * disp + perpY * ripple;
      }

      // 2. Pendulum rotation:
      // In 'rigid' mode (head + blink), rotate the ENTIRE layer rigidly (weight=1.0) around pin root so face NEVER warps!
      if (sway.enabled && Math.abs(pendRad) > 1e-5) {
        const rotFactor = mode === 'rigid' ? 1.0 : Math.pow(w, 1.4);
        if (rotFactor > 1e-4) {
          const ang = pendRad * rotFactor;
          const ca = Math.cos(ang);
          const sa = Math.sin(ang);
          const rx = (x - pin.x0) * aspect;
          const ry = y - pin.y0;
          x = pin.x0 + (rx * ca - ry * sa) / aspect;
          y = pin.y0 + (rx * sa + ry * ca);
        }
      }

      // 3. Parent rigid rotation (e.g. front hair locked to head's neck pivot)
      if (pp && Math.abs(parentRad) > 1e-5) {
        const rx = (x - pp.x) * aspect;
        const ry = y - pp.y;
        x = pp.x + (rx * pCa - ry * pSa) / aspect;
        y = pp.y + (rx * pSa + ry * pCa);
      }

      // 4. Breathing scale around pivot + vertical lift
      if (motion.breathEnabled) {
        x = pivotX + (x - pivotX) * bScale;
        y = pivotY + (y - pivotY) * (1 + breathWave * motion.breathScale * 1.15) + bLiftY;
      }

      // 4.5 Localized anatomical chest breathing & elastic bounce (zero movement on shoulders/arms/waist!)
      if (cbActive && cb && this.chestScale > 1e-4) {
        const dxN = (u - cb.cx) / Math.max(0.01, cb.rx);
        const dyN = (v - cb.cy) / Math.max(0.01, cb.ry);
        const r2 = dxN * dxN + dyN * dyN;
        if (r2 < 6.5) {
          const g = Math.exp(-0.5 * r2) * this.chestScale;
          // Breath lifts & swells bust outward; elastic jiggle adds soft vertical bounce + volume-preserving squash
          const liftY = (-cb.breathLift * cbBreath + cb.jiggleAmp * cbJiggle) * g;
          const swellX = (u - cb.cx) * (cb.breathSwell * cbBreath - cb.jiggleAmp * 2.2 * cbJiggle) * g;
          const swellY = (v - cb.cy) * (cb.breathSwell * 0.85 * cbBreath) * g;
          x += swellX;
          y += liftY + swellY;
        }
      }

      // 5. Gentle floating drift
      x += floatX;
      y += floatY;

      const idx = i * 5;
      out[idx + 0] = x;
      out[idx + 1] = y;
      out[idx + 4] = w;
    }

    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, gpu.vbo);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, out);
  }

  public render(phase: number): void {
    const gl = this.gl;
    const project = this.project;
    if (!project) return;

    const w = this.canvas.width;
    const h = this.canvas.height;
    const aspect = w / h;

    gl.viewport(0, 0, w, h);
    if (this.transparentCanvas) {
      gl.clearColor(0.0, 0.0, 0.0, 0.0);
    } else if (this.whiteBackground) {
      gl.clearColor(1.0, 1.0, 1.0, 1.0);
    } else {
      gl.clearColor(0.035, 0.045, 0.075, 1.0);
    }
    gl.clear(gl.COLOR_BUFFER_BIT);

    // Hold-to-compare static master image
    if (this.compareStatic && this.masterTexture) {
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(this.layerProg);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.masterTexture);
      gl.uniform1i(gl.getUniformLocation(this.layerProg, 'uTex'), 0);
      gl.uniform1f(gl.getUniformLocation(this.layerProg, 'uOpacity'), 1.0);
      gl.uniform1f(gl.getUniformLocation(this.layerProg, 'uShowWeightOverlay'), 0.0);
      gl.uniform1f(gl.getUniformLocation(this.layerProg, 'uGlintStrength'), 0.0);
      gl.uniform2f(gl.getUniformLocation(this.layerProg, 'uCamOffset'), 0, 0);
      gl.uniform1f(gl.getUniformLocation(this.layerProg, 'uCamZoom'), 1.0);
      gl.bindVertexArray(this.masterQuadVao);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      gl.bindVertexArray(null);
      return;
    }

    // Compute camera motion (periodic pan + zoom + mouse 2.5D parallax)
    const TAU = Math.PI * 2;
    const cam = project.camera;
    const camPhase = phase * Math.max(1, Math.round(cam.periodMult)) * TAU;
    const basePanX = cam.enabled ? (Math.sin(camPhase) * cam.panX) / w : 0;
    const basePanY = cam.enabled ? (Math.cos(camPhase) * cam.panY) / h : 0;
    let camZoom = cam.enabled ? 1.035 + Math.sin(camPhase * 0.5) * cam.zoom : 1.0;

    // SSR Entrance choreography
    let entranceFadeAlpha = 0;
    let entranceFlashAlpha = 0;
    if (this.entranceElapsed !== null && project.entrance.enabled) {
      const t = Math.max(0, Math.min(1, this.entranceElapsed / Math.max(0.2, project.entrance.duration)));
      const easeOut = 1 - Math.pow(1 - t, 3);
      camZoom = project.entrance.zoomFrom + (camZoom - project.entrance.zoomFrom) * easeOut;
      entranceFadeAlpha = Math.max(0, 1 - t * 2.4);
      // Peak flash at ~22% of entrance
      const flashBell = Math.exp(-Math.pow((t - 0.22) * 5.2, 2));
      entranceFlashAlpha = flashBell * project.entrance.flashStrength;
      if (t >= 1) {
        this.entranceElapsed = null;
      }
    }

    const targetMx = this.parallaxInteractive ? this.mouseParallax.x : 0;
    const targetMy = this.parallaxInteractive ? this.mouseParallax.y : 0;
    this.smoothParallax.x += (targetMx - this.smoothParallax.x) * 0.14;
    this.smoothParallax.y += (targetMy - this.smoothParallax.y) * 0.14;
    const mx = this.smoothParallax.x * 0.024 * cam.parallax;
    const my = this.smoothParallax.y * 0.017 * cam.parallax;

    gl.enable(gl.BLEND);

    // Draw background godrays right after background layer for depth
    let godraysDrawn = false;

    const uTexLoc = gl.getUniformLocation(this.layerProg, 'uTex');
    const uOpLoc = gl.getUniformLocation(this.layerProg, 'uOpacity');
    const uWLoc = gl.getUniformLocation(this.layerProg, 'uShowWeightOverlay');
    const uGlintLoc = gl.getUniformLocation(this.layerProg, 'uGlintStrength');
    const uGlintPhLoc = gl.getUniformLocation(this.layerProg, 'uGlintPhase');
    const uGlintDarkLoc = gl.getUniformLocation(this.layerProg, 'uGlintDark');
    const glintIds = project.fx.glint.layers;
    const uGlintDirLoc = gl.getUniformLocation(this.layerProg, 'uGlintDir');
    const uGlintSweepLoc = gl.getUniformLocation(this.layerProg, 'uGlintSweep');
    let gDir: [number, number] = [0.85, 0.55];
    let gSweep: [number, number] = [-0.6, 2.2];
    if (typeof project.fx.glint.angleDeg === 'number') {
      const a = (project.fx.glint.angleDeg * Math.PI) / 180;
      gDir = [Math.cos(a), Math.sin(a) / (project.width / project.height)];
      const lo = Math.min(0, gDir[0]) + Math.min(0, gDir[1]) - 0.15;
      const hi = Math.max(0, gDir[0]) + Math.max(0, gDir[1]) + 0.15;
      gSweep = [lo, hi - lo];
    }
    const uCamOffLoc = gl.getUniformLocation(this.layerProg, 'uCamOffset');
    const uCamZoomLoc = gl.getUniformLocation(this.layerProg, 'uCamZoom');

    for (const layer of project.layers) {
      if (!layer.visible) continue;
      if ((this.whiteBackground || this.transparentCanvas) && layer.role === 'background') continue;
      const gpu = this.gpuLayers.get(layer.id);
      if (!gpu) continue;

      let effectiveOpacity = layer.opacity;
      if (layer.role === 'blink') {
        effectiveOpacity *= this.computeBlinkAlpha(layer, phase, project.loopDuration);
        if (effectiveOpacity < 0.005) continue;
      }
      if (layer.pulse && layer.pulse.enabled) {
        const pMult = Math.max(1, Math.round(layer.pulse.periodMult));
        const pTheta = (phase * pMult + (layer.pulse.phaseOffset ?? 0)) * TAU;
        const pWave = 0.5 + 0.5 * Math.sin(pTheta);
        effectiveOpacity *= layer.pulse.minOpacity + (layer.pulse.maxOpacity - layer.pulse.minOpacity) * pWave;
        if (effectiveOpacity < 0.005) continue;
      }

      // Compute vertices on CPU and upload
      this.deformLayerVertices(layer, gpu, phase, aspect);

      const depthFactor = 1.0 + layer.zDepth * 0.85;
      const offX = basePanX * depthFactor + mx * (0.25 + layer.zDepth);
      const offY = basePanY * depthFactor + my * (0.25 + layer.zDepth);
      const layerZoom = camZoom + (camZoom - 1.0) * layer.zDepth * 0.25;

      // Blend mode
      if (layer.blendMode === 'add') {
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      } else if (layer.blendMode === 'screen') {
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR);
      } else {
        gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      }

      gl.useProgram(this.layerProg);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, gpu.texture);
      gl.uniform1i(uTexLoc, 0);
      gl.uniform1f(uOpLoc, effectiveOpacity);
      gl.uniform1f(uWLoc, this.showWeightForLayerId === layer.id ? 1.0 : 0.0);

      const isGlintTarget =
        project.fx.glint.enabled &&
        (glintIds && glintIds.length ? glintIds.includes(layer.id) : layer.role === 'weapon' || layer.role === 'ribbon');
      gl.uniform1f(uGlintDarkLoc, isGlintTarget ? Math.max(0, Math.min(1, project.fx.glint.darkBoost ?? 0)) : 0.0);
      gl.uniform1f(uGlintLoc, isGlintTarget ? project.fx.glint.opacity : 0.0);
      gl.uniform1f(uGlintPhLoc, phase * Math.max(1, Math.round(project.fx.glint.periodMult)));
      gl.uniform2f(uGlintDirLoc, gDir[0], gDir[1]);
      gl.uniform2f(uGlintSweepLoc, gSweep[0], gSweep[1]);

      gl.uniform2f(uCamOffLoc, offX, offY);
      gl.uniform1f(uCamZoomLoc, layerZoom);

      gl.bindVertexArray(gpu.vao);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gpu.ibo);
      gl.drawElements(gl.TRIANGLES, gpu.indexCount, gl.UNSIGNED_INT, 0);

      // Optional live wireframe mesh display
      if (this.showMesh && layer.role !== 'background' && layer.role !== 'blink') {
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.useProgram(this.wireProg);
        gl.uniform2f(gl.getUniformLocation(this.wireProg, 'uCamOffset'), offX, offY);
        gl.uniform1f(gl.getUniformLocation(this.wireProg, 'uCamZoom'), layerZoom);
        const isSel = this.showWeightForLayerId === layer.id;
        gl.uniform4f(
          gl.getUniformLocation(this.wireProg, 'uWireColor'),
          isSel ? 0.25 : 0.45,
          isSel ? 0.95 : 0.78,
          1.0,
          isSel ? 0.55 : 0.24
        );
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gpu.wireIbo);
        gl.drawElements(gl.LINES, gpu.wireIndexCount, gl.UNSIGNED_INT, 0);
      }

      gl.bindVertexArray(null);

      // Inject cathedral godrays right behind character (after background)
      if (!godraysDrawn && layer.role === 'background' && project.fx.godrays.enabled) {
        this.drawFxPass(0, phase, aspect, project.fx.godrays.opacity, project.fx.godrays.angle, project.fx.godrays.speed, 0, [0.7, 0.85, 1.0]);
        godraysDrawn = true;
      }
    }

    // Foreground FX passes: Bokeh + Star Particles
    if (!godraysDrawn && project.fx.godrays.enabled) {
      this.drawFxPass(0, phase, aspect, project.fx.godrays.opacity, project.fx.godrays.angle, project.fx.godrays.speed, 0, [0.7, 0.85, 1.0]);
    }
    if (project.fx.bokeh.enabled) {
      this.drawFxPass(1, phase, aspect, project.fx.bokeh.opacity, 0, 1, project.fx.bokeh.count, hexToRgb(project.fx.bokeh.color));
    }
    if (project.fx.particles.enabled) {
      this.drawFxPass(2, phase, aspect, project.fx.particles.opacity, 0, 1, project.fx.particles.count, hexToRgb(project.fx.particles.color));
    }

    // Entrance fade & flash overlay
    if (entranceFadeAlpha > 0.002 || entranceFlashAlpha > 0.002) {
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(this.fxProg);
      gl.uniform1f(gl.getUniformLocation(this.fxProg, 'uPhase'), phase);
      gl.uniform1f(gl.getUniformLocation(this.fxProg, 'uAspect'), aspect);
      gl.uniform1i(gl.getUniformLocation(this.fxProg, 'uMode'), 3);
      const [fr, fg, fb] = hexToRgb(project.entrance.fadeFrom);
      gl.uniform3f(gl.getUniformLocation(this.fxProg, 'uFadeColor'), fr, fg, fb);
      gl.uniform1f(gl.getUniformLocation(this.fxProg, 'uFadeAlpha'), entranceFadeAlpha);
      gl.uniform1f(gl.getUniformLocation(this.fxProg, 'uFlashAlpha'), entranceFlashAlpha);
      gl.bindVertexArray(this.fxVao);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindVertexArray(null);
    }
  }

  private drawFxPass(
    mode: number,
    phase: number,
    aspect: number,
    opacity: number,
    angleDeg: number,
    speed: number,
    count: number,
    rgb: [number, number, number]
  ): void {
    const gl = this.gl;
    if (this.transparentCanvas) {
      gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    } else {
      gl.blendFunc(gl.ONE, gl.ONE); // Clean additive glow
    }
    gl.useProgram(this.fxProg);
    gl.uniform1f(gl.getUniformLocation(this.fxProg, 'uPhase'), phase);
    gl.uniform1f(gl.getUniformLocation(this.fxProg, 'uAspect'), aspect);
    gl.uniform1i(gl.getUniformLocation(this.fxProg, 'uMode'), mode);
    gl.uniform1f(gl.getUniformLocation(this.fxProg, 'uOpacity'), opacity);
    gl.uniform1f(gl.getUniformLocation(this.fxProg, 'uAngleDeg'), angleDeg);
    gl.uniform1f(gl.getUniformLocation(this.fxProg, 'uSpeed'), speed);
    gl.uniform1f(gl.getUniformLocation(this.fxProg, 'uCount'), count);
    gl.uniform3f(gl.getUniformLocation(this.fxProg, 'uColor'), rgb[0], rgb[1], rgb[2]);
    gl.bindVertexArray(this.fxVao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindVertexArray(null);
  }

  public disposeLayers(): void {
    const gl = this.gl;
    for (const gpu of this.gpuLayers.values()) {
      gl.deleteTexture(gpu.texture);
      gl.deleteVertexArray(gpu.vao);
      gl.deleteBuffer(gpu.vbo);
      gl.deleteBuffer(gpu.ibo);
      gl.deleteBuffer(gpu.wireIbo);
    }
    this.gpuLayers.clear();
    if (this.masterTexture) {
      gl.deleteTexture(this.masterTexture);
      this.masterTexture = null;
    }
  }
}
