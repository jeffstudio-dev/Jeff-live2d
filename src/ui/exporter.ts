import { LuminaStillEngine } from '../engine/webglEngine';

export type ExportBackdropMode = 'checker' | 'ocean' | 'sunset' | 'dark' | 'white' | 'custom';

export interface ExportBackdropOptions {
  mode: ExportBackdropMode;
  customImage?: HTMLImageElement | null;
}

function drawBackdropTo2d(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  backdrop?: ExportBackdropOptions,
  transparentAllowed = false
): void {
  const mode = backdrop?.mode ?? 'dark';
  ctx.clearRect(0, 0, w, h);

  if (mode === 'checker') {
    if (transparentAllowed) return;
    // Video containers rarely display alpha reliably in standard players; use deep studio slate
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.42, 0, w * 0.5, h * 0.5, Math.max(w, h) * 0.65);
    grad.addColorStop(0, '#162038');
    grad.addColorStop(1, '#080b14');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    return;
  }

  if (mode === 'white') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    return;
  }

  if (mode === 'dark') {
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.42, 0, w * 0.5, h * 0.42, Math.max(w, h) * 0.65);
    grad.addColorStop(0, '#15223b');
    grad.addColorStop(1, '#070a14');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    return;
  }

  if (mode === 'ocean') {
    const lin = ctx.createLinearGradient(0, 0, 0, h);
    lin.addColorStop(0, '#38bdf8');
    lin.addColorStop(0.38, '#0ea5e9');
    lin.addColorStop(0.68, '#0284c7');
    lin.addColorStop(1, '#0c4a6e');
    ctx.fillStyle = lin;
    ctx.fillRect(0, 0, w, h);

    const sun = ctx.createRadialGradient(w * 0.76, h * 0.18, 0, w * 0.76, h * 0.18, Math.max(w, h) * 0.42);
    sun.addColorStop(0, 'rgba(255, 250, 205, 0.45)');
    sun.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, w, h);
    return;
  }

  if (mode === 'sunset') {
    const lin = ctx.createLinearGradient(0, 0, 0, h);
    lin.addColorStop(0, '#312e81');
    lin.addColorStop(0.38, '#9d174d');
    lin.addColorStop(0.72, '#fb7185');
    lin.addColorStop(1, '#fdba74');
    ctx.fillStyle = lin;
    ctx.fillRect(0, 0, w, h);

    const sun = ctx.createRadialGradient(w * 0.26, h * 0.24, 0, w * 0.26, h * 0.24, Math.max(w, h) * 0.46);
    sun.addColorStop(0, 'rgba(255, 224, 148, 0.55)');
    sun.addColorStop(1, 'rgba(251, 113, 133, 0)');
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, w, h);
    return;
  }

  if (mode === 'custom' && backdrop?.customImage && backdrop.customImage.complete) {
    const img = backdrop.customImage;
    const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    ctx.drawImage(img, (w - dw) * 0.5, (h - dh) * 0.5, dw, dh);
  }
}

export async function exportLoopWebM(
  engine: LuminaStillEngine,
  canvas: HTMLCanvasElement,
  options: {
    includeEntrance: boolean;
    playbackSpeed?: number;
    backdrop?: ExportBackdropOptions;
    onProgress?: (msg: string) => void;
    formatProgress?: (pct: number, frame: number, totalFrames: number) => string;
  }
): Promise<void> {
  const project = engine.project;
  if (!project) return;

  const mimeCandidates = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
  const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || 'video/webm';

  // Composite WebGL2 output over the active backdrop so exported video is 100% WYSIWYG
  const compCanvas = document.createElement('canvas');
  compCanvas.width = canvas.width;
  compCanvas.height = canvas.height;
  const compCtx = compCanvas.getContext('2d')!;

  const stream = compCanvas.captureStream(project.fps);
  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: 14_000_000,
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const done = new Promise<Blob>((resolve) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
  });

  const prevShowMesh = engine.showMesh;
  const prevWeight = engine.showWeightForLayerId;
  const prevCompare = engine.compareStatic;
  const prevParallax = engine.parallaxInteractive;
  engine.showMesh = false;
  engine.showWeightForLayerId = null;
  engine.compareStatic = false;
  engine.parallaxInteractive = false;

  const speed = Math.max(0.25, options.playbackSpeed ?? 1.0);
  const totalSec = project.loopDuration / speed;
  const fps = project.fps;
  const totalFrames = Math.max(30, Math.round(totalSec * fps));

  recorder.start();
  engine.entranceElapsed = options.includeEntrance && project.entrance.enabled ? 0 : null;

  const startMs = performance.now();
  let lastFrame = -1;

  await new Promise<void>((resolve) => {
    const step = (now: number) => {
      const elapsedSec = (now - startMs) / 1000;
      const frame = Math.floor(elapsedSec * fps);
      if (frame >= totalFrames) {
        resolve();
        return;
      }
      if (frame !== lastFrame) {
        lastFrame = frame;
        const phase = (frame % totalFrames) / totalFrames;
        if (options.includeEntrance && project.entrance.enabled) {
          engine.entranceElapsed = elapsedSec;
        }
        engine.render(phase);
        drawBackdropTo2d(compCtx, compCanvas.width, compCanvas.height, options.backdrop, false);
        compCtx.drawImage(canvas, 0, 0);

        const pct = Math.round((frame / totalFrames) * 100);
        const msg = options.formatProgress
          ? options.formatProgress(pct, frame, totalFrames)
          : `Recording 60fps Video · ${pct}% (${frame}/${totalFrames} frames)`;
        options.onProgress?.(msg);
      }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });

  recorder.stop();
  const blob = await done;

  engine.showMesh = prevShowMesh;
  engine.showWeightForLayerId = prevWeight;
  engine.compareStatic = prevCompare;
  engine.parallaxInteractive = prevParallax;
  engine.entranceElapsed = null;

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${project.name.replace(/[^\w\u4e00-\u9fa5-]+/g, '_')}_60fps.webm`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function exportSnapshotPng(
  canvas: HTMLCanvasElement,
  name: string,
  backdrop?: ExportBackdropOptions
): void {
  const compCanvas = document.createElement('canvas');
  compCanvas.width = canvas.width;
  compCanvas.height = canvas.height;
  const ctx = compCanvas.getContext('2d')!;
  drawBackdropTo2d(ctx, compCanvas.width, compCanvas.height, backdrop, true);
  ctx.drawImage(canvas, 0, 0);

  const a = document.createElement('a');
  a.href = compCanvas.toDataURL('image/png');
  a.download = `${name.replace(/[^\w\u4e00-\u9fa5-]+/g, '_')}_frame.png`;
  a.click();
}

export function downloadProjectJson(project: unknown, name: string): void {
  const blob = new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${name.replace(/[^\w\u4e00-\u9fa5-]+/g, '_')}_project.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
