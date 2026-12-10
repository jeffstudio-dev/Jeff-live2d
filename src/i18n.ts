export type Lang = 'en' | 'zh' | 'ja';

export interface Translations {
  docTitle: string;
  // Topbar
  playPauseTitle: string;
  phaseLabel: string;
  framePrefix: string;
  compareBtn: string;
  compareTitle: string;
  peelBtn: string;
  peelTitle: string;
  entranceBtn: string;
  entranceTitle: string;
  gizmoBtn: string;
  gizmoTitle: string;
  meshBtn: string;
  meshTitle: string;
  parallaxBtn: string;
  parallaxTitle: string;
  resetBtn: string;
  resetDoneBtn: string;
  resetTitle: string;
  exportQuickBtn: string;
  githubNavTitle: string;
  bilibiliNavTitle: string;
  langSwitchTitle: string;
  // Left Sidebar
  layerStackTitle: string;
  addPngBtn: string;
  addPngTitle: string;
  toggleLayerTitle: string;
  moveLayerUpTitle: string;
  moveLayerDownTitle: string;
  metaBlink: string;
  metaAmp: string;
  metaBreath: string;
  metaStatic: string;
  metaPainted: string;
  gpuFxTitle: string;
  fxGodraysShort: string;
  fxBokehShort: string;
  fxParticlesShort: string;
  fxGlintShort: string;
  whiteBgEnable: string;
  whiteBgRestore: string;
  whiteBgTitle: string;
  charSwitcherLabel: string;
  charValkyrieBtn: string;
  charCantatrixBtn: string;
  bgBarTitle: string;
  bgChecker: string;
  bgScene: string;
  bgOcean: string;
  bgSunset: string;
  bgDark: string;
  bgWhite: string;
  bgCustom: string;
  bgCustomTitle: string;
  // Stage HUDs & Footer
  weightBannerText: string;
  weightBannerDone: string;
  peelStepTitle: string;
  peelAllShown: string;
  peelStartMsg: string;
  peelHiding: string;
  peelRestoring: string;
  compareHudText: string;
  exportPreparing: string;
  exportRecording: (pct: number, frame: number, total: number) => string;
  stageFooterHtml: string;
  // Right Tabs
  tabRig: string;
  tabFx: string;
  tabProject: string;
  // Minimalist Controls & Zoom
  tabControls: string;
  globalMotionTitle: string;
  windStrength: string;
  motionSpeed: string;
  globalChestBreath: string;
  fxSectionTitle: string;
  layerQuickTitle: string;
  layerVisible: string;
  pulseEnable: string;
  pulseIntensity: string;
  rigidLayerNote: string;
  zoomInTitle: string;
  zoomOutTitle: string;
  zoomResetTitle: string;
  immersiveTitle: string;
  layerCountLabel: string;
  // Rig Inspector
  selectLayerHint: string;
  currentPartPrefix: string;
  weightCardTitle: string;
  weightToggleActive: string;
  weightToggleInactive: string;
  brushPaint: string;
  brushErase: string;
  brushResetPin: string;
  brushRadius: string;
  brushStrength: string;
  swayCardTitle: string;
  swayEnable: string;
  modeStrandFlow: string;
  modeLinear: string;
  modeRigid: string;
  strandSpread: string;
  swayAmplitude: string;
  waveFreq: string;
  irregularity: string;
  directionDeg: string;
  pendulumDeg: string;
  fixedRadius: string;
  influenceRadius: string;
  phaseOffset: string;
  periodMult: string;
  meshDensity: string;
  motionCardTitle: string;
  opacity: string;
  zDepth: string;
  breathEnable: string;
  breathScale: string;
  floatEnable: string;
  floatAmpY: string;
  chestCardTitle: string;
  chestEnable: string;
  chestLift: string;
  chestSwell: string;
  chestJiggle: string;
  chestPeriod: string;
  blinkEnable: string;
  blinksPerLoop: string;
  blinksUnit: (v: number) => string;
  doubleBlink: string;
  // FX & Camera Inspector
  fxCardTitle: string;
  fxGodrays: string;
  fxGodraysOpacity: string;
  fxGodraysAngle: string;
  fxBokeh: string;
  fxBokehOpacity: string;
  fxBokehCount: string;
  fxParticles: string;
  fxParticlesOpacity: string;
  fxParticlesCount: string;
  fxGlint: string;
  fxGlintOpacity: string;
  cameraCardTitle: string;
  cameraEnable: string;
  cameraPanX: string;
  cameraPanY: string;
  cameraZoom: string;
  cameraParallax: string;
  entranceCardTitle: string;
  entranceEnable: string;
  entranceDuration: string;
  entranceZoomFrom: string;
  entranceFlash: string;
  entrancePreviewBtn: string;
  // Project & Export Inspector
  projectCardTitle: string;
  projectNameLabel: string;
  projectResolution: string;
  loopDuration: string;
  secondsUnit: (v: number) => string;
  saveJsonBtn: string;
  loadJsonBtn: string;
  exportCardTitle: string;
  exportIncludeEntrance: string;
  exportWebmBtn: string;
  exportPngBtn: string;
  skillTipHtml: string;
  // Errors
  errProjectNotFound: (path: string) => string;
  errLoadFailed: (msg: string) => string;
  // Presets
  presets: Record<string, string>;
  // Built-in Demo Project & Layer Labels
  demoProjectName: string;
  layerLabels: Record<string, string>;
}

const EN: Translations = {
  docTitle: 'Jeff Live 2d — Zero-SDK WebGL2 Anime Live2D Still Engine',
  playPauseTitle: 'Play / Pause (Space)',
  phaseLabel: 'Phase',
  framePrefix: 'F',
  compareBtn: 'Hold Compare',
  compareTitle: 'Hold to compare with original static artwork (Hold C)',
  peelBtn: 'Layer Peel',
  peelTitle: 'Sequentially peel layers to inspect transparent separation',
  entranceBtn: '✨ SSR Entrance',
  entranceTitle: 'Play Gacha SSR Entrance Animation',
  gizmoBtn: 'Gizmo',
  gizmoTitle: 'Toggle Pin Gizmo Overlay (G)',
  meshBtn: 'Mesh',
  meshTitle: 'Toggle 2D Spine Triangle Mesh (M)',
  parallaxBtn: 'Parallax',
  parallaxTitle: 'Toggle Mouse 2.5D Parallax',
  resetBtn: '↺ Reset',
  resetDoneBtn: '✓ Reset',
  resetTitle: 'Reset all sliders, Pin anchors, and painted weights to defaults',
  exportQuickBtn: 'Export Video',
  githubNavTitle: 'Open GitHub Repository',
  bilibiliNavTitle: 'Watch Demo Video on Bilibili',
  langSwitchTitle: 'Switch UI Language (EN / 中文 / 日本語)',
  layerStackTitle: 'Layers',
  addPngBtn: '+ Add PNG',
  addPngTitle: 'Import a transparent PNG layer',
  toggleLayerTitle: 'Show / Hide Layer',
  moveLayerUpTitle: 'Move Layer Forward',
  moveLayerDownTitle: 'Move Layer Backward',
  metaBlink: 'Blink',
  metaAmp: 'Amp',
  metaBreath: 'Breath',
  metaStatic: 'Static',
  metaPainted: 'Painted',
  gpuFxTitle: 'Procedural GPU FX',
  fxGodraysShort: '☀ Godrays',
  fxBokehShort: '✦ Bokeh',
  fxParticlesShort: '✧ Stardust',
  fxGlintShort: '⚡ Weapon Glint',
  whiteBgEnable: '⬜ White BG Check (Hide Scene)',
  whiteBgRestore: '🌙 Restore Scene Background',
  whiteBgTitle: 'Replace background with pure white for edge alpha QA',
  charSwitcherLabel: 'Character Showcase',
  charValkyrieBtn: '⚡ Sky Valkyrie (41L)',
  charCantatrixBtn: '✨ Astral Cantatrix (20L)',
  bgBarTitle: 'Backdrop (Switch Anytime)',
  bgChecker: 'Transparent',
  bgScene: 'Scene BG',
  bgOcean: 'Ocean',
  bgSunset: 'Sunset',
  bgDark: 'Dark',
  bgWhite: 'White',
  bgCustom: '+ Image',
  bgCustomTitle: 'Upload any image as live backdrop',
  weightBannerText: 'Weight Painting · Left-drag to Paint (More Sway) / Right-drag to Erase (Pin)',
  weightBannerDone: 'Done',
  peelStepTitle: 'STEP · LAYER PEEL INSPECTION',
  peelAllShown: 'All layers visible',
  peelStartMsg: 'All layers visible · Peeling from foreground to background',
  peelHiding: 'Hidden:',
  peelRestoring: 'Restored:',
  compareHudText: 'Original Static Artwork (00_master.png)',
  exportPreparing: 'Preparing 60fps WebM export...',
  exportRecording: (pct, frame, total) => `Recording 60fps Video · ${pct}% (${frame}/${total} frames)`,
  stageFooterHtml:
    'Tips: Drag the <b>Orange Pin</b> to adjust sway root & direction · <b>Hold C</b> Static Compare · <b>Space</b> Play/Pause · <b>W</b> Weight Brush',
  tabRig: 'Rig',
  tabFx: 'FX & Cam',
  tabProject: 'Export',
  tabControls: 'Controls',
  globalMotionTitle: 'Global Motion',
  windStrength: 'Wind Strength',
  motionSpeed: 'Playback Speed',
  globalChestBreath: 'Chest Breathing',
  fxSectionTitle: 'Atmosphere FX',
  layerQuickTitle: 'Selected Layer',
  layerVisible: 'Visible',
  pulseEnable: 'Glow Pulse',
  pulseIntensity: 'Glow Intensity',
  rigidLayerNote: 'Rigid anchor layer (keeps character steady). Adjust opacity or visibility above.',
  zoomInTitle: 'Zoom In (+)',
  zoomOutTitle: 'Zoom Out (−)',
  zoomResetTitle: 'Reset Zoom to 100% (Double-click canvas)',
  immersiveTitle: 'Immersive Focus Mode (F)',
  layerCountLabel: 'Layers',
  selectLayerHint: 'Select a layer on the left to adjust rigging & weights.',
  currentPartPrefix: 'Layer ·',
  weightCardTitle: 'Pin & Weight Painting',
  weightToggleActive: '🟢 Weight Brush Active (Click to Exit)',
  weightToggleInactive: '🖌 Enable Weight Brush (W)',
  brushPaint: 'Paint (+)',
  brushErase: 'Erase (Pin)',
  brushResetPin: 'From Pin',
  brushRadius: 'Brush Radius',
  brushStrength: 'Brush Strength',
  swayCardTitle: 'Spine Mesh Sway',
  swayEnable: 'Enable Mesh Sway',
  modeStrandFlow: 'Strand Flow',
  modeLinear: 'Linear Cloth',
  modeRigid: 'Rigid Pivot',
  strandSpread: 'Strand Phase Spread',
  swayAmplitude: 'Amplitude',
  waveFreq: 'Wave Frequency',
  irregularity: 'Irregularity',
  directionDeg: 'Sway Direction',
  pendulumDeg: 'Pendulum Rotation',
  fixedRadius: 'Fixed Radius (Pin)',
  influenceRadius: 'Influence Distance',
  phaseOffset: 'Phase Offset',
  periodMult: 'Loop Multiplier',
  meshDensity: 'Mesh Subdivision',
  motionCardTitle: 'Breath · Float · Depth',
  opacity: 'Opacity',
  zDepth: '2.5D Z-Depth',
  breathEnable: 'Breath Motion',
  breathScale: 'Breath Scale',
  floatEnable: 'Gentle Float',
  floatAmpY: 'Float Amplitude Y',
  chestCardTitle: 'Localized Chest Breath & Jiggle',
  chestEnable: 'Enable Chest Breath',
  chestLift: 'Breath Lift',
  chestSwell: 'Radial Swell',
  chestJiggle: 'Elastic Jiggle',
  chestPeriod: 'Breath Cycle Mult',
  blinkEnable: 'Auto Blink',
  blinksPerLoop: 'Blinks per Loop',
  blinksUnit: (v) => `${v}×`,
  doubleBlink: 'Natural Double Blink',
  fxCardTitle: 'Atmosphere & Particles (GPU Shader)',
  fxGodrays: 'Cathedral Godrays',
  fxGodraysOpacity: 'Ray Intensity',
  fxGodraysAngle: 'Ray Angle',
  fxBokeh: 'Warm Golden Bokeh',
  fxBokehOpacity: 'Bokeh Intensity',
  fxBokehCount: 'Bokeh Count',
  fxParticles: 'Floating Stardust',
  fxParticlesOpacity: 'Stardust Brightness',
  fxParticlesCount: 'Stardust Count',
  fxGlint: 'Staff & Ornament Glint',
  fxGlintOpacity: 'Glint Intensity',
  cameraCardTitle: 'Camera (Pan / Zoom / Parallax)',
  cameraEnable: 'Enable Camera Drift',
  cameraPanX: 'Pan X',
  cameraPanY: 'Pan Y',
  cameraZoom: 'Zoom Amplitude',
  cameraParallax: 'Mouse Parallax Strength',
  entranceCardTitle: 'SSR Entrance Sequence',
  entranceEnable: 'Enable Entrance',
  entranceDuration: 'Duration',
  entranceZoomFrom: 'Start Zoom',
  entranceFlash: 'Light Burst Strength',
  entrancePreviewBtn: '✨ Preview SSR Entrance',
  projectCardTitle: 'Project Settings',
  projectNameLabel: 'Project',
  projectResolution: 'Resolution',
  loopDuration: 'Loop Duration',
  secondsUnit: (v) => `${v.toFixed(1)}s`,
  saveJsonBtn: '💾 Save JSON',
  loadJsonBtn: '📂 Load JSON',
  exportCardTitle: '60fps Video & Snapshot Export',
  exportIncludeEntrance: 'Include SSR Entrance',
  exportWebmBtn: '🎬 Record 60fps Loop Video (.webm)',
  exportPngBtn: '📷 Export Current Frame (.png)',
  skillTipHtml:
    '<b>Reusable Antigravity Skill:</b><br/>Drop any static anime illustration into Antigravity and invoke <code>jeff-live2d-skill</code> to automatically split transparent layers, run QA gates, and generate a ready-to-play <code>project.json</code>.',
  errProjectNotFound: (p) => `Project file not found: ${p}/project.json`,
  errLoadFailed: (m) => `Failed to load project: ${m}`,
  presets: {
    hair_silk: 'Strand Flow (Inextensible)',
    skirt_sway: 'Soft Skirt Sway',
    ribbon_flutter: 'Light Ribbon Flutter',
    body_breath: 'Gentle Torso Breath',
    head_gentle: 'Rigid Head Tilt',
    weapon_float: 'Weapon / Staff Float',
    static_bg: 'Static BG (Parallax)',
  },
  demoProjectName: 'Astral Cathedral · Silver Cantatrix (20L)',
  layerLabels: {
    // Astral Cathedral (20L)
    '01_bg_cathedral': '01 Cathedral Rose Window BG',
    '02_veil_back': '02 Starry Veil Cloak',
    '03a_hair_back_core': '03a Back Hair · Core Base',
    '03c_hair_back_left_curls': '03b Back Hair · Lower Left Curls',
    '03b_hair_back_left_wing': '03c Back Hair · Upper Left Wing',
    '03d_hair_back_right': '03d Back Hair · Right Flowing Locks',
    '04_body_base': '04 Torso & Dress (Chest Breath)',
    '05_skirt_lower': '05 Layered Gothic Skirt',
    '06_head_face': '06 Head & Face',
    '07_blink_closed': '07 Closed-Eye Blink Patch',
    '08a_hair_crown_pin': '08a Hair Crown & Crescent Pin',
    '08b1_bang_left': '08b1 Forehead · Left Bang',
    '08b2_bang_mid_l': '08b2 Forehead · Mid-Left Bang',
    '08b3_bang_mid_r': '08b3 Forehead · Mid-Right Bang',
    '08b4_bang_right': '08b4 Forehead · Right Fine Bang',
    '08c_hair_side_l': '08c Left Side Locks',
    '08d_hair_side_r': '08d Right Side Locks',
    '10_staff_hands': '10 Astrolabe Staff & Hands',
    '11_arms_over_staff': '11 Right Forearm & Cuff (Over Staff)',
    '09_bow_ribbons': '12 Chest Bow & Ribbons (Foreground)',
    // Azure Sky Valkyrie (41L)
    '07a_head_face': '07a Head & Face',
    '04a_ribbon_back_r_upper': '04a Back Ribbon · Upper Right',
    '04b_ribbon_back_r_wide': '04b Back Ribbon · Sweeping Right Wing',
    '04c_belt_strap_right': '04c Waist Strap · Metallic Buckle',
    '04f_jacket_back_inner': '04f Windbreaker · Back Inner Lining',
    '04g_back_arm_hand': '04g Extended Rear Hand & Fingers',
    '04h_jacket_r_sleeve': '04h Windbreaker · Right Sleeve & Cuff',
    '01a_twintail_left_full': '01a Left Twintail · 6-Bone S-Curve',
    '02a_twintail_right_full': '02a Right Twintail · 6-Bone S-Curve',
    '04d_ribbon_left_full': '04d Left Blue Ribbon · 6-Bone S-Wave',
    '08b_side_lock_left': '08b Left Cheek · Flowing Lock',
    '08c_side_lock_right': '08c Right Cheek · Flowing Lock',
    '08d_forehead_bangs': '08d Forehead Bangs · Multi-Wave',
    '01a_twintail_l_far_arc': '01a Left Twintail · Outer Halo Arc',
    '01b_twintail_l_top_whisp_r': '01b Left Twintail · Top Feather Wisps',
    '01c_twintail_l_back_crest': '01c Left Twintail · Soaring S-Crest',
    '01d_twintail_l_lower_ribbon': '01d Left Twintail · Trailing Lower Loop',
    '01e_twintail_l_main_body': '01e Left Twintail · Core Pearl Wave',
    '02a_twintail_r_upper_whip': '02a Right Twintail · High Airy Whip',
    '02b_twintail_r_inner_curls': '02b Right Twintail · Inner Cyan Curls',
    '02c_twintail_r_outer_cascade': '02c Right Twintail · Sweeping Cascade',
    '02d_twintail_r_lower_ribbon': '02d Right Twintail · Trailing Lower Loop',
    '02e_twintail_r_main_body': '02e Right Twintail · Core Pearl Wave',
    '02f_twintail_r_star_ribbon': '02f Right Star Clip · Fluttering Ribbon',
    '03a_hair_neck_left': '03a Behind-Neck Hair · Left Tips',
    '03b_hair_neck_right': '03b Behind-Neck Hair · Right Tips',
    '05a_leg_right_long': '05a Extended Lower Leg & Sandal',
    '05b_leg_left_bent': '05b Foreground Bent Knee & Sandal',
    '05c_thigh_garter': '05c Tactical Thigh Garter Strap',
    '05d_torso_swimsuit': '05d Torso & Swimsuit (Chest Breath)',
    '05e_chest_star_harness': '05e Chest Star Clasp & X-Harness',
    '05f_waist_bow_r': '05f Right Hip Bow · Fluttering Ties',
    '05h_waist_bow_l_tails': '05h Left Hip Bow · Twin Ribbon Tails',
    '05g_waist_bow_l_knot': '05g Left Hip Bow · Knot',
    '06a_jacket_r_front_flap': '06a Windbreaker · Right Iridescent Flap',
    '06b_jacket_l_bottom_hem': '06b Windbreaker · Left Pocket & Hem',
    '04e_ribbon_left_tail': '04e Left Blue Ribbon · Twisting V-Tail',
    '04d_ribbon_left_upper': '04d Left Blue Ribbon · Sweeping Arc',
    '06c_jacket_l_sleeve': '06c Windbreaker · Left FG Sleeve',
    '06d_jacket_l_collar_lapel': '06d Windbreaker · Left Collar & Lapel',
    '06e_jacket_zipper_charm': '06e Dangling Silver Zipper Pull',
    '07b_eye_sparkle': '07b Living Azure Eye Sparkle (Pulse)',
    '07c_blink_closed': '07c Surgical Dual-Eye Blink',
    '08a_hair_crown_top': '08a Front Hair · Scalp Crown',
    '08b_side_lock_l_outer': '08b Left Cheek · Outer Wispy Lock',
    '08c_side_lock_l_inner': '08c Left Cheek · Long Cyan Lock',
    '08d_side_lock_r_inner': '08d Right Cheek · Long Cyan Lock',
    '08e_side_lock_r_outer': '08e Right Cheek · Flared Outer Wisps',
    '08f0_bang_root_base': '08f0 Forehead · Visor Root Seal',
    '08f1_bang_left': '08f1 Forehead · Left Brow Bang',
    '08f2_bang_mid_l': '08f2 Forehead · Mid-Left Taper Bang',
    '08f3_bang_mid_r': '08f3 Forehead · Mid-Right M-Bang',
    '08f4_bang_right': '08f4 Forehead · Right Sweeping Bang',
    '08g_holographic_visor': '08g Holographic Sun Visor',
    '01f_twintail_l_star_clip': '01f Left Crystal Star Hairclip',
    '02g_twintail_r_star_clip': '02g Right Crystal Star Hairclip',
    '09a_lance_shaft_rear': '09a Crystal Lance · Rear Shaft',
    '09c_lance_core_sapphire': '09c Crystal Lance · Sapphire Core',
    '09b_lance_blade_outer': '09b Crystal Lance · Ice Blade & Guard',
    '09d_lance_runes_glow': '09d Crystal Lance · Arcane Runes (Pulse)',
    '09e_lance_gems_glow': '09e Crystal Lance · Diamond Glow (Pulse)',
    '09f_fg_gripping_hand': '09f FG Gripping Hand (Over Shaft)',
  },
};

const ZH: Translations = {
  docTitle: 'Jeff Live 2d — 零 SDK WebGL2 二游动态立绘引擎',
  playPauseTitle: '播放 / 暂停 (Space)',
  phaseLabel: '相位',
  framePrefix: 'F',
  compareBtn: '长按静止对比',
  compareTitle: '按住对比原始静态立绘 (按住 C)',
  peelBtn: '逐层验图',
  peelTitle: '逐层隐藏演示透明拆件',
  entranceBtn: '✨ SSR 登场',
  entranceTitle: '播放二游 SSR 登场演出',
  gizmoBtn: 'Gizmo',
  gizmoTitle: '显示/隐藏 Pin 线钉 Gizmo (G)',
  meshBtn: '网格',
  meshTitle: '显示/隐藏 2D Spine 三角网格 (M)',
  parallaxBtn: '视差',
  parallaxTitle: '开启/关闭鼠标 2.5D 视差',
  resetBtn: '↺ 重置参数',
  resetDoneBtn: '✓ 已重置',
  resetTitle: '将所有滑块、Pin 锚点与手绘权重恢复默认值',
  exportQuickBtn: '导出视频',
  githubNavTitle: '打开 GitHub 开源仓库',
  bilibiliNavTitle: '前往 B 站观看演示视频',
  langSwitchTitle: '切换界面语言 (EN / 中文 / 日本語)',
  layerStackTitle: '图层栈',
  addPngBtn: '+ 添加PNG',
  addPngTitle: '导入新的透明 PNG 图层',
  toggleLayerTitle: '显示 / 隐藏图层',
  moveLayerUpTitle: '上移一层（更靠前）',
  moveLayerDownTitle: '下移一层（更靠后）',
  metaBlink: '眨眼',
  metaAmp: '波幅',
  metaBreath: '呼吸',
  metaStatic: '静态',
  metaPainted: '手绘权重',
  gpuFxTitle: '程序化 GPU 特效层',
  fxGodraysShort: '☀ 丁达尔光束',
  fxBokehShort: '✦ 景深光斑',
  fxParticlesShort: '✧ 漂浮星尘',
  fxGlintShort: '⚡ 武器高光',
  whiteBgEnable: '⬜ 切换纯白背景（隐藏原背景）',
  whiteBgRestore: '🌙 恢复原场景背景',
  whiteBgTitle: '隐藏原背景并替换为纯白背景，方便检查边缘透明度',
  charSwitcherLabel: '角色成品切换',
  charValkyrieBtn: '⚡ 苍穹枪骑 (41层)',
  charCantatrixBtn: '✨ 星律圣堂 (20层)',
  bgBarTitle: '自由切换背景（透明底）',
  bgChecker: '透明棋盘',
  bgScene: '原场景',
  bgOcean: '夏日海天',
  bgSunset: '海滨日落',
  bgDark: '深空暗场',
  bgWhite: '纯白质检',
  bgCustom: '+ 自定义',
  bgCustomTitle: '上传任意本地图片作为实时背景',
  weightBannerText: '权重涂抹中 · 左键涂绿(增大摆动) / 右键擦除(固定)',
  weightBannerDone: '完成涂抹',
  peelStepTitle: 'STEP · LAYER PEEL 逐层拆件实测',
  peelAllShown: '全部图层已显示',
  peelStartMsg: '全部图层显示中 · 开始逐层剥离',
  peelHiding: '已隐藏：',
  peelRestoring: '重新叠加：',
  compareHudText: '原始静态立绘 (00_master.png)',
  exportPreparing: '准备录制 60fps 视频...',
  exportRecording: (pct, frame, total) => `正在录制 60fps 视频 · ${pct}% (${frame}/${total} 帧)`,
  stageFooterHtml:
    '提示：拖拽画布上的 <b>橙色 Pin 锚点</b> 调整摆动原点与方向 · <b>按住 C</b> 对比静态原图 · <b>Space</b> 播放/暂停 · <b>W</b> 切换权重笔刷',
  tabRig: '部件动画',
  tabFx: '特效与镜头',
  tabProject: '工程与导出',
  tabControls: '动态调参',
  globalMotionTitle: '全局动态',
  windStrength: '整体风力强度',
  motionSpeed: '动态播放速度',
  globalChestBreath: '胸部呼吸幅度',
  fxSectionTitle: '光影氛围',
  layerQuickTitle: '当前选中图层',
  layerVisible: '显示此图层',
  pulseEnable: '呼吸脉冲发光',
  pulseIntensity: '发光强度',
  rigidLayerNote: '当前为刚体稳态图层（负责锚定人物不晃动），可调节上方显隐与透明度。',
  zoomInTitle: '放大画布 (+)',
  zoomOutTitle: '缩小画布 (−)',
  zoomResetTitle: '点击恢复 100%（双击画布也可复位）',
  immersiveTitle: '沉浸全屏预览 (F / Esc退出)',
  layerCountLabel: '图层数',
  selectLayerHint: '请在左侧选择一个图层进行绑定与权重调节。',
  currentPartPrefix: '当前部件 ·',
  weightCardTitle: 'Pin 线钉 & 权重笔刷 (Weight Painting)',
  weightToggleActive: '🟢 权重涂抹中（点击退出）',
  weightToggleInactive: '🖌 开启权重涂抹笔刷 (W)',
  brushPaint: '涂抹 (增动)',
  brushErase: '橡皮擦 (钉死)',
  brushResetPin: '按Pin重算',
  brushRadius: '笔刷半径',
  brushStrength: '笔刷力度',
  swayCardTitle: 'Spine 网格摇曳 (Sway)',
  swayEnable: '启用网格摇曳',
  modeStrandFlow: '发丝行波',
  modeLinear: '线性布料',
  modeRigid: '刚性枢轴',
  strandSpread: '分束相位错落',
  swayAmplitude: '摇摆幅度',
  waveFreq: '波纹细度',
  irregularity: '不规则度',
  directionDeg: '摇摆方向',
  pendulumDeg: '钟摆旋转',
  fixedRadius: '固定半径 (Pin)',
  influenceRadius: '影响距离',
  phaseOffset: '相位偏移',
  periodMult: '周期倍率 (无缝循环)',
  meshDensity: '网格细分密度',
  motionCardTitle: '呼吸 · 浮游 · 深度视差',
  opacity: '不透明度',
  zDepth: '2.5D 深度 Z',
  breathEnable: '呼吸律动',
  breathScale: '呼吸幅值',
  floatEnable: '轻盈浮游',
  floatAmpY: '浮游幅度 Y',
  chestCardTitle: '胸部局部呼吸与弹性抖动 (联动胸花)',
  chestEnable: '启用胸部呼吸抖动',
  chestLift: '呼吸起伏幅度',
  chestSwell: '胸腔膨胀度',
  chestJiggle: '弹性微抖幅度',
  chestPeriod: '呼吸频率倍率',
  blinkEnable: '自动眨眼',
  blinksPerLoop: '每周期眨眼次数',
  blinksUnit: (v) => `${v} 次`,
  doubleBlink: '自然连眨 (Double Blink)',
  fxCardTitle: '环境光效与粒子 (GPU Shader)',
  fxGodrays: '丁达尔圣光束 (Godrays)',
  fxGodraysOpacity: '光束强度',
  fxGodraysAngle: '光束角度',
  fxBokeh: '景深暖金光斑 (Bokeh)',
  fxBokehOpacity: '光斑强度',
  fxBokehCount: '光斑数量',
  fxParticles: '漂浮星尘粒子 (Particles)',
  fxParticlesOpacity: '星尘亮度',
  fxParticlesCount: '星尘数量',
  fxGlint: '法杖与饰品扫光 (Glint)',
  fxGlintOpacity: '扫光强度',
  cameraCardTitle: '相机运镜 (Pan / Zoom / 视差)',
  cameraEnable: '启用呼吸运镜',
  cameraPanX: '横向平移 Pan X',
  cameraPanY: '纵向平移 Pan Y',
  cameraZoom: '缩放幅度 Zoom',
  cameraParallax: '鼠标视差强度',
  entranceCardTitle: 'SSR 登场演出',
  entranceEnable: '启用登场演出',
  entranceDuration: '演出时长',
  entranceZoomFrom: '起始推进倍率',
  entranceFlash: '圣光爆发亮度',
  entrancePreviewBtn: '✨ 立即预览 SSR 登场演出',
  projectCardTitle: '工程参数',
  projectNameLabel: '名称',
  projectResolution: '画布分辨率',
  loopDuration: '循环周期时长',
  secondsUnit: (v) => `${v.toFixed(1)} 秒`,
  saveJsonBtn: '💾 保存 JSON',
  loadJsonBtn: '📂 载入 JSON',
  exportCardTitle: '高帧率视频与静帧导出',
  exportIncludeEntrance: '导出视频包含 SSR 登场演出',
  exportWebmBtn: '🎬 录制导出 60fps 无缝循环视频 (.webm)',
  exportPngBtn: '📷 导出当前帧高清 PNG',
  skillTipHtml:
    '<b>复用 Skill 换新角色：</b><br/>只需在对话中给 Antigravity 发一张新的静态立绘，调用 <code>jeff-live2d-skill</code>，Agent 就会自动完成透明拆件、去绿边校验并生成新的 <code>project.json</code>。',
  errProjectNotFound: (p) => `找不到工程文件：${p}/project.json`,
  errLoadFailed: (m) => `加载工程失败：${m}`,
  presets: {
    hair_silk: '发丝垂直行波 (防拉伸)',
    skirt_sway: '裙摆柔体摇曳',
    ribbon_flutter: '飘带轻风高频摆动',
    body_breath: '躯干柔和呼吸',
    head_gentle: '头部刚性微倾 (无变形)',
    weapon_float: '法杖 / 武器微浮游',
    static_bg: '静止背景（仅视差）',
  },
  demoProjectName: '星律圣堂 · 银发星律使 (20层)',
  layerLabels: {
    '01_bg_cathedral': '01 教堂玫瑰窗背景',
    '02_veil_back': '02 星空薄纱披风',
    '03a_hair_back_core': '03a 后发·中底层基底',
    '03c_hair_back_left_curls': '03b 后发·左下垂瀑长发',
    '03b_hair_back_left_wing': '03c 后发·左上亮白飞翼',
    '03d_hair_back_right': '03d 后发·右侧飘逸发束',
    '04_body_base': '04 躯干与礼服 (胸部呼吸)',
    '05_skirt_lower': '05 哥特分层裙摆',
    '06_head_face': '06 头部与面部',
    '07_blink_closed': '07 闭眼眨眼差分',
    '08a_hair_crown_pin': '08a 发冠与新月发饰 (固定)',
    '08b1_bang_left': '08b1 前额·左斜刘海',
    '08b2_bang_mid_l': '08b2 前额·中左主刘海',
    '08b3_bang_mid_r': '08b3 前额·中右弧刘海',
    '08b4_bang_right': '08b4 前额·右侧细刘海',
    '08c_hair_side_l': '08c 左鬓角长发',
    '08d_hair_side_r': '08d 右鬓角长发',
    '10_staff_hands': '10 星盘法杖与双手',
    '11_arms_over_staff': '11 右手臂与袖口 (压武器)',
    '09_bow_ribbons': '12 胸前蝴蝶结与飘带 (前景)',
    // 苍穹枪骑 · 蔚蓝星海 (41层)
    '07a_head_face': '07a 头部与甜美面容',
    '04a_ribbon_back_r_upper': '04a 后景飘带·右上飞扬蓝带',
    '04b_ribbon_back_r_wide': '04b 后景飘带·右侧宽幅蓝丝带',
    '04c_belt_strap_right': '04c 腰侧灰蓝吊带与三角金属扣',
    '04f_jacket_back_inner': '04f 防晒外套·腰后透明内里',
    '04g_back_arm_hand': '04g 后伸舒展左手与五指',
    '04h_jacket_r_sleeve': '04h 防晒外套·右侧泡袖与蓝袖口',
    '01a_twintail_left_full': '01a 左双马尾·整束6骨S曲线飘动',
    '02a_twintail_right_full': '02a 右双马尾·整束6骨S曲线飘动',
    '04d_ribbon_left_full': '04d 左侧蓝飘带·整条6骨S波浪',
    '08b_side_lock_left': '08b 左鬓角·整束柔顺飘动',
    '08c_side_lock_right': '08c 右鬓角·整束柔顺飘动',
    '08d_forehead_bangs': '08d 前额刘海·整束多相位波纹',
    '01a_twintail_l_far_arc': '01a 左双马尾·最外侧青色光环丝',
    '01b_twintail_l_top_whisp_r': '01b 左双马尾·顶右飞散冰青发梢',
    '01c_twintail_l_back_crest': '01c 左双马尾·凌空S波浪冰青发冠',
    '01d_twintail_l_lower_ribbon': '01d 左双马尾·底部环绕银青发束',
    '01e_twintail_l_main_body': '01e 左双马尾·主束珍珠白大波浪',
    '02a_twintail_r_upper_whip': '02a 右双马尾·顶部轻盈高抛发丝',
    '02b_twintail_r_inner_curls': '02b 右双马尾·内侧卷曲冰青发尾',
    '02c_twintail_r_outer_cascade': '02c 右双马尾·外侧瀑布大浪冰青尾',
    '02d_twintail_r_lower_ribbon': '02d 右双马尾·底部回旋银青长束',
    '02e_twintail_r_main_body': '02e 右双马尾·主束珍珠白大波浪',
    '02f_twintail_r_star_ribbon': '02f 右星发卡·星形小飘带',
    '03a_hair_neck_left': '03a 颈后碎发·左耳下冰青影束',
    '03b_hair_neck_right': '03b 颈后碎发·右颌后冰青影束',
    '05a_leg_right_long': '05a 舒展修长右腿与凉鞋',
    '05b_leg_left_bent': '05b 前景屈膝左腿与凉鞋',
    '05c_thigh_garter': '05c 战术大腿环带',
    '05d_torso_swimsuit': '05d 躯干与竞速泳衣 (胸部呼吸)',
    '05e_chest_star_harness': '05e 胸前蓝星菱钻与X绑带',
    '05f_waist_bow_r': '05f 右腰白色蝴蝶结飘带',
    '05h_waist_bow_l_tails': '05h 左腰双股飘逸白丝带尾',
    '05g_waist_bow_l_knot': '05g 左腰蝴蝶结绳结',
    '06a_jacket_r_front_flap': '06a 防晒外套·右侧镭射敞开衣襟',
    '06b_jacket_l_bottom_hem': '06b 防晒外套·左下口袋与拉链角',
    '04e_ribbon_left_tail': '04e 左侧蓝飘带·翻飞燕尾',
    '04d_ribbon_left_upper': '04d 左侧蓝飘带·前景回旋弧段',
    '06c_jacket_l_sleeve': '06c 防晒外套·前景持枪左衣袖',
    '06d_jacket_l_collar_lapel': '06d 防晒外套·左肩镭射翻领',
    '06e_jacket_zipper_charm': '06e 垂挂银色拉链吊坠',
    '07b_eye_sparkle': '07b 湛蓝眸光星闪层 (呼吸光)',
    '07c_blink_closed': '07c 手术级双眸眨眼层 (0漂移)',
    '08a_hair_crown_top': '08a 前发·帽顶银发冠',
    '08b_side_lock_l_outer': '08b 左鬓角·外侧轻盈碎发',
    '08c_side_lock_l_inner': '08c 左鬓角·修颜青尖长鬓',
    '08d_side_lock_r_inner': '08d 右鬓角·修颜青尖长鬓',
    '08e_side_lock_r_outer': '08e 右鬓角·外扬灵动发束',
    '08f0_bang_root_base': '08f0 前额刘海·帽檐发根无缝托底',
    '08f1_bang_left': '08f1 前额刘海·左眉斜束',
    '08f2_bang_mid_l': '08f2 前额刘海·中左尖锐主束',
    '08f3_bang_mid_r': '08f3 前额刘海·中右M字主束',
    '08f4_bang_right': '08f4 前额刘海·右眉轻拂束',
    '08g_holographic_visor': '08g 透明全息镭射遮阳帽',
    '01f_twintail_l_star_clip': '01f 左侧冰晶星形发卡',
    '02g_twintail_r_star_clip': '02g 右侧冰晶星形发卡',
    '09a_lance_shaft_rear': '09a 水晶圣枪·深蓝金属枪尾杆',
    '09c_lance_core_sapphire': '09c 水晶圣枪·深海蓝宝石刃心',
    '09b_lance_blade_outer': '09b 水晶圣枪·冰晶外刃与银翼护手',
    '09d_lance_runes_glow': '09d 水晶圣枪·奥术符文脉冲发光',
    '09e_lance_gems_glow': '09e 水晶圣枪·三枚菱晶脉冲高光',
    '09f_fg_gripping_hand': '09f 极前景·紧握枪杆右手五指',
  },
};

const JA: Translations = {
  docTitle: 'Jeff Live 2d — ゼロSDK WebGL2 立ち絵アニメーションエンジン',
  playPauseTitle: '再生 / 一時停止 (Space)',
  phaseLabel: '位相',
  framePrefix: 'F',
  compareBtn: '長押し静止比較',
  compareTitle: '長押しで元の静止画イラストと比較 (Cキー長押し)',
  peelBtn: 'レイヤー分解',
  peelTitle: 'レイヤーを順番に非表示にして透過パーツ分割を確認',
  entranceBtn: '✨ SSR 登場演出',
  entranceTitle: 'SSR ガチャ登場演出を再生',
  gizmoBtn: 'Gizmo',
  gizmoTitle: 'Pin ギズモ表示切替 (G)',
  meshBtn: 'メッシュ',
  meshTitle: '2D Spine 三角メッシュ表示切替 (M)',
  parallaxBtn: '視差',
  parallaxTitle: 'マウス 2.5D パララックス切替',
  resetBtn: '↺ リセット',
  resetDoneBtn: '✓ リセット完了',
  resetTitle: 'すべてのスライダー・Pin・手描きウェイトを初期値に戻す',
  exportQuickBtn: '動画出力',
  githubNavTitle: 'GitHub リポジトリを開く',
  bilibiliNavTitle: 'Bilibili でデモ動画を見る',
  langSwitchTitle: '表示言語切替 (EN / 中文 / 日本語)',
  layerStackTitle: 'レイヤー',
  addPngBtn: '+ PNG追加',
  addPngTitle: '透過 PNG レイヤーを読み込む',
  toggleLayerTitle: '表示 / 非表示',
  moveLayerUpTitle: '前面へ移動',
  moveLayerDownTitle: '背面へ移動',
  metaBlink: 'まばたき',
  metaAmp: '振幅',
  metaBreath: '呼吸',
  metaStatic: '静止',
  metaPainted: '手描き',
  gpuFxTitle: 'プロシージャル GPU エフェクト',
  fxGodraysShort: '☀ 光条',
  fxBokehShort: '✦ 玉ボケ',
  fxParticlesShort: '✧ 星屑',
  fxGlintShort: '⚡ 武器グレア',
  whiteBgEnable: '⬜ 白背景チェック（背景非表示）',
  whiteBgRestore: '🌙 元の背景に戻す',
  whiteBgTitle: '境界アルファ確認のため背景を白に切り替え',
  charSwitcherLabel: 'キャラクター切替',
  charValkyrieBtn: '⚡ 蒼穹の槍騎士 (41層)',
  charCantatrixBtn: '✨ 星律大聖堂 (20層)',
  bgBarTitle: '背景切替（透過対応）',
  bgChecker: '透過',
  bgScene: '元背景',
  bgOcean: 'サマー海',
  bgSunset: 'サンセット',
  bgDark: 'ダーク',
  bgWhite: '白背景',
  bgCustom: '+ 画像',
  bgCustomTitle: '任意の画像を背景として読み込み',
  weightBannerText: 'ウェイト塗抹中 · 左ドラッグで加算(揺れ増) / 右ドラッグで消去(固定)',
  weightBannerDone: '完了',
  peelStepTitle: 'STEP · LAYER PEEL レイヤー分解確認',
  peelAllShown: '全レイヤー表示中',
  peelStartMsg: '全レイヤー表示中 · 手前から順に分解中',
  peelHiding: '非表示：',
  peelRestoring: '再表示：',
  compareHudText: '元イラスト静止画 (00_master.png)',
  exportPreparing: '60fps 動画録画を準備中...',
  exportRecording: (pct, frame, total) => `60fps 動画録画中 · ${pct}% (${frame}/${total} フレーム)`,
  stageFooterHtml:
    'ヒント：<b>オレンジの Pin</b> をドラッグして支点と方向を調整 · <b>C長押し</b> 静止比較 · <b>Space</b> 再生/停止 · <b>W</b> ウェイトブラシ',
  tabRig: 'リグ調整',
  tabFx: 'FX・カメラ',
  tabProject: '出力',
  tabControls: '調整',
  globalMotionTitle: '全体モーション',
  windStrength: '風の強さ',
  motionSpeed: '再生速度',
  globalChestBreath: '胸部呼吸幅',
  fxSectionTitle: 'エフェクト',
  layerQuickTitle: '選択レイヤー',
  layerVisible: 'レイヤー表示',
  pulseEnable: '発光パルス',
  pulseIntensity: '発光強度',
  rigidLayerNote: '剛体アンカー層（キャラ全体のブレ防止）。表示と不透明度を調整できます。',
  zoomInTitle: '拡大 (+)',
  zoomOutTitle: '縮小 (−)',
  zoomResetTitle: '100% にリセット（キャンバスをダブルクリックでも復帰）',
  immersiveTitle: '没入プレビュー (F)',
  layerCountLabel: 'レイヤー数',
  selectLayerHint: '左側のレイヤーを選択してリグとウェイトを調整してください。',
  currentPartPrefix: '選択パーツ ·',
  weightCardTitle: 'Pin ＆ ウェイトペイント',
  weightToggleActive: '🟢 ウェイトブラシ有効（クリックで終了）',
  weightToggleInactive: '🖌 ウェイトブラシを有効化 (W)',
  brushPaint: '塗る (+)',
  brushErase: '消す (固定)',
  brushResetPin: 'Pinから再計算',
  brushRadius: 'ブラシ半径',
  brushStrength: 'ブラシ強度',
  swayCardTitle: 'Spine メッシュ揺れ (Sway)',
  swayEnable: 'メッシュ揺れを有効化',
  modeStrandFlow: '髪束ウェーブ',
  modeLinear: 'リニア布地',
  modeRigid: '剛体ピボット',
  strandSpread: '房ごとの位相差',
  swayAmplitude: '揺れ振幅',
  waveFreq: '波の細かさ',
  irregularity: '不規則度',
  directionDeg: '揺れ方向',
  pendulumDeg: '振り子回転',
  fixedRadius: '固定半径 (Pin)',
  influenceRadius: '影響距離',
  phaseOffset: '位相オフセット',
  periodMult: '周期倍率 (シームレス)',
  meshDensity: 'メッシュ分割数',
  motionCardTitle: '呼吸 · 浮遊 · 深度',
  opacity: '不透明度',
  zDepth: '2.5D 深度 Z',
  breathEnable: '呼吸モーション',
  breathScale: '呼吸スケール',
  floatEnable: '浮遊モーション',
  floatAmpY: '浮遊振幅 Y',
  chestCardTitle: '胸部ローカル呼吸 ＆ 弾性揺れ',
  chestEnable: '胸部呼吸を有効化',
  chestLift: '呼吸上下幅',
  chestSwell: '膨張度',
  chestJiggle: '弾性揺れ幅',
  chestPeriod: '呼吸周期倍率',
  blinkEnable: '自動まばたき',
  blinksPerLoop: 'ループ内回数',
  blinksUnit: (v) => `${v} 回`,
  doubleBlink: '自然な2連まばたき',
  fxCardTitle: '環境光 ＆ パーティクル (GPU Shader)',
  fxGodrays: '大聖堂ゴッドレイ (Godrays)',
  fxGodraysOpacity: '光条の強さ',
  fxGodraysAngle: '光条の角度',
  fxBokeh: '暖色ゴールドボケ (Bokeh)',
  fxBokehOpacity: 'ボケの強さ',
  fxBokehCount: 'ボケの数',
  fxParticles: '浮遊する星屑 (Particles)',
  fxParticlesOpacity: '星屑の明るさ',
  fxParticlesCount: '星屑の数',
  fxGlint: '杖・装飾グレア (Glint)',
  fxGlintOpacity: 'グレアの強さ',
  cameraCardTitle: 'カメラ (Pan / Zoom / 視差)',
  cameraEnable: 'カメラ揺れを有効化',
  cameraPanX: '水平パン Pan X',
  cameraPanY: '垂直パン Pan Y',
  cameraZoom: 'ズーム振幅',
  cameraParallax: 'マウス視差強度',
  entranceCardTitle: 'SSR 登場演出',
  entranceEnable: '登場演出を有効化',
  entranceDuration: '演出時間',
  entranceZoomFrom: '開始ズーム倍率',
  entranceFlash: '聖光フラッシュ強度',
  entrancePreviewBtn: '✨ SSR 登場演出をプレビュー',
  projectCardTitle: 'プロジェクト設定',
  projectNameLabel: '作品名',
  projectResolution: '解像度',
  loopDuration: 'ループ周期',
  secondsUnit: (v) => `${v.toFixed(1)} 秒`,
  saveJsonBtn: '💾 JSON 保存',
  loadJsonBtn: '📂 JSON 読込',
  exportCardTitle: '60fps 動画 ＆ 静止画出力',
  exportIncludeEntrance: 'SSR 登場演出を含める',
  exportWebmBtn: '🎬 60fps ループ動画を書き出す (.webm)',
  exportPngBtn: '📷 現在フレームを PNG 出力',
  skillTipHtml:
    '<b>再利用可能な Antigravity Skill：</b><br/>新しい静止画イラストを Antigravity に渡して <code>jeff-live2d-skill</code> を呼び出すだけで、透過パーツ分解から <code>project.json</code> 生成まで自動化できます。',
  errProjectNotFound: (p) => `プロジェクトが見つかりません：${p}/project.json`,
  errLoadFailed: (m) => `読み込みに失敗しました：${m}`,
  presets: {
    hair_silk: '髪束ウェーブ（伸縮防止）',
    skirt_sway: 'スカート柔らか揺れ',
    ribbon_flutter: 'リボン軽風フラッター',
    body_breath: '胴体の穏やかな呼吸',
    head_gentle: '頭部剛体チルト（無変形）',
    weapon_float: '杖・武器の微浮遊',
    static_bg: '静止背景（視差のみ）',
  },
  demoProjectName: '星律大聖堂 · 銀髪の星詠み (20層)',
  layerLabels: {
    '01_bg_cathedral': '01 大聖堂ローズウィンドウ背景',
    '02_veil_back': '02 星空ベールマント',
    '03a_hair_back_core': '03a 後ろ髪・ベース層',
    '03c_hair_back_left_curls': '03b 後ろ髪・左下カール',
    '03b_hair_back_left_wing': '03c 後ろ髪・左上ウィング',
    '03d_hair_back_right': '03d 後ろ髪・右なびき束',
    '04_body_base': '04 胴体＆ドレス（胸部呼吸）',
    '05_skirt_lower': '05 ゴシック多層スカート',
    '06_head_face': '06 頭部＆顔',
    '07_blink_closed': '07 閉じ目まばたき差分',
    '08a_hair_crown_pin': '08a 頭頂髪＆三日月髪飾り',
    '08b1_bang_left': '08b1 前髪・左斜め束',
    '08b2_bang_mid_l': '08b2 前髪・中央左メイン',
    '08b3_bang_mid_r': '08b3 前髪・中央右カーブ',
    '08b4_bang_right': '08b4 前髪・右細束',
    '08c_hair_side_l': '08c 左サイド髪',
    '08d_hair_side_r': '08d 右サイド髪',
    '10_staff_hands': '10 天球儀の杖＆両手',
    '11_arms_over_staff': '11 右前腕＆袖口（杖より前面）',
    '09_bow_ribbons': '12 胸元リボン＆帯（最前面）',
    // 蒼穹の槍騎士 (41層)
    '07a_head_face': '07a 頭部＆笑顔の顔',
    '04a_ribbon_back_r_upper': '04a 背面リボン・右上なびき',
    '04b_ribbon_back_r_wide': '04b 背面リボン・右ワイド帯',
    '04c_belt_strap_right': '04c 腰ベルトストラップ＆バックル',
    '04f_jacket_back_inner': '04f 透過ジャケット・背面裏地',
    '04g_back_arm_hand': '04g 後ろに伸ばした左手',
    '04h_jacket_r_sleeve': '04h 透過ジャケット・右袖',
    '01a_twintail_left_full': '01a 左ツインテ・6ボーンS字曲線',
    '02a_twintail_right_full': '02a 右ツインテ・6ボーンS字曲線',
    '04d_ribbon_left_full': '04d 左ブルーリボン・6ボーン波打',
    '08b_side_lock_left': '08b 左サイド髪・一体ウェーブ',
    '08c_side_lock_right': '08c 右サイド髪・一体ウェーブ',
    '08d_forehead_bangs': '08d 前髪・一体マルチウェーブ',
    '01a_twintail_l_far_arc': '01a 左ツインテ・最外周アーク',
    '01b_twintail_l_top_whisp_r': '01b 左ツインテ・上部フェザー束',
    '01c_twintail_l_back_crest': '01c 左ツインテ・S字クレスト波',
    '01d_twintail_l_lower_ribbon': '01d 左ツインテ・下部ループ束',
    '01e_twintail_l_main_body': '01e 左ツインテ・メイン白銀ウェーブ',
    '02a_twintail_r_upper_whip': '02a 右ツインテ・上部ウィップ束',
    '02b_twintail_r_inner_curls': '02b 右ツインテ・内側シアンカール',
    '02c_twintail_r_outer_cascade': '02c 右ツインテ・外側カスケード',
    '02d_twintail_r_lower_ribbon': '02d 右ツインテ・下部ロングループ',
    '02e_twintail_r_main_body': '02e 右ツインテ・メイン白銀ウェーブ',
    '02f_twintail_r_star_ribbon': '02f 右星ヘアピン・ミニリボン',
    '03a_hair_neck_left': '03a 襟足髪・左シャドウ束',
    '03b_hair_neck_right': '03b 襟足髪・右シャドウ束',
    '05a_leg_right_long': '05a 伸ばした右脚＆サンダル',
    '05b_leg_left_bent': '05b 手前曲げ膝左脚＆サンダル',
    '05c_thigh_garter': '05c 太ももタクティカルストラップ',
    '05d_torso_swimsuit': '05d 胴体＆競泳水着（胸部呼吸）',
    '05e_chest_star_harness': '05e 胸元スター菱晶＆Xハーネス',
    '05f_waist_bow_r': '05f 右腰ホワイトリボン',
    '05h_waist_bow_l_tails': '05h 左腰ホワイトリボン垂れ',
    '05g_waist_bow_l_knot': '05g 左腰リボン結び目',
    '06a_jacket_r_front_flap': '06a 透過ジャケット・右フロント',
    '06b_jacket_l_bottom_hem': '06b 透過ジャケット・左下ポケット',
    '04e_ribbon_left_tail': '04e 左ブルーリボン・燕尾先端',
    '04d_ribbon_left_upper': '04d 左ブルーリボン・前景アーク',
    '06c_jacket_l_sleeve': '06c 透過ジャケット・前景左袖',
    '06d_jacket_l_collar_lapel': '06d 透過ジャケット・左襟ラペル',
    '06e_jacket_zipper_charm': '06e シルバーチャームジッパー',
    '07b_eye_sparkle': '07b 蒼瞳ハイライト輝き（脈動）',
    '07c_blink_closed': '07c 精密まばたき差分',
    '08a_hair_crown_top': '08a 前髪・頭頂クラウン',
    '08b_side_lock_l_outer': '08b 左サイド・外側フェザー束',
    '08c_side_lock_l_inner': '08c 左サイド・ロングシアン毛先',
    '08d_side_lock_r_inner': '08d 右サイド・ロングシアン毛先',
    '08e_side_lock_r_outer': '08e 右サイド・外ハネ束',
    '08f0_bang_root_base': '08f0 前髪・バイザー下ベース',
    '08f1_bang_left': '08f1 前髪・左束',
    '08f2_bang_mid_l': '08f2 前髪・中央左メイン',
    '08f3_bang_mid_r': '08f3 前髪・中央右M字束',
    '08f4_bang_right': '08f4 前髪・右束',
    '08g_holographic_visor': '08g ホログラム透過サンバイザー',
    '01f_twintail_l_star_clip': '01f 左クリスタル星ヘアピン',
    '02g_twintail_r_star_clip': '02g 右クリスタル星ヘアピン',
    '09a_lance_shaft_rear': '09a 聖槍・メタリック後部シャフト',
    '09c_lance_core_sapphire': '09c 聖槍・サファイアコア刃心',
    '09b_lance_blade_outer': '09b 聖槍・氷晶ブレード＆銀翼鍔',
    '09d_lance_runes_glow': '09d 聖槍・発光ルーン紋様（脈動）',
    '09e_lance_gems_glow': '09e 聖槍・菱形クリスタル輝き',
    '09f_fg_gripping_hand': '09f 最前景・槍を握る右手',
  },
};

const DICT: Record<Lang, Translations> = { en: EN, zh: ZH, ja: JA };
const STORAGE_KEY = 'jeff_live2d_lang';

function resolveInitialLang(): Lang {
  try {
    const urlLang = new URLSearchParams(window.location.search).get('lang')?.toLowerCase();
    if (urlLang === 'en' || urlLang === 'zh' || urlLang === 'ja') return urlLang;
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'en' || saved === 'zh' || saved === 'ja') return saved;
    const nav = (navigator.language || '').toLowerCase();
    if (nav.startsWith('zh')) return 'zh';
    if (nav.startsWith('ja')) return 'ja';
  } catch {
    // Ignore storage errors in restricted contexts
  }
  return 'en';
}

let currentLang: Lang = resolveInitialLang();

export function getLang(): Lang {
  return currentLang;
}

export function setLang(lang: Lang): void {
  currentLang = lang;
  try {
    localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // Ignore storage errors
  }
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : lang === 'ja' ? 'ja' : 'en';
  document.title = DICT[lang].docTitle;
}

export function t(): Translations {
  return DICT[currentLang];
}

export function getLocalizedLayerLabel(id: string, fallback: string): string {
  return DICT[currentLang].layerLabels[id] ?? fallback;
}

export function getLocalizedProjectName(slug: string, fallback: string): string {
  if (slug === 'azure-valkyrie') {
    return currentLang === 'zh'
      ? '苍穹枪骑 · 蔚蓝星海 (41层零裂缝版)'
      : currentLang === 'ja'
        ? '蒼穹の槍騎士 · クリスタルランス SSR (41層透過)'
        : 'Azure Sky Valkyrie · Crystal Lance SSR (41 Layers)';
  }
  if (slug === 'astral-cantor-v2') {
    return DICT[currentLang].demoProjectName;
  }
  return fallback;
}
