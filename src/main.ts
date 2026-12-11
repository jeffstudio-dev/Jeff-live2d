import './styles.css';
import { LayerConfig, StillProject } from './types';
import { LuminaStillEngine } from './engine/webglEngine';
import { downloadProjectJson, exportLoopWebM, exportSnapshotPng } from './ui/exporter';
import {
  Lang,
  getLang,
  getLocalizedLayerLabel,
  getLocalizedProjectName,
  setLang,
  t,
} from './i18n';

const glCanvas = document.getElementById('gl-canvas') as HTMLCanvasElement;
const workspaceEl = document.querySelector('.workspace') as HTMLElement;
const stageViewport = document.getElementById('stage-viewport') as HTMLElement;
const stageInner = document.getElementById('stage-inner') as HTMLElement;

const engine = new LuminaStillEngine(glCanvas);
let project: StillProject | null = null;
let selectedLayerId: string | null = null;

let isPlaying = true;
let phase = 0;
let playbackSpeed = 1.0;
let lastTs = performance.now();
let fpsSmooth = 60;
let isExporting = false;
let peelTimer: number | null = null;

// Canvas Zoom & Pan state
let viewZoom = 1.0;
let panX = 0;
let panY = 0;
let isPanning = false;
let panStartX = 0;
let panStartY = 0;
let panOriginX = 0;
let panOriginY = 0;
const MIN_ZOOM = 0.5;
const MAX_ZOOM = 4.0;

// DOM Elements
const elPlay = document.getElementById('btn-play') as HTMLButtonElement;
const elSlider = document.getElementById('phase-slider') as HTMLInputElement;
const elReadout = document.getElementById('phase-readout') as HTMLElement;
const elFps = document.getElementById('fps-badge') as HTMLElement;
const elCharSelect = document.getElementById('char-select') as HTMLSelectElement;
const elLayerList = document.getElementById('layer-list') as HTMLElement;
const elLayerCount = document.getElementById('layer-count') as HTMLElement;
const elToggleAllLayers = document.getElementById('btn-toggle-all-layers') as HTMLButtonElement | null;
const elTabControls = document.getElementById('tab-controls') as HTMLElement;
const elTabExport = document.getElementById('tab-export') as HTMLElement;

const elPeelHud = document.getElementById('peel-hud') as HTMLElement;
const elPeelCounter = document.getElementById('peel-counter') as HTMLElement;
const elPeelCurrent = document.getElementById('peel-current') as HTMLElement;
const elCompareHud = document.getElementById('compare-hud') as HTMLElement;
const elExportHud = document.getElementById('export-hud') as HTMLElement;
const elExportStatus = document.getElementById('export-status') as HTMLElement;

const elCompare = document.getElementById('btn-compare') as HTMLButtonElement;
const btnPeel = document.getElementById('btn-peel') as HTMLButtonElement;
const btnResetParams = document.getElementById('btn-reset-params') as HTMLButtonElement;
const btnExportQuick = document.getElementById('btn-export-quick') as HTMLButtonElement;

const btnZoomOut = document.getElementById('btn-zoom-out') as HTMLButtonElement;
const btnZoomIn = document.getElementById('btn-zoom-in') as HTMLButtonElement;
const btnZoomReset = document.getElementById('btn-zoom-reset') as HTMLButtonElement;
const btnImmersive = document.getElementById('btn-immersive') as HTMLButtonElement;

type BackdropMode = 'scene' | 'checker' | 'white' | 'black' | 'custom';
let currentBackdrop: BackdropMode = 'checker';
let customBackdropUrl: string | null = null;
let customBackdropImg: HTMLImageElement | null = null;
let isImmersive = false;

// Completed showcase roster
const CHARACTER_ROSTER = ['starlit-reaper', 'astral-cantor-v2'] as const;
const DEFAULT_PROJECT_SLUG = 'starlit-reaper';
let currentProjectSlug = DEFAULT_PROJECT_SLUG;
let currentBasePath = `./projects/${DEFAULT_PROJECT_SLUG}`;

const getSelectedLayer = (): LayerConfig | null => {
  if (!project || !selectedLayerId) return null;
  return project.layers.find((l) => l.id === selectedLayerId) || null;
};

const getLayerLabel = (layer: LayerConfig): string => getLocalizedLayerLabel(layer.id, layer.label);

// =========================================================================
// Canvas Viewport Zoom & Drag-to-Pan
// =========================================================================
function clampPan(): void {
  if (viewZoom <= 1.0) {
    panX = 0;
    panY = 0;
    return;
  }
  const rect = stageViewport.getBoundingClientRect();
  const maxX = (rect.width * (viewZoom - 1)) * 0.55 + 80;
  const maxY = (rect.height * (viewZoom - 1)) * 0.55 + 60;
  panX = Math.max(-maxX, Math.min(maxX, panX));
  panY = Math.max(-maxY, Math.min(maxY, panY));
}

function applyViewportTransform(): void {
  clampPan();
  stageInner.style.transform = `translate3d(${panX.toFixed(1)}px, ${panY.toFixed(1)}px, 0) scale(${viewZoom.toFixed(3)})`;
  btnZoomReset.textContent = `${Math.round(viewZoom * 100)}%`;
  stageViewport.classList.toggle('can-pan', viewZoom > 1.01);
}

function setViewportZoom(nextZoom: number, focalClientX?: number, focalClientY?: number): void {
  const clamped = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Math.round(nextZoom * 100) / 100));
  if (clamped <= 1.0) {
    panX = 0;
    panY = 0;
  } else if (viewZoom > 0) {
    const ratio = clamped / viewZoom;
    if (focalClientX !== undefined && focalClientY !== undefined) {
      // Cursor-anchored zoom (Figma/Photoshop feel: zooms straight into the point under the cursor!)
      const rect = stageViewport.getBoundingClientRect();
      const cx = focalClientX - (rect.left + rect.width * 0.5);
      const cy = focalClientY - (rect.top + rect.height * 0.5);
      panX = cx - (cx - panX) * ratio;
      panY = cy - (cy - panY) * ratio;
    } else {
      panX *= ratio;
      panY *= ratio;
    }
  }
  viewZoom = clamped;
  applyViewportTransform();
}

function resetViewportZoom(): void {
  viewZoom = 1.0;
  panX = 0;
  panY = 0;
  applyViewportTransform();
}

function toggleImmersive(force?: boolean): void {
  isImmersive = force !== undefined ? force : !isImmersive;
  workspaceEl.classList.toggle('immersive', isImmersive);
  btnImmersive.classList.toggle('active', isImmersive);
  clampPan();
  applyViewportTransform();
}

stageViewport.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.14 : 1 / 1.14;
    setViewportZoom(viewZoom * factor, e.clientX, e.clientY);
  },
  { passive: false }
);

stageViewport.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || viewZoom <= 1.01) return;
  isPanning = true;
  panStartX = e.clientX;
  panStartY = e.clientY;
  panOriginX = panX;
  panOriginY = panY;
  stageViewport.classList.add('is-panning');
  stageViewport.setPointerCapture(e.pointerId);
});

stageViewport.addEventListener('pointermove', (e) => {
  if (!isPanning) return;
  panX = panOriginX + (e.clientX - panStartX);
  panY = panOriginY + (e.clientY - panStartY);
  applyViewportTransform();
});

const endPan = () => {
  if (!isPanning) return;
  isPanning = false;
  stageViewport.classList.remove('is-panning');
};
stageViewport.addEventListener('pointerup', endPan);
stageViewport.addEventListener('pointercancel', endPan);
stageViewport.addEventListener('dblclick', () => resetViewportZoom());

btnZoomIn.onclick = () => setViewportZoom(viewZoom * 1.25);
btnZoomOut.onclick = () => setViewportZoom(viewZoom / 1.25);
btnZoomReset.onclick = () => resetViewportZoom();
btnImmersive.onclick = () => toggleImmersive();

// =========================================================================
// Localization & Static UI Refresh
// =========================================================================
function applyStaticTranslations(): void {
  const tr = t();
  document.title = tr.docTitle;
  document.documentElement.lang = getLang() === 'zh' ? 'zh-CN' : getLang() === 'ja' ? 'ja' : 'en';

  const langSwitch = document.getElementById('lang-switch');
  if (langSwitch) langSwitch.title = tr.langSwitchTitle;
  document.querySelectorAll<HTMLButtonElement>('#lang-switch .lang-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.lang === getLang());
  });

  elPlay.title = tr.playPauseTitle;
  elCompare.textContent = tr.compareBtn;
  elCompare.title = tr.compareTitle;
  btnPeel.textContent = tr.peelBtn;
  btnPeel.title = tr.peelTitle;
  btnResetParams.textContent = tr.resetBtn;
  btnResetParams.title = tr.resetTitle;
  btnExportQuick.textContent = tr.exportQuickBtn;

  btnZoomIn.title = tr.zoomInTitle;
  btnZoomOut.title = tr.zoomOutTitle;
  btnZoomReset.title = tr.zoomResetTitle;
  btnImmersive.title = tr.immersiveTitle;

  const linkGitHub = document.getElementById('link-github');
  if (linkGitHub) {
    linkGitHub.title = tr.githubNavTitle;
    linkGitHub.setAttribute('aria-label', tr.githubNavTitle);
  }
  const linkBilibili = document.getElementById('link-bilibili');
  if (linkBilibili) {
    linkBilibili.title = tr.bilibiliNavTitle;
    linkBilibili.setAttribute('aria-label', tr.bilibiliNavTitle);
  }

  const charSwitcherLbl = document.getElementById('char-switcher-label');
  if (charSwitcherLbl) charSwitcherLbl.textContent = tr.charSwitcherLabel;

  // Rebuild dropdown option labels in current language while keeping selected value
  elCharSelect.innerHTML = '';
  for (const slug of CHARACTER_ROSTER) {
    const opt = document.createElement('option');
    opt.value = slug;
    opt.textContent = slug === 'starlit-reaper' ? tr.charReaperBtn : tr.charCantatrixBtn;
    elCharSelect.appendChild(opt);
  }
  if (CHARACTER_ROSTER.includes(currentProjectSlug as (typeof CHARACTER_ROSTER)[number])) {
    elCharSelect.value = currentProjectSlug;
  }

  const elLayerStackLbl = document.getElementById('layer-stack-label');
  if (elLayerStackLbl) elLayerStackLbl.textContent = tr.layerStackTitle;
  const lblAddPng = document.getElementById('lbl-add-png');
  if (lblAddPng) lblAddPng.title = tr.addPngTitle;
  const addPngText = document.getElementById('add-png-text');
  if (addPngText) addPngText.textContent = tr.addPngBtn;

  const hasBuiltInBg = !!project?.layers.some((l) => l.role === 'background');
  const bgTitle = document.getElementById('bg-bar-title');
  if (bgTitle) bgTitle.textContent = tr.bgBarTitle;
  document.querySelectorAll<HTMLButtonElement>('#bg-switch .bg-chip[data-bg]').forEach((btn) => {
    const bg = btn.dataset.bg as BackdropMode;
    if (bg === 'scene') {
      btn.textContent = tr.bgScene;
      btn.hidden = !hasBuiltInBg;
    } else if (bg === 'checker') btn.textContent = tr.bgChecker;
    else if (bg === 'black') btn.textContent = tr.bgBlack;
    else if (bg === 'white') btn.textContent = tr.bgWhite;
    btn.classList.toggle('active', bg === currentBackdrop);
  });
  const lblCustomBg = document.getElementById('lbl-custom-bg');
  if (lblCustomBg) {
    lblCustomBg.title = tr.bgCustomTitle;
    lblCustomBg.classList.toggle('active', currentBackdrop === 'custom');
  }
  const bgCustomText = document.getElementById('bg-custom-text');
  if (bgCustomText) bgCustomText.textContent = tr.bgCustom;

  const peelStep = document.getElementById('peel-step');
  if (peelStep) peelStep.textContent = tr.peelStepTitle;
  if (peelTimer === null) {
    elPeelCurrent.textContent = tr.peelAllShown;
  }
  elCompareHud.textContent = tr.compareHudText;
  if (!isExporting) {
    elExportStatus.textContent = tr.exportPreparing;
  }

  const tabBtnControls = document.getElementById('tab-btn-controls');
  const tabBtnExport = document.getElementById('tab-btn-export');
  if (tabBtnControls) tabBtnControls.textContent = tr.tabControls;
  if (tabBtnExport) tabBtnExport.textContent = tr.tabProject;
}

function refreshAllUI(): void {
  applyStaticTranslations();
  renderLayerList();
  renderMinimalControls();
  renderExportTab();
}

// =========================================================================
// Clean Layer List (Left Sidebar)
// =========================================================================
elToggleAllLayers?.addEventListener('click', () => {
  if (!project) return;
  // 背景层的显隐由背景选项控制，不参与一键显隐
  const toggleable = project.layers.filter((l) => l.role !== 'background');
  const show = !toggleable.every((l) => l.visible);
  toggleable.forEach((l) => (l.visible = show));
  renderLayerList();
  renderMinimalControls();
});

function renderLayerList(): void {
  if (!project) return;
  const tr = t();
  elLayerCount.textContent = `(${project.layers.length})`;
  if (elToggleAllLayers) {
    const allVisible = project.layers.filter((l) => l.role !== 'background').every((l) => l.visible);
    elToggleAllLayers.textContent = allVisible ? tr.hideAllLayersBtn : tr.showAllLayersBtn;
    elToggleAllLayers.title = tr.toggleAllLayersTitle;
  }
  elLayerList.innerHTML = '';

  const layers = [...project.layers].reverse();
  for (const layer of layers) {
    const item = document.createElement('div');
    item.className = `layer-item${layer.id === selectedLayerId ? ' selected' : ''}${layer.visible ? '' : ' hidden-layer'}`;

    const eye = document.createElement('button');
    eye.className = 'layer-eye';
    eye.textContent = layer.visible ? '👁' : '🚫';
    eye.title = tr.toggleLayerTitle;
    eye.onclick = (e) => {
      e.stopPropagation();
      layer.visible = !layer.visible;
      renderLayerList();
      renderMinimalControls();
    };

    const mode = layer.sway.mode || 'linear';
    const statusText =
      layer.role === 'blink'
        ? tr.metaBlink
        : layer.pulse?.enabled
          ? tr.pulseEnable
          : layer.chestBounce?.enabled
            ? tr.metaBreath
            : layer.sway.enabled && mode !== 'rigid' && layer.sway.amplitude > 0.0005
              ? `${tr.metaAmp} ${(layer.sway.amplitude * 1000).toFixed(0)}`
              : tr.metaStatic;

    const info = document.createElement('div');
    info.className = 'layer-info';
    info.innerHTML = `
      <div class="layer-name">${getLayerLabel(layer)}</div>
      <div class="layer-meta"><span>${statusText}</span></div>
    `;

    item.append(eye, info);
    item.onclick = () => {
      selectedLayerId = layer.id;
      renderLayerList();
      renderMinimalControls();
    };
    elLayerList.appendChild(item);
  }
}

// =========================================================================
// Helper Controls
// =========================================================================
function makeSlider(
  label: string,
  value: number,
  min: number,
  max: number,
  step: number,
  format: (v: number) => string,
  onInput: (v: number) => void
): HTMLElement {
  const row = document.createElement('div');
  row.className = 'ctrl-row';
  const lbl = document.createElement('div');
  lbl.className = 'ctrl-label';
  const nameSpan = document.createElement('span');
  nameSpan.textContent = label;
  const valStrong = document.createElement('strong');
  valStrong.textContent = format(value);
  lbl.append(nameSpan, valStrong);

  const input = document.createElement('input');
  input.type = 'range';
  input.min = String(min);
  input.max = String(max);
  input.step = String(step);
  input.value = String(value);
  input.oninput = () => {
    const v = parseFloat(input.value);
    valStrong.textContent = format(v);
    onInput(v);
  };
  row.append(lbl, input);
  return row;
}

function makeToggle(label: string, checked: boolean, onChange: (c: boolean) => void): HTMLElement {
  const row = document.createElement('label');
  row.className = 'toggle-row';
  const span = document.createElement('span');
  span.textContent = label;
  const cb = document.createElement('input');
  cb.type = 'checkbox';
  cb.checked = checked;
  cb.onchange = () => onChange(cb.checked);
  row.append(span, cb);
  return row;
}

// =========================================================================
// Right Sidebar Tab 1: Minimalist 100%-Effective Live Controls
// =========================================================================
function renderMinimalControls(): void {
  const tr = t();
  elTabControls.innerHTML = '';
  if (!project) return;

  // --- Card 1: Global Motion (EVERY slider immediately visibly transforms the whole character!) ---
  const globalCard = document.createElement('div');
  globalCard.className = 'section-card';
  globalCard.innerHTML = `<div class="section-title"><span>${tr.globalMotionTitle}</span></div>`;

  globalCard.appendChild(
    makeSlider(tr.windStrength, engine.windScale, 0, 2.0, 0.05, (v) => `${Math.round(v * 100)}%`, (v) => {
      engine.windScale = v;
    })
  );

  globalCard.appendChild(
    makeSlider(tr.motionSpeed, playbackSpeed, 0.4, 2.0, 0.05, (v) => `${v.toFixed(2)}×`, (v) => {
      playbackSpeed = v;
    })
  );

  const hasChest = project.layers.some((l) => l.chestBounce?.enabled);
  if (hasChest) {
    globalCard.appendChild(
      makeSlider(tr.globalChestBreath, engine.chestScale, 0, 2.0, 0.05, (v) => `${Math.round(v * 100)}%`, (v) => {
        engine.chestScale = v;
      })
    );
  }

  const blinkLayer = project.layers.find((l) => l.role === 'blink' && l.blink);
  if (blinkLayer && blinkLayer.blink) {
    globalCard.appendChild(
      makeToggle(tr.blinkEnable, blinkLayer.blink.enabled, (c) => {
        blinkLayer.blink!.enabled = c;
        renderMinimalControls();
      })
    );
    if (blinkLayer.blink.enabled) {
      const sub = document.createElement('div');
      sub.className = 'sub-slider-wrap';
      sub.appendChild(
        makeSlider(tr.blinksPerLoop, blinkLayer.blink.blinksPerLoop, 1, 4, 1, (v) => tr.blinksUnit(v), (v) => {
          blinkLayer.blink!.blinksPerLoop = Math.round(v);
        })
      );
      globalCard.appendChild(sub);
    }
  }
  elTabControls.appendChild(globalCard);

  // --- Card 2: Atmosphere FX (Intensity sliders appear ONLY when effect is ON!) ---
  const fxCard = document.createElement('div');
  fxCard.className = 'section-card';
  fxCard.innerHTML = `<div class="section-title"><span>${tr.fxSectionTitle}</span></div>`;

  const addFxRow = (
    label: string,
    enabled: boolean,
    onToggle: (c: boolean) => void,
    sliderLabel: string,
    val: number,
    max: number,
    onVal: (v: number) => void
  ) => {
    fxCard.appendChild(
      makeToggle(label, enabled, (c) => {
        onToggle(c);
        renderMinimalControls();
      })
    );
    if (enabled) {
      const sub = document.createElement('div');
      sub.className = 'sub-slider-wrap';
      sub.appendChild(makeSlider(sliderLabel, val, 0.05, max, 0.05, (v) => `${Math.round(v * 100)}%`, onVal));
      fxCard.appendChild(sub);
    }
  };

  addFxRow(
    tr.fxGodraysShort,
    project.fx.godrays.enabled,
    (c) => (project!.fx.godrays.enabled = c),
    tr.fxGodraysOpacity,
    project.fx.godrays.opacity,
    0.85,
    (v) => (project!.fx.godrays.opacity = v)
  );
  addFxRow(
    tr.fxBokehShort,
    project.fx.bokeh.enabled,
    (c) => (project!.fx.bokeh.enabled = c),
    tr.fxBokehOpacity,
    project.fx.bokeh.opacity,
    1.0,
    (v) => (project!.fx.bokeh.opacity = v)
  );
  addFxRow(
    tr.fxParticlesShort,
    project.fx.particles.enabled,
    (c) => (project!.fx.particles.enabled = c),
    tr.fxParticlesOpacity,
    project.fx.particles.opacity,
    1.4,
    (v) => (project!.fx.particles.opacity = v)
  );
  addFxRow(
    tr.fxGlintShort,
    project.fx.glint.enabled,
    (c) => (project!.fx.glint.enabled = c),
    tr.fxGlintOpacity,
    project.fx.glint.opacity,
    1.2,
    (v) => (project!.fx.glint.opacity = v)
  );
  elTabControls.appendChild(fxCard);

  // --- Card 3: Context-Aware Selected Layer (Zero dead/non-working controls!) ---
  const layer = getSelectedLayer();
  if (!layer) return;

  const layerCard = document.createElement('div');
  layerCard.className = 'section-card';
  layerCard.innerHTML = `<div class="section-title"><span>${tr.layerQuickTitle}</span></div>`;

  const layerTitle = document.createElement('div');
  layerTitle.className = 'layer-name';
  layerTitle.style.marginBottom = '2px';
  layerTitle.textContent = getLayerLabel(layer);
  layerCard.appendChild(layerTitle);

  layerCard.appendChild(
    makeToggle(tr.layerVisible, layer.visible, (c) => {
      layer.visible = c;
      renderLayerList();
    })
  );
  layerCard.appendChild(
    makeSlider(tr.opacity, layer.opacity, 0, 1, 0.02, (v) => `${Math.round(v * 100)}%`, (v) => {
      layer.opacity = v;
    })
  );

  const swayMode = layer.sway.mode || 'linear';
  if (layer.pulse) {
    layerCard.appendChild(
      makeToggle(tr.pulseEnable, layer.pulse.enabled, (c) => {
        layer.pulse!.enabled = c;
        renderLayerList();
        renderMinimalControls();
      })
    );
    if (layer.pulse.enabled) {
      layerCard.appendChild(
        makeSlider(tr.pulseIntensity, layer.pulse.maxOpacity, 0.2, 1.0, 0.05, (v) => `${Math.round(v * 100)}%`, (v) => {
          layer.pulse!.maxOpacity = v;
        })
      );
    }
  } else if (layer.role === 'blink' && layer.blink) {
    layerCard.appendChild(
      makeToggle(tr.doubleBlink, layer.blink.doubleBlink, (c) => {
        layer.blink!.doubleBlink = c;
      })
    );
  } else if (swayMode !== 'rigid' && layer.role !== 'background') {
    layerCard.appendChild(
      makeToggle(tr.swayEnable, layer.sway.enabled, (c) => {
        layer.sway.enabled = c;
        renderLayerList();
        renderMinimalControls();
      })
    );
    if (layer.sway.enabled) {
      layerCard.appendChild(
        makeSlider(tr.swayAmplitude, layer.sway.amplitude, 0, 0.04, 0.001, (v) => `${(v * 1000).toFixed(0)}`, (v) => {
          layer.sway.amplitude = v;
          renderLayerList();
        })
      );
      layerCard.appendChild(
        makeSlider(tr.waveFreq, layer.sway.waveFreq, 0.5, 5.0, 0.1, (v) => v.toFixed(1), (v) => {
          layer.sway.waveFreq = v;
        })
      );
    }
  } else if (layer.role !== 'background') {
    const note = document.createElement('div');
    note.className = 'muted-note';
    note.textContent = tr.rigidLayerNote;
    layerCard.appendChild(note);
  }

  elTabControls.appendChild(layerCard);
}

// =========================================================================
// Right Sidebar Tab 2: Clean Export & Project Card
// =========================================================================
function renderExportTab(): void {
  const tr = t();
  elTabExport.innerHTML = '';
  if (!project) return;

  const displayName = getLocalizedProjectName(currentProjectSlug, project.name);

  const projCard = document.createElement('div');
  projCard.className = 'section-card';
  projCard.innerHTML = `
    <div class="section-title"><span>${tr.projectCardTitle}</span></div>
    <div class="ctrl-label"><span>${tr.projectNameLabel}</span><strong>${displayName}</strong></div>
    <div class="ctrl-label"><span>${tr.projectResolution}</span><strong>${project.width} × ${project.height}</strong></div>
    <div class="ctrl-label"><span>${tr.layerCountLabel}</span><strong>${project.layers.length}</strong></div>
  `;

  const rowSave = document.createElement('div');
  rowSave.className = 'btn-row';
  const btnSave = document.createElement('button');
  btnSave.className = 'btn';
  btnSave.textContent = tr.saveJsonBtn;
  btnSave.onclick = () => downloadProjectJson(project, project!.name);

  const lblLoad = document.createElement('label');
  lblLoad.className = 'btn';
  lblLoad.style.textAlign = 'center';
  lblLoad.textContent = tr.loadJsonBtn;
  const inpLoad = document.createElement('input');
  inpLoad.type = 'file';
  inpLoad.accept = 'application/json';
  inpLoad.hidden = true;
  inpLoad.onchange = async () => {
    const file = inpLoad.files?.[0];
    if (!file) return;
    const parsed = JSON.parse(await file.text()) as StillProject;
    await loadStillProject(parsed, currentBasePath);
  };
  lblLoad.appendChild(inpLoad);
  rowSave.append(btnSave, lblLoad);
  projCard.appendChild(rowSave);
  elTabExport.appendChild(projCard);

  const expCard = document.createElement('div');
  expCard.className = 'section-card';
  expCard.innerHTML = `<div class="section-title"><span>${tr.exportCardTitle}</span></div>`;

  const btnWebm = document.createElement('button');
  btnWebm.className = 'btn btn-export btn-block';
  btnWebm.textContent = tr.exportWebmBtn;
  btnWebm.onclick = () => startExport(false);

  const btnPng = document.createElement('button');
  btnPng.className = 'btn btn-block';
  btnPng.textContent = tr.exportPngBtn;
  btnPng.onclick = () =>
    exportSnapshotPng(glCanvas, project!.name, {
      mode: currentBackdrop,
      customImage: customBackdropImg,
    });

  expCard.append(btnWebm, btnPng);
  elTabExport.appendChild(expCard);
}

// =========================================================================
// Video Export & Layer Peel Inspection
// =========================================================================
async function startExport(includeEntrance: boolean): Promise<void> {
  if (isExporting || !project) return;
  const tr = t();
  isExporting = true;
  elExportHud.classList.remove('hidden');
  elExportStatus.textContent = tr.exportPreparing;
  try {
    await exportLoopWebM(engine, glCanvas, {
      includeEntrance,
      playbackSpeed,
      backdrop: {
        mode: currentBackdrop,
        customImage: customBackdropImg,
      },
      formatProgress: (pct, frame, total) => t().exportRecording(pct, frame, total),
      onProgress: (m) => {
        elExportStatus.textContent = m;
      },
    });
  } finally {
    isExporting = false;
    elExportHud.classList.add('hidden');
  }
}

function toggleLayerPeelDemo(): void {
  if (!project) return;
  if (peelTimer !== null) {
    clearInterval(peelTimer);
    peelTimer = null;
    project.layers.forEach((l) => (l.visible = true));
    elPeelHud.classList.add('hidden');
    renderLayerList();
    return;
  }

  const order = [...project.layers].reverse();
  let step = 0;
  elPeelHud.classList.remove('hidden');
  elPeelCounter.textContent = `LAYERS ${order.length} / ${order.length}`;
  elPeelCurrent.textContent = t().peelStartMsg;

  peelTimer = window.setInterval(() => {
    if (!project) return;
    const tr = t();
    if (step < order.length) {
      const target = order[step];
      target.visible = false;
      const visCount = project.layers.filter((l) => l.visible).length;
      elPeelCounter.textContent = `LAYERS ${visCount} / ${order.length}`;
      elPeelCurrent.textContent = `${tr.peelHiding} ${getLayerLabel(target)}`;
      renderLayerList();
      step++;
    } else if (step < order.length * 2) {
      const restoreIdx = order.length * 2 - 1 - step;
      const target = order[restoreIdx];
      target.visible = true;
      const visCount = project.layers.filter((l) => l.visible).length;
      elPeelCounter.textContent = `LAYERS ${visCount} / ${order.length}`;
      elPeelCurrent.textContent = `${tr.peelRestoring} ${getLayerLabel(target)}`;
      renderLayerList();
      step++;
    } else {
      toggleLayerPeelDemo();
    }
  }, 500);
}

// =========================================================================
// Backdrop Switcher & Project Loader
// =========================================================================
function applyBackdrop(mode: BackdropMode, customUrl?: string): void {
  if (mode === 'scene' && !project?.layers.some((l) => l.role === 'background')) mode = 'checker';
  currentBackdrop = mode;
  if (customUrl) {
    if (customBackdropUrl) URL.revokeObjectURL(customBackdropUrl);
    customBackdropUrl = customUrl;
    const img = new Image();
    img.src = customUrl;
    customBackdropImg = img;
  }

  const hasBuiltInBg = !!project?.layers.some((l) => l.role === 'background');
  stageInner.classList.remove('bg-scene', 'bg-checker', 'bg-white', 'bg-black', 'bg-custom');
  stageInner.style.backgroundImage = '';

  if (mode === 'custom' && customBackdropUrl) {
    stageInner.classList.add('bg-custom');
    stageInner.style.backgroundImage = `url("${customBackdropUrl}")`;
  } else {
    stageInner.classList.add(`bg-${mode === 'custom' ? 'checker' : mode}`);
  }

  const showBuiltInScene = hasBuiltInBg && mode === 'scene';
  engine.whiteBackground = mode === 'white';
  engine.transparentCanvas = !showBuiltInScene && mode !== 'white';

  if (project && hasBuiltInBg) {
    for (const layer of project.layers) {
      if (layer.role === 'background') {
        layer.visible = showBuiltInScene;
      }
    }
    renderLayerList();
  }
  applyStaticTranslations();
}

async function loadStillProject(proj: StillProject, basePath: string): Promise<void> {
  project = proj;
  engine.windScale = proj.defaults?.windScale ?? 1.0;
  engine.chestScale = proj.defaults?.chestScale ?? 1.0;
  engine.parallaxInteractive = false;
  playbackSpeed = 1.0;
  await engine.loadProject(proj, basePath);
  selectedLayerId = proj.layers.find((l) => l.role === 'hair_back')?.id || proj.layers[0]?.id || null;
  resetViewportZoom();
  refreshAllUI();
}

async function loadProjectBySlug(slug: string): Promise<void> {
  currentProjectSlug = slug;
  currentBasePath = `./projects/${slug}`;
  const res = await fetch(`${currentBasePath}/project.json?t=${Date.now()}`);
  if (!res.ok) {
    throw new Error(t().errProjectNotFound(currentBasePath));
  }
  const proj = (await res.json()) as StillProject;
  await loadStillProject(proj, currentBasePath);
  const hasBuiltInBg = proj.layers.some((l) => l.role === 'background');
  // 默认：有专属背景用专属背景，没有就用透明棋盘
  applyBackdrop(hasBuiltInBg ? 'scene' : 'checker');
}

// =========================================================================
// Event Bindings
// =========================================================================
document.querySelectorAll<HTMLButtonElement>('#lang-switch .lang-btn').forEach((btn) => {
  btn.onclick = () => {
    const lang = btn.dataset.lang as Lang | undefined;
    if (lang && lang !== getLang()) {
      setLang(lang);
      refreshAllUI();
    }
  };
});

document.querySelectorAll<HTMLButtonElement>('.tab-btn').forEach((btn) => {
  btn.onclick = () => {
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.tab-pane').forEach((p) => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(`tab-${btn.dataset.tab}`)?.classList.add('active');
  };
});

elPlay.onclick = () => {
  isPlaying = !isPlaying;
  elPlay.textContent = isPlaying ? '⏸' : '▶';
};

elSlider.oninput = () => {
  phase = parseInt(elSlider.value, 10) / 1000;
};

const setCompare = (on: boolean) => {
  engine.compareStatic = on;
  elCompareHud.classList.toggle('hidden', !on);
  elCompare.classList.toggle('btn-accent', on);
};
elCompare.addEventListener('pointerdown', () => setCompare(true));
window.addEventListener('pointerup', () => setCompare(false));

btnPeel.onclick = () => toggleLayerPeelDemo();
btnExportQuick.onclick = () => startExport(false);

btnResetParams.onclick = async () => {
  setCompare(false);
  if (peelTimer !== null) toggleLayerPeelDemo();
  await loadProjectBySlug(currentProjectSlug);
  btnResetParams.textContent = t().resetDoneBtn;
  setTimeout(() => {
    btnResetParams.textContent = t().resetBtn;
  }, 1200);
};

// Dropdown Character Switcher
elCharSelect.onchange = () => {
  const slug = elCharSelect.value;
  if (slug && slug !== currentProjectSlug) {
    if (peelTimer !== null) toggleLayerPeelDemo();
    loadProjectBySlug(slug).catch((err) => alert(t().errLoadFailed(err.message)));
  }
};

document.querySelectorAll<HTMLButtonElement>('#bg-switch .bg-chip[data-bg]').forEach((btn) => {
  btn.onclick = () => {
    const mode = btn.dataset.bg as BackdropMode | undefined;
    if (mode) applyBackdrop(mode);
  };
});

const inpCustomBg = document.getElementById('input-custom-bg') as HTMLInputElement;
inpCustomBg.onchange = () => {
  const file = inpCustomBg.files?.[0];
  if (!file) return;
  const url = URL.createObjectURL(file);
  applyBackdrop('custom', url);
  inpCustomBg.value = '';
};

const inpAddPng = document.getElementById('input-add-png') as HTMLInputElement;
inpAddPng.onchange = async () => {
  const file = inpAddPng.files?.[0];
  if (!file || !project) return;
  const url = URL.createObjectURL(file);
  const id = `custom_${Date.now()}`;
  const newLayer: LayerConfig = {
    id,
    label: file.name.replace(/\.[^.]+$/, ''),
    role: 'custom',
    image: url,
    visible: true,
    opacity: 1,
    blendMode: 'normal',
    zDepth: 0.25,
    meshDivX: 20,
    meshDivY: 20,
    bbox: [0, 0, 1, 1],
    pin: { x0: 0.5, y0: 0.35, x1: 0.5, y1: 0.55 },
    sway: {
      enabled: true,
      amplitude: 0.012,
      waveFreq: 2.4,
      irregularity: 0.3,
      directionDeg: 10,
      fixedRadius: 0.05,
      influenceRadius: 0.3,
      phaseOffset: 0,
      periodMult: 1,
      pendulumDeg: 1.5,
    },
    motion: {
      breathEnabled: false,
      breathScale: 0,
      breathLiftY: 0,
      breathPeriodMult: 1,
      floatEnabled: false,
      floatAmpX: 0,
      floatAmpY: 0,
      floatPeriodMult: 1,
      floatPhaseOffset: 0,
    },
  };
  await engine.addCustomLayer(newLayer, url);
  selectedLayerId = id;
  renderLayerList();
  renderMinimalControls();
  inpAddPng.value = '';
};

// Minimalist Keyboard Shortcuts
window.addEventListener('keydown', (e) => {
  if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) {
    return;
  }
  if (e.code === 'Space') {
    e.preventDefault();
    elPlay.click();
  } else if (e.key === 'c' || e.key === 'C') {
    setCompare(true);
  } else if (e.key === '+' || e.key === '=') {
    setViewportZoom(viewZoom * 1.2);
  } else if (e.key === '-') {
    setViewportZoom(viewZoom / 1.2);
  } else if (e.key === '0') {
    resetViewportZoom();
  } else if (e.key === 'f' || e.key === 'F') {
    toggleImmersive();
  } else if (e.key === 'Escape' && isImmersive) {
    toggleImmersive(false);
  }
});
window.addEventListener('keyup', (e) => {
  if (e.key === 'c' || e.key === 'C') setCompare(false);
});

// =========================================================================
// Main 60fps Loop
// =========================================================================
function tick(now: number): void {
  const dt = Math.min(0.1, (now - lastTs) / 1000);
  lastTs = now;
  if (dt > 0.0001) {
    fpsSmooth = fpsSmooth * 0.9 + (1 / dt) * 0.1;
    elFps.textContent = `${Math.round(fpsSmooth)} FPS`;
  }

  if (project && !isExporting) {
    if (isPlaying) {
      phase = (phase + (dt * playbackSpeed) / Math.max(0.5, project.loopDuration)) % 1;
      elSlider.value = String(Math.round(phase * 1000));
    }

    const curSec = phase * project.loopDuration;
    elReadout.textContent = `${curSec.toFixed(1)}s / ${project.loopDuration.toFixed(1)}s`;

    engine.render(phase);
  }

  requestAnimationFrame(tick);
}

// =========================================================================
// Boot
// =========================================================================
async function boot(): Promise<void> {
  applyStaticTranslations();
  const params = new URLSearchParams(window.location.search);
  const slug = params.get('project') || DEFAULT_PROJECT_SLUG;
  await loadProjectBySlug(slug);
  requestAnimationFrame(tick);
}

boot().catch((err) => {
  console.error(err);
  alert(t().errLoadFailed(err.message));
});
