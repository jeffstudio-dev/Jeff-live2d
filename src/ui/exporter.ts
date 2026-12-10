import { LuminaStillEngine } from '../engine/webglEngine';

export async function exportLoopWebM(
  engine: LuminaStillEngine,
  canvas: HTMLCanvasElement,
  options: {
    includeEntrance: boolean;
    onProgress?: (msg: string) => void;
    formatProgress?: (pct: number, frame: number, totalFrames: number) => string;
  }
): Promise<void> {
  const project = engine.project;
  if (!project) return;

  const mimeCandidates = [
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ];
  const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || 'video/webm';

  const stream = canvas.captureStream(project.fps);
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

  const totalSec = project.loopDuration;
  const fps = project.fps;
  const totalFrames = Math.round(totalSec * fps);

  recorder.start();
  if (options.includeEntrance && project.entrance.enabled) {
    engine.entranceElapsed = 0;
  } else {
    engine.entranceElapsed = null;
  }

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

  // Restore viewport toggles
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

export function exportSnapshotPng(canvas: HTMLCanvasElement, name: string): void {
  const a = document.createElement('a');
  a.href = canvas.toDataURL('image/png');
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
