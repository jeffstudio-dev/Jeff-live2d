import './styles.css';
import { LayerConfig, StillProject } from './types';
import { LuminaStillEngine } from './engine/webglEngine';
import { RIG_PRESETS, applyPresetToLayer } from './engine/presets';
import { StudioOverlay } from './ui/overlay';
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
const overlayCanvas = document.getElementById('overlay-canvas') as HTMLCanvasElement;

const engine = new LuminaStillEngine(glCanvas);
let project: StillProject | null = null;
let selectedLayerId: string | null = null;

let isPlaying = true;
let phase = 0;
let lastTs = performance.now();
let fpsSmooth = 60;
let isExporting = false;
let peelTimer: number | null = null;

const elPlay = document.getElementById('btn-play') as HTMLButtonElement;
const elSlider = document.getElementById('phase-slider') as HTMLInputElement;
const elReadout = document.getElementById('phase-readout') as HTMLElement;
const elFps = document.getElementById('fps-badge') as HTMLElement;
const elLayerList = document.getElementById('layer-list') as HTMLElement;
const elLayerCount = document.getElementById('layer-count') as HTMLElement;
const elFxQuick = document.getElementById('fx-quick-list') as HTMLElement;
const elTabRig = document.getElementById('tab-rig') as HTMLElement;
const elTabFx = document.getElementById('tab-fx') as HTMLElement;
const elTabProject = document.getElementById('tab-project') as HTMLElement;

const elWeightBanner = document.getElementById('weight-banner') as HTMLElement;
const elPeelHud = document.getElementById('peel-hud') as HTMLElement;
const elPeelCounter = document.getElementById('peel-counter') as HTMLElement;
const elPeelCurrent = document.getElementById('peel-current') as HTMLElement;
const elCompareHud = document.getElementById('compare-hud') as HTMLElement;
const elExportHud = document.getElementById('export-hud') as HTMLElement;
const elExportStatus = document.getElementById('export-status') as HTMLElement;

const elCompare = document.getElementById('btn-compare') as HTMLButtonElement;
const btnPeel = document.getElementById('btn-peel') as HTMLButtonElement;
const btnEntrance = document.getElementById('btn-entrance') as HTMLButtonElement;
const btnGizmo = document.getElementById('btn-gizmo') as HTMLButtonElement;
const btnMesh = document.getElementById('btn-mesh') as HTMLButtonElement;
const btnParallax = document.getElementById('btn-parallax') as HTMLButtonElement;
const btnResetParams = document.getElementById('btn-reset-params') as HTMLButtonElement;
const btnExportQuick = document.getElementById('btn-export-quick') as HTMLButtonElement;
const btnExitWeight = document.getElementById('btn-exit-weight') as HTMLButtonElement;
const stageInner = document.getElementById('stage-inner') as HTMLElement;

type BackdropMode = 'checker' | 'ocean' | 'sunset' | 'dark' | 'white' | 'custom';
let currentBackdrop: BackdropMode = 'checker';
let customBackdropUrl: string | null = null;

const getSelectedLayer = (): LayerConfig | null => {
  if (!project || !selectedLayerId) return null;
  return project.layers.find((l) => l.id === selectedLayerId) || null;
};

const getLayerLabel = (layer: LayerConfig): string => getLocalizedLayerLabel(layer.id, layer.label);

const overlay = new StudioOverlay(overlayCanvas, {
  getSelectedLayer,
  getLayerDisplayName: getLayerLabel,
  onPinChanged: (layer) => {
    if (!layer.customWeights) {
      engine.recomputeWeightsFromPin(layer);
    }
  },
  onPaintAt: (layer, nx, ny, mode) => {
    engine.paintWeight(layer, nx, ny, overlay.brush.radius, overlay.brush.strength, mode);
  },
  onMouseParallax: (nx, ny) => {
    engine.mouseParallax.x = nx;
    engine.mouseParallax.y = ny;
  },
});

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
  btnEntrance.textContent = tr.entranceBtn;
  btnEntrance.title = tr.entranceTitle;
  btnGizmo.textContent = tr.gizmoBtn;
  btnGizmo.title = tr.gizmoTitle;
  btnMesh.textContent = tr.meshBtn;
  btnMesh.title = tr.meshTitle;
  btnParallax.textContent = tr.parallaxBtn;
  btnParallax.title = tr.parallaxTitle;
  btnResetParams.textContent = tr.resetBtn;
  btnResetParams.title = tr.resetTitle;
  btnExportQuick.textContent = tr.exportQuickBtn;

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

  const elLayerStackLbl = document.getElementById('layer-stack-label');
  if (elLayerStackLbl) elLayerStackLbl.textContent = tr.layerStackTitle;
  const lblAddPng = document.getElementById('lbl-add-png');
  if (lblAddPng) lblAddPng.title = tr.addPngTitle;
  const addPngText = document.getElementById('add-png-text');
  if (addPngText) addPngText.textContent = tr.addPngBtn;
  const gpuFxTitle = document.getElementById('gpu-fx-title');
  if (gpuFxTitle) gpuFxTitle.textContent = tr.gpuFxTitle;

  const charSwitcherLbl = document.getElementById('char-switcher-label');
  if (charSwitcherLbl) charSwitcherLbl.textContent = tr.charSwitcherLabel;
  document.querySelectorAll<HTMLButtonElement>('#char-switch .char-btn').forEach((btn) => {
    const slug = btn.dataset.project;
    if (slug === 'summer-siren') btn.textContent = tr.charSummerBtn;
    else if (slug === 'astral-cantor-v2') btn.textContent = tr.charCantatrixBtn;
    btn.classList.toggle('active', slug === currentProjectSlug);
  });

  const hasBuiltInBg = !!project?.layers.some((l) => l.role === 'background');
  const bgTitle = document.getElementById('bg-bar-title');
  if (bgTitle) bgTitle.textContent = tr.bgBarTitle;
  document.querySelectorAll<HTMLButtonElement>('#bg-switch .bg-chip[data-bg]').forEach((btn) => {
    const bg = btn.dataset.bg as BackdropMode;
    if (bg === 'checker') btn.textContent = hasBuiltInBg ? tr.bgScene : tr.bgChecker;
    else if (bg === 'ocean') btn.textContent = tr.bgOcean;
    else if (bg === 'sunset') btn.textContent = tr.bgSunset;
    else if (bg === 'dark') btn.textContent = tr.bgDark;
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

  const weightBannerText = document.getElementById('weight-banner-text');
  if (weightBannerText) weightBannerText.textContent = tr.weightBannerText;
  btnExitWeight.textContent = tr.weightBannerDone;

  const peelStep = document.getElementById('peel-step');
  if (peelStep) peelStep.textContent = tr.peelStepTitle;
  if (peelTimer === null) {
    elPeelCurrent.textContent = tr.peelAllShown;
  }
  elCompareHud.textContent = tr.compareHudText;
  if (!isExporting) {
    elExportStatus.textContent = tr.exportPreparing;
  }

  const stageFooter = document.getElementById('stage-footer-text');
  if (stageFooter) stageFooter.innerHTML = tr.stageFooterHtml;

  const tabBtnRig = document.getElementById('tab-btn-rig');
  const tabBtnFx = document.getElementById('tab-btn-fx');
  const tabBtnProj = document.getElementById('tab-btn-project');
  if (tabBtnRig) tabBtnRig.textContent = tr.tabRig;
  if (tabBtnFx) tabBtnFx.textContent = tr.tabFx;
  if (tabBtnProj) tabBtnProj.textContent = tr.tabProject;
}

function refreshAllUI(): void {
  applyStaticTranslations();
  renderLayerList();
  renderFxQuickList();
  renderRigInspector();
  renderFxInspector();
  renderProjectInspector();
}

function setWeightPaintMode(active: boolean): void {
  const layer = getSelectedLayer();
  if (active && (!layer || layer.role === 'background')) {
    return;
  }
  overlay.brush.active = active;
  engine.showWeightForLayerId = active && layer ? layer.id : null;
  elWeightBanner.classList.toggle('hidden', !active);
  renderRigInspector();
}

function renderLayerList(): void {
  if (!project) return;
  const tr = t();
  elLayerCount.textContent = `(${project.layers.length})`;
  elLayerList.innerHTML = '';

  // Display top-most foreground layer at the top (reverse order)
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
    };

    const statusText =
      layer.role === 'blink'
        ? tr.metaBlink
        : layer.sway.enabled
          ? `${tr.metaAmp} ${(layer.sway.amplitude * 1000).toFixed(0)}`
          : layer.motion.breathEnabled
            ? tr.metaBreath
            : tr.metaStatic;

    const info = document.createElement('div');
    info.className = 'layer-info';
    info.innerHTML = `
      <div class="layer-name">${getLayerLabel(layer)}</div>
      <div class="layer-meta">
        <span>Z: ${layer.zDepth.toFixed(2)}</span>
        <span>${statusText}</span>
        ${layer.customWeights ? `<span style="color:#2ce68a">${tr.metaPainted}</span>` : ''}
      </div>
    `;

    const orderBtns = document.createElement('div');
    orderBtns.className = 'layer-order-btns';
    const upBtn = document.createElement('button');
    upBtn.textContent = '▲';
    upBtn.title = tr.moveLayerUpTitle;
    upBtn.onclick = (e) => {
      e.stopPropagation();
      moveLayer(layer.id, +1);
    };
    const dnBtn = document.createElement('button');
    dnBtn.textContent = '▼';
    dnBtn.title = tr.moveLayerDownTitle;
    dnBtn.onclick = (e) => {
      e.stopPropagation();
      moveLayer(layer.id, -1);
    };
    orderBtns.append(upBtn, dnBtn);

    item.append(eye, info, orderBtns);
    item.onclick = () => {
      selectedLayerId = layer.id;
      if (overlay.brush.active) {
        engine.showWeightForLayerId = layer.role === 'background' ? null : layer.id;
      }
      renderLayerList();
      renderRigInspector();
    };
    elLayerList.appendChild(item);
  }
}

function moveLayer(id: string, delta: number): void {
  if (!project) return;
  const idx = project.layers.findIndex((l) => l.id === id);
  const target = idx + delta;
  if (idx < 0 || target < 0 || target >= project.layers.length) return;
  const [removed] = project.layers.splice(idx, 1);
  project.layers.splice(target, 0, removed);
  renderLayerList();
}

function renderFxQuickList(): void {
  if (!project) return;
  const tr = t();
  const items: Array<{ key: keyof StillProject['fx']; label: string }> = [
    { key: 'godrays', label: tr.fxGodraysShort },
    { key: 'bokeh', label: tr.fxBokehShort },
    { key: 'particles', label: tr.fxParticlesShort },
    { key: 'glint', label: tr.fxGlintShort },
  ];
  elFxQuick.innerHTML = '';
  for (const it of items) {
    const on = project.fx[it.key].enabled;
    const btn = document.createElement('button');
    btn.className = `fx-chip${on ? ' on' : ''}`;
    btn.innerHTML = `<span>${it.label}</span><span>${on ? 'ON' : 'OFF'}</span>`;
    btn.onclick = () => {
      project!.fx[it.key].enabled = !project!.fx[it.key].enabled;
      renderFxQuickList();
      renderFxInspector();
    };
    elFxQuick.appendChild(btn);
  }
}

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

function renderRigInspector(): void {
  const tr = t();
  elTabRig.innerHTML = '';
  const layer = getSelectedLayer();
  if (!layer) {
    elTabRig.innerHTML = `<div class="info-box">${tr.selectLayerHint}</div>`;
    return;
  }

  // 1. Presets card
  const presetCard = document.createElement('div');
  presetCard.className = 'section-card';
  presetCard.innerHTML = `<div class="section-title"><span>${tr.currentPartPrefix} ${getLayerLabel(layer)}</span></div>`;
  const pGrid = document.createElement('div');
  pGrid.className = 'preset-grid';
  for (const p of RIG_PRESETS) {
    const pill = document.createElement('button');
    pill.className = 'preset-pill';
    pill.textContent = tr.presets[p.id] || p.label;
    pill.onclick = () => {
      applyPresetToLayer(layer, p.id);
      if (!layer.customWeights) engine.recomputeWeightsFromPin(layer);
      renderLayerList();
      renderRigInspector();
    };
    pGrid.appendChild(pill);
  }
  presetCard.appendChild(pGrid);
  elTabRig.appendChild(presetCard);

  // 2. Weight Painting Card
  if (layer.role !== 'background') {
    const wCard = document.createElement('div');
    wCard.className = 'section-card';
    wCard.innerHTML = `<div class="section-title"><span>${tr.weightCardTitle}</span></div>`;

    const paintToggleBtn = document.createElement('button');
    paintToggleBtn.className = `btn btn-block btn-green${overlay.brush.active ? ' active' : ''}`;
    paintToggleBtn.textContent = overlay.brush.active ? tr.weightToggleActive : tr.weightToggleInactive;
    paintToggleBtn.onclick = () => setWeightPaintMode(!overlay.brush.active);
    wCard.appendChild(paintToggleBtn);

    const modeRow = document.createElement('div');
    modeRow.className = 'btn-row';
    const bPaint = document.createElement('button');
    bPaint.className = `btn btn-mini${overlay.brush.mode === 'paint' ? ' btn-primary' : ''}`;
    bPaint.textContent = tr.brushPaint;
    bPaint.onclick = () => {
      overlay.brush.mode = 'paint';
      if (!overlay.brush.active) setWeightPaintMode(true);
      else renderRigInspector();
    };
    const bErase = document.createElement('button');
    bErase.className = `btn btn-mini${overlay.brush.mode === 'erase' ? ' btn-primary' : ''}`;
    bErase.textContent = tr.brushErase;
    bErase.onclick = () => {
      overlay.brush.mode = 'erase';
      if (!overlay.brush.active) setWeightPaintMode(true);
      else renderRigInspector();
    };
    const bReset = document.createElement('button');
    bReset.className = 'btn btn-mini';
    bReset.textContent = tr.brushResetPin;
    bReset.onclick = () => {
      engine.recomputeWeightsFromPin(layer);
      renderLayerList();
    };
    modeRow.append(bPaint, bErase, bReset);
    wCard.appendChild(modeRow);

    wCard.appendChild(
      makeSlider(tr.brushRadius, overlay.brush.radius, 0.02, 0.2, 0.005, (v) => `${Math.round(v * 100)}%`, (v) => {
        overlay.brush.radius = v;
      })
    );
    wCard.appendChild(
      makeSlider(tr.brushStrength, overlay.brush.strength, 0.1, 1.0, 0.05, (v) => `${Math.round(v * 100)}%`, (v) => {
        overlay.brush.strength = v;
      })
    );
    elTabRig.appendChild(wCard);
  }

  // 3. Spine Mesh Sway Card
  const swayCard = document.createElement('div');
  swayCard.className = 'section-card';
  swayCard.innerHTML = `<div class="section-title"><span>${tr.swayCardTitle}</span></div>`;
  swayCard.appendChild(
    makeToggle(tr.swayEnable, layer.sway.enabled, (c) => {
      layer.sway.enabled = c;
      renderLayerList();
    })
  );

  // Sway mode switcher (strand_flow / linear / rigid)
  const swayModeRow = document.createElement('div');
  swayModeRow.className = 'btn-row';
  const modes: Array<{ id: 'strand_flow' | 'linear' | 'rigid'; label: string }> = [
    { id: 'strand_flow', label: tr.modeStrandFlow },
    { id: 'linear', label: tr.modeLinear },
    { id: 'rigid', label: tr.modeRigid },
  ];
  const curMode = layer.sway.mode || 'linear';
  for (const m of modes) {
    const mb = document.createElement('button');
    mb.className = `btn btn-mini${curMode === m.id ? ' btn-primary' : ''}`;
    mb.textContent = m.label;
    mb.onclick = () => {
      layer.sway.mode = m.id;
      renderRigInspector();
    };
    swayModeRow.appendChild(mb);
  }
  swayCard.appendChild(swayModeRow);

  if (curMode === 'strand_flow') {
    swayCard.appendChild(
      makeSlider(tr.strandSpread, layer.sway.strandSpread ?? 1.35, 0, 3.0, 0.05, (v) => v.toFixed(2), (v) => {
        layer.sway.strandSpread = v;
      })
    );
  }
  swayCard.appendChild(
    makeSlider(tr.swayAmplitude, layer.sway.amplitude, 0, 0.05, 0.001, (v) => `${(v * 1000).toFixed(0)}`, (v) => {
      layer.sway.amplitude = v;
    })
  );
  swayCard.appendChild(
    makeSlider(tr.waveFreq, layer.sway.waveFreq, 0.2, 7.0, 0.1, (v) => v.toFixed(1), (v) => {
      layer.sway.waveFreq = v;
    })
  );
  swayCard.appendChild(
    makeSlider(tr.irregularity, layer.sway.irregularity, 0, 1.0, 0.05, (v) => `${Math.round(v * 100)}%`, (v) => {
      layer.sway.irregularity = v;
    })
  );
  swayCard.appendChild(
    makeSlider(tr.directionDeg, layer.sway.directionDeg, -180, 180, 2, (v) => `${Math.round(v)}°`, (v) => {
      layer.sway.directionDeg = v;
    })
  );
  swayCard.appendChild(
    makeSlider(tr.pendulumDeg, layer.sway.pendulumDeg, -8, 8, 0.1, (v) => `${v.toFixed(1)}°`, (v) => {
      layer.sway.pendulumDeg = v;
    })
  );
  swayCard.appendChild(
    makeSlider(tr.fixedRadius, layer.sway.fixedRadius, 0, 0.25, 0.005, (v) => `${Math.round(v * 100)}%`, (v) => {
      layer.sway.fixedRadius = v;
      if (!layer.customWeights) engine.recomputeWeightsFromPin(layer);
    })
  );
  swayCard.appendChild(
    makeSlider(tr.influenceRadius, layer.sway.influenceRadius, 0.05, 0.65, 0.01, (v) => `${Math.round(v * 100)}%`, (v) => {
      layer.sway.influenceRadius = v;
      if (!layer.customWeights) engine.recomputeWeightsFromPin(layer);
    })
  );
  swayCard.appendChild(
    makeSlider(tr.phaseOffset, layer.sway.phaseOffset, 0, 1.0, 0.02, (v) => `${Math.round(v * 100)}%`, (v) => {
      layer.sway.phaseOffset = v;
    })
  );
  swayCard.appendChild(
    makeSlider(tr.periodMult, layer.sway.periodMult, 1, 4, 1, (v) => `${Math.round(v)}x`, (v) => {
      layer.sway.periodMult = Math.round(v);
    })
  );
  swayCard.appendChild(
    makeSlider(tr.meshDensity, layer.meshDivX, 4, 48, 2, (v) => `${v}×${v}`, (v) => {
      layer.meshDivX = v;
      layer.meshDivY = v;
      engine.rebuildLayerMesh(layer, false);
    })
  );
  elTabRig.appendChild(swayCard);

  // 4. Breath, Float, Depth & Blink Card
  const motCard = document.createElement('div');
  motCard.className = 'section-card';
  motCard.innerHTML = `<div class="section-title"><span>${tr.motionCardTitle}</span></div>`;
  motCard.appendChild(
    makeSlider(tr.opacity, layer.opacity, 0, 1, 0.02, (v) => `${Math.round(v * 100)}%`, (v) => {
      layer.opacity = v;
    })
  );
  motCard.appendChild(
    makeSlider(tr.zDepth, layer.zDepth, -0.5, 0.8, 0.02, (v) => v.toFixed(2), (v) => {
      layer.zDepth = v;
      renderLayerList();
    })
  );
  motCard.appendChild(
    makeToggle(tr.breathEnable, layer.motion.breathEnabled, (c) => {
      layer.motion.breathEnabled = c;
    })
  );
  motCard.appendChild(
    makeSlider(tr.breathScale, layer.motion.breathScale, 0, 0.025, 0.0005, (v) => `${(v * 100).toFixed(2)}%`, (v) => {
      layer.motion.breathScale = v;
    })
  );
  motCard.appendChild(
    makeToggle(tr.floatEnable, layer.motion.floatEnabled, (c) => {
      layer.motion.floatEnabled = c;
    })
  );
  motCard.appendChild(
    makeSlider(tr.floatAmpY, layer.motion.floatAmpY, 0, 0.02, 0.0005, (v) => `${(v * 1000).toFixed(1)}`, (v) => {
      layer.motion.floatAmpY = v;
    })
  );

  if (layer.chestBounce) {
    const syncChest = (mutator: (cb: NonNullable<LayerConfig['chestBounce']>) => void) => {
      if (!project) return;
      for (const l of project.layers) {
        if (l.chestBounce) mutator(l.chestBounce);
      }
    };
    const cbCard = document.createElement('div');
    cbCard.className = 'section-card';
    cbCard.innerHTML = `<div class="section-title"><span>${tr.chestCardTitle}</span></div>`;
    cbCard.appendChild(
      makeToggle(tr.chestEnable, layer.chestBounce.enabled, (c) => {
        syncChest((cb) => (cb.enabled = c));
      })
    );
    cbCard.appendChild(
      makeSlider(tr.chestLift, layer.chestBounce.breathLift, 0, 0.02, 0.0005, (v) => `${(v * 1000).toFixed(1)}`, (v) => {
        syncChest((cb) => (cb.breathLift = v));
      })
    );
    cbCard.appendChild(
      makeSlider(tr.chestSwell, layer.chestBounce.breathSwell, 0, 0.14, 0.004, (v) => `${Math.round(v * 100)}%`, (v) => {
        syncChest((cb) => (cb.breathSwell = v));
      })
    );
    cbCard.appendChild(
      makeSlider(tr.chestJiggle, layer.chestBounce.jiggleAmp, 0, 0.016, 0.0005, (v) => `${(v * 1000).toFixed(1)}`, (v) => {
        syncChest((cb) => (cb.jiggleAmp = v));
      })
    );
    cbCard.appendChild(
      makeSlider(tr.chestPeriod, layer.chestBounce.periodMult, 1, 3, 1, (v) => `${v}x`, (v) => {
        syncChest((cb) => (cb.periodMult = Math.round(v)));
      })
    );
    elTabRig.appendChild(cbCard);
  }

  if (layer.role === 'blink' && layer.blink) {
    motCard.appendChild(
      makeToggle(tr.blinkEnable, layer.blink.enabled, (c) => {
        layer.blink!.enabled = c;
      })
    );
    motCard.appendChild(
      makeSlider(tr.blinksPerLoop, layer.blink.blinksPerLoop, 1, 4, 1, (v) => tr.blinksUnit(v), (v) => {
        layer.blink!.blinksPerLoop = v;
      })
    );
    motCard.appendChild(
      makeToggle(tr.doubleBlink, layer.blink.doubleBlink, (c) => {
        layer.blink!.doubleBlink = c;
      })
    );
  }
  elTabRig.appendChild(motCard);
}

function renderFxInspector(): void {
  const tr = t();
  elTabFx.innerHTML = '';
  if (!project) return;

  // FX Card
  const fxCard = document.createElement('div');
  fxCard.className = 'section-card';
  fxCard.innerHTML = `<div class="section-title"><span>${tr.fxCardTitle}</span></div>`;

  fxCard.appendChild(
    makeToggle(tr.fxGodrays, project.fx.godrays.enabled, (c) => {
      project!.fx.godrays.enabled = c;
      renderFxQuickList();
    })
  );
  fxCard.appendChild(
    makeSlider(tr.fxGodraysOpacity, project.fx.godrays.opacity, 0, 1, 0.02, (v) => `${Math.round(v * 100)}%`, (v) => {
      project!.fx.godrays.opacity = v;
    })
  );
  fxCard.appendChild(
    makeSlider(tr.fxGodraysAngle, project.fx.godrays.angle, -60, 60, 2, (v) => `${v}°`, (v) => {
      project!.fx.godrays.angle = v;
    })
  );

  fxCard.appendChild(
    makeToggle(tr.fxBokeh, project.fx.bokeh.enabled, (c) => {
      project!.fx.bokeh.enabled = c;
      renderFxQuickList();
    })
  );
  fxCard.appendChild(
    makeSlider(tr.fxBokehOpacity, project.fx.bokeh.opacity, 0, 1, 0.02, (v) => `${Math.round(v * 100)}%`, (v) => {
      project!.fx.bokeh.opacity = v;
    })
  );
  fxCard.appendChild(
    makeSlider(tr.fxBokehCount, project.fx.bokeh.count, 4, 40, 2, (v) => `${v}`, (v) => {
      project!.fx.bokeh.count = v;
    })
  );

  fxCard.appendChild(
    makeToggle(tr.fxParticles, project.fx.particles.enabled, (c) => {
      project!.fx.particles.enabled = c;
      renderFxQuickList();
    })
  );
  fxCard.appendChild(
    makeSlider(tr.fxParticlesOpacity, project.fx.particles.opacity, 0, 1.4, 0.05, (v) => `${Math.round(v * 100)}%`, (v) => {
      project!.fx.particles.opacity = v;
    })
  );
  fxCard.appendChild(
    makeSlider(tr.fxParticlesCount, project.fx.particles.count, 10, 80, 4, (v) => `${v}`, (v) => {
      project!.fx.particles.count = v;
    })
  );

  fxCard.appendChild(
    makeToggle(tr.fxGlint, project.fx.glint.enabled, (c) => {
      project!.fx.glint.enabled = c;
      renderFxQuickList();
    })
  );
  fxCard.appendChild(
    makeSlider(tr.fxGlintOpacity, project.fx.glint.opacity, 0, 1.2, 0.05, (v) => `${Math.round(v * 100)}%`, (v) => {
      project!.fx.glint.opacity = v;
    })
  );
  elTabFx.appendChild(fxCard);

  // Camera Card
  const camCard = document.createElement('div');
  camCard.className = 'section-card';
  camCard.innerHTML = `<div class="section-title"><span>${tr.cameraCardTitle}</span></div>`;
  camCard.appendChild(
    makeToggle(tr.cameraEnable, project.camera.enabled, (c) => {
      project!.camera.enabled = c;
    })
  );
  camCard.appendChild(
    makeSlider(tr.cameraPanX, project.camera.panX, 0, 45, 1, (v) => `${v}px`, (v) => {
      project!.camera.panX = v;
    })
  );
  camCard.appendChild(
    makeSlider(tr.cameraPanY, project.camera.panY, 0, 35, 1, (v) => `${v}px`, (v) => {
      project!.camera.panY = v;
    })
  );
  camCard.appendChild(
    makeSlider(tr.cameraZoom, project.camera.zoom, 0, 0.1, 0.002, (v) => `${(v * 100).toFixed(1)}%`, (v) => {
      project!.camera.zoom = v;
    })
  );
  camCard.appendChild(
    makeSlider(tr.cameraParallax, project.camera.parallax, 0, 2.5, 0.1, (v) => `${v.toFixed(1)}x`, (v) => {
      project!.camera.parallax = v;
    })
  );
  elTabFx.appendChild(camCard);

  // Entrance Card
  const entCard = document.createElement('div');
  entCard.className = 'section-card';
  entCard.innerHTML = `<div class="section-title"><span>${tr.entranceCardTitle}</span></div>`;
  entCard.appendChild(
    makeToggle(tr.entranceEnable, project.entrance.enabled, (c) => {
      project!.entrance.enabled = c;
    })
  );
  entCard.appendChild(
    makeSlider(tr.entranceDuration, project.entrance.duration, 0.8, 4.0, 0.1, (v) => `${v.toFixed(1)}s`, (v) => {
      project!.entrance.duration = v;
    })
  );
  entCard.appendChild(
    makeSlider(tr.entranceZoomFrom, project.entrance.zoomFrom, 1.0, 1.35, 0.01, (v) => `${v.toFixed(2)}x`, (v) => {
      project!.entrance.zoomFrom = v;
    })
  );
  entCard.appendChild(
    makeSlider(tr.entranceFlash, project.entrance.flashStrength, 0, 1.0, 0.05, (v) => `${Math.round(v * 100)}%`, (v) => {
      project!.entrance.flashStrength = v;
    })
  );
  const playEntBtn = document.createElement('button');
  playEntBtn.className = 'btn btn-accent btn-block';
  playEntBtn.textContent = tr.entrancePreviewBtn;
  playEntBtn.onclick = () => {
    engine.entranceElapsed = 0;
  };
  entCard.appendChild(playEntBtn);
  elTabFx.appendChild(entCard);
}

function renderProjectInspector(): void {
  const tr = t();
  elTabProject.innerHTML = '';
  if (!project) return;

  const displayName = getLocalizedProjectName(currentProjectSlug, project.name);

  const projCard = document.createElement('div');
  projCard.className = 'section-card';
  projCard.innerHTML = `
    <div class="section-title"><span>${tr.projectCardTitle}</span></div>
    <div class="ctrl-label"><span>${tr.projectNameLabel}</span><strong>${displayName}</strong></div>
    <div class="ctrl-label"><span>${tr.projectResolution}</span><strong>${project.width} × ${project.height}</strong></div>
  `;
  projCard.appendChild(
    makeSlider(tr.loopDuration, project.loopDuration, 3, 12, 0.5, (v) => tr.secondsUnit(v), (v) => {
      project!.loopDuration = v;
    })
  );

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
  elTabProject.appendChild(projCard);

  // Export Card
  const expCard = document.createElement('div');
  expCard.className = 'section-card';
  expCard.innerHTML = `<div class="section-title"><span>${tr.exportCardTitle}</span></div>`;

  let includeEnt = true;
  expCard.appendChild(
    makeToggle(tr.exportIncludeEntrance, includeEnt, (c) => {
      includeEnt = c;
    })
  );

  const btnWebm = document.createElement('button');
  btnWebm.className = 'btn btn-export btn-block';
  btnWebm.textContent = tr.exportWebmBtn;
  btnWebm.onclick = () => startExport(includeEnt);

  const btnPng = document.createElement('button');
  btnPng.className = 'btn btn-block';
  btnPng.textContent = tr.exportPngBtn;
  btnPng.onclick = () => exportSnapshotPng(glCanvas, project!.name);

  expCard.append(btnWebm, btnPng);
  elTabProject.appendChild(expCard);

  const tipCard = document.createElement('div');
  tipCard.className = 'info-box';
  tipCard.innerHTML = tr.skillTipHtml;
  elTabProject.appendChild(tipCard);
}

async function startExport(includeEntrance: boolean): Promise<void> {
  if (isExporting || !project) return;
  const tr = t();
  isExporting = true;
  elExportHud.classList.remove('hidden');
  elExportStatus.textContent = tr.exportPreparing;
  try {
    await exportLoopWebM(engine, glCanvas, {
      includeEntrance,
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

  // Sequentially peel layers off from foreground to background, then restore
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
      const rem = order.length - step - 1;
      elPeelCounter.textContent = `LAYERS ${rem} / ${order.length}`;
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
  }, 650);
}

async function loadStillProject(proj: StillProject, basePath: string): Promise<void> {
  project = proj;
  await engine.loadProject(proj, basePath);
  overlay.syncSize(proj.width, proj.height);
  selectedLayerId = proj.layers.find((l) => l.role === 'hair_back')?.id || proj.layers[0]?.id || null;
  refreshAllUI();
}

// Language Switcher Events
document.querySelectorAll<HTMLButtonElement>('#lang-switch .lang-btn').forEach((btn) => {
  btn.onclick = () => {
    const lang = btn.dataset.lang as Lang | undefined;
    if (lang && lang !== getLang()) {
      setLang(lang);
      refreshAllUI();
    }
  };
});

// Toolbar & Tab Events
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
btnEntrance.onclick = () => {
  engine.entranceElapsed = 0;
};

btnGizmo.onclick = () => {
  overlay.showGizmo = !overlay.showGizmo;
  btnGizmo.classList.toggle('active', overlay.showGizmo);
};

btnMesh.onclick = () => {
  engine.showMesh = !engine.showMesh;
  btnMesh.classList.toggle('active', engine.showMesh);
};

btnParallax.onclick = () => {
  engine.parallaxInteractive = !engine.parallaxInteractive;
  btnParallax.classList.toggle('active', engine.parallaxInteractive);
};

function applyBackdrop(mode: BackdropMode, customUrl?: string): void {
  currentBackdrop = mode;
  if (customUrl) {
    if (customBackdropUrl) URL.revokeObjectURL(customBackdropUrl);
    customBackdropUrl = customUrl;
  }

  const hasBuiltInBg = !!project?.layers.some((l) => l.role === 'background');
  stageInner.classList.remove('bg-checker', 'bg-ocean', 'bg-sunset', 'bg-dark', 'bg-white', 'bg-custom');
  stageInner.style.backgroundImage = '';

  if (mode === 'custom' && customBackdropUrl) {
    stageInner.classList.add('bg-custom');
    stageInner.style.backgroundImage = `url("${customBackdropUrl}")`;
  } else {
    stageInner.classList.add(`bg-${mode === 'custom' ? 'checker' : mode}`);
  }

  // If the project has a built-in scene background layer (e.g. Cathedral), show it in 'checker'/'Scene' mode
  // and hide it whenever user picks Ocean / Sunset / Dark / White / Custom image.
  const showBuiltInScene = hasBuiltInBg && mode === 'checker';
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

document.querySelectorAll<HTMLButtonElement>('#char-switch .char-btn').forEach((btn) => {
  btn.onclick = () => {
    const slug = btn.dataset.project;
    if (slug && slug !== currentProjectSlug) {
      if (peelTimer !== null) toggleLayerPeelDemo();
      setWeightPaintMode(false);
      loadProjectBySlug(slug).catch((err) => alert(t().errLoadFailed(err.message)));
    }
  };
});

btnExitWeight.onclick = () => setWeightPaintMode(false);
btnExportQuick.onclick = () => startExport(true);

btnResetParams.onclick = async () => {
  setWeightPaintMode(false);
  setCompare(false);
  overlay.showGizmo = false;
  btnGizmo.classList.remove('active');
  engine.showMesh = false;
  btnMesh.classList.remove('active');
  engine.parallaxInteractive = false;
  btnParallax.classList.remove('active');
  await loadProjectBySlug(currentProjectSlug);
  btnResetParams.textContent = t().resetDoneBtn;
  setTimeout(() => {
    btnResetParams.textContent = t().resetBtn;
  }, 1200);
};

// Custom PNG layer import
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
  renderRigInspector();
  inpAddPng.value = '';
};

// Keyboard shortcuts
window.addEventListener('keydown', (e) => {
  if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
  if (e.code === 'Space') {
    e.preventDefault();
    elPlay.click();
  } else if (e.key === 'c' || e.key === 'C') {
    setCompare(true);
  } else if (e.key === 'g' || e.key === 'G') {
    btnGizmo.click();
  } else if (e.key === 'm' || e.key === 'M') {
    btnMesh.click();
  } else if (e.key === 'w' || e.key === 'W') {
    setWeightPaintMode(!overlay.brush.active);
  }
});
window.addEventListener('keyup', (e) => {
  if (e.key === 'c' || e.key === 'C') setCompare(false);
});

// Main Animation Loop
function tick(now: number): void {
  const dt = Math.min(0.1, (now - lastTs) / 1000);
  lastTs = now;
  if (dt > 0.0001) {
    fpsSmooth = fpsSmooth * 0.9 + (1 / dt) * 0.1;
    elFps.textContent = `${Math.round(fpsSmooth)} FPS`;
  }

  if (project && !isExporting) {
    if (isPlaying) {
      phase = (phase + dt / Math.max(0.5, project.loopDuration)) % 1;
      elSlider.value = String(Math.round(phase * 1000));
    }
    if (engine.entranceElapsed !== null) {
      engine.entranceElapsed += dt;
    }

    const tr = t();
    const totalFrames = Math.round(project.loopDuration * project.fps);
    const curFrame = Math.floor(phase * totalFrames);
    elReadout.textContent = `${tr.phaseLabel} ${(phase * 100).toFixed(1)}% · ${tr.framePrefix} ${curFrame}/${totalFrames} · ${project.loopDuration.toFixed(1)}s`;

    engine.render(phase);
    overlay.draw();
  }

  requestAnimationFrame(tick);
}

const DEFAULT_PROJECT_SLUG = 'summer-siren';
let currentProjectSlug = DEFAULT_PROJECT_SLUG;
let currentBasePath = `./projects/${DEFAULT_PROJECT_SLUG}`;

async function loadProjectBySlug(slug: string): Promise<void> {
  currentProjectSlug = slug;
  currentBasePath = `./projects/${slug}`;
  const res = await fetch(`${currentBasePath}/project.json?t=${Date.now()}`);
  if (!res.ok) {
    throw new Error(t().errProjectNotFound(currentBasePath));
  }
  const proj = (await res.json()) as StillProject;
  await loadStillProject(proj, currentBasePath);

  // Enable smooth interactive 3D depth parallax by default for transparent 3D summer showcase
  const defaultParallax = slug === 'summer-siren';
  engine.parallaxInteractive = defaultParallax;
  btnParallax.classList.toggle('active', defaultParallax);

  // Default backdrop: transparent checkerboard for transparent-BG characters, or built-in Scene for Cathedral
  applyBackdrop('checker');
}

// Boot SSR project (supports ?project=<slug> and ?lang=en|zh|ja, defaults to EN + astral-cantor-v2)
async function boot(): Promise<void> {
  applyStaticTranslations();
  const params = new URLSearchParams(window.location.search);
  const slug = params.get('project') || DEFAULT_PROJECT_SLUG;
  await loadProjectBySlug(slug);
  // Play subtle entrance on initial open (unless ?noentrance=1)
  if (!params.has('noentrance')) {
    engine.entranceElapsed = 0;
  }
  requestAnimationFrame(tick);
}

boot().catch((err) => {
  console.error(err);
  alert(t().errLoadFailed(err.message));
});
