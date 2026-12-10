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
  charSummerBtn: string;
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
  fxGlintShort: '⚡ Glint',
  whiteBgEnable: '⬜ White BG Check (Hide Scene)',
  whiteBgRestore: '🌙 Restore Scene Background',
  whiteBgTitle: 'Replace background with pure white for edge alpha QA',
  charSwitcherLabel: 'Character Showcase',
  charSummerBtn: 'Azure Siren (44L)',
  charCantatrixBtn: 'Cantatrix (20L)',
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
    // Azure Tide Siren (44L)
    '01a_parasol_canopy': '01a Lace Parasol · Canopy & Ribs',
    '01b_parasol_frill_left': '01b Lace Parasol · Left Frill',
    '01c_parasol_frill_right': '01c Lace Parasol · Right Frill',
    '01d_parasol_handle': '01d Lace Parasol · Golden Handle',
    '02a_shawl_back_bridge': '02a Chiffon Shawl · Back Drape',
    '02b_shawl_left_tail': '02b Chiffon Shawl · Left Wing',
    '02c_shawl_right_tail': '02c Chiffon Shawl · Right Wing',
    '03e_hair_back_mid_curls': '03b Back Hair · Lower Center Curls',
    '03d_hair_back_left_low': '03c Back Hair · Lower Left Tips',
    '03c_hair_back_left_mid': '03d Back Hair · Mid Left Waves',
    '03b_hair_back_left_top': '03e Back Hair · Upper Left Wing',
    '03f_hair_back_right': '03f Back Hair · Right Flowing Locks',
    '04a_legs_thigh_chain': '04a Legs & Golden Thigh Chain',
    '04b_skirt_core': '04b Swimsuit Skirt · Core Waist',
    '04c_skirt_left_wing': '04c Swimsuit Skirt · Left Frill',
    '04d_skirt_right_hem': '04d Swimsuit Skirt · Right Frill',
    '04e_waist_gold_ribbon': '04e Waist Golden Bow & Ribbons',
    '05a_torso_swimsuit': '05a Torso & Bikini (Chest Breath)',
    '05b_chest_bow_knot': '05b Coral Chest Bow · Knot',
    '05c_chest_bow_tails': '05c Coral Chest Bow · Tails',
    '06a_left_arm_hand': '06a Left Forearm & Hand (Over Rod)',
    '06b_shawl_arm_wraps': '06b Chiffon Shawl · Left Arm Wrap',
    '07a_head_face': '07a Head & Face',
    '07b_blink_closed': '07b Closed-Eye Blink Patch',
    '08a_hair_crown': '08a Front Hair · Scalp Crown',
    '08f_side_lock_left': '08b Left Cheek Side Lock',
    '08g_side_lock_right': '08c Right Cheek Side Lock',
    '08b_bang_left': '08d1 Forehead · Left Bang',
    '08c_bang_mid_l': '08d2 Forehead · Mid-Left Bang',
    '08d_bang_mid_r': '08d3 Forehead · Mid-Right Bang',
    '08e_bang_right': '08d4 Forehead · Right Bang',
    '08h_hibiscus_hairpiece': '08e Hibiscus & Pearl Hairpiece',
    '08i_starfish_pin': '08f Golden Starfish Hairpin',
    '09a_right_arm_hand': '09a 3D Foreground Right Arm & Hand',
    '09b_right_wrist_bangles': '09b Right Wrist Gold & Pearl Bangles',
    '09c_shawl_right_arm_front': '09c Chiffon Shawl · Right Arm Drape',
    '10a_water_left_arc': '10a FG Sparkling Water Arc (Left)',
    '10b_water_bottom_splash': '10b FG Water Splashes (Bottom)',
    '10c_ribbon_left_fg': '10c FG Coral Satin Ribbon (Left)',
    '10d_ribbon_right_fg': '10d FG Coral Satin Ribbon (Right)',
    '10e_fg_hibiscus_flower': '10e FG Coral Hibiscus Blossom',
    '10f_floating_petals': '10f FG Floating Hibiscus Petals',
    '10g_iridescent_bubbles': '10g FG Iridescent Soap Bubbles',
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
  fxGlintShort: '⚡ 法杖扫光',
  whiteBgEnable: '⬜ 切换纯白背景（隐藏原背景）',
  whiteBgRestore: '🌙 恢复原场景背景',
  whiteBgTitle: '隐藏原背景并替换为纯白背景，方便检查边缘透明度',
  charSwitcherLabel: '角色成品切换',
  charSummerBtn: '蔚蓝汐影 (44层)',
  charCantatrixBtn: '星律圣堂 (20层)',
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
    // 蔚蓝汐影 (44层)
    '01a_parasol_canopy': '01a 蕾丝阳伞·主伞面与伞骨',
    '01b_parasol_frill_left': '01b 蕾丝阳伞·左翼荷叶边',
    '01c_parasol_frill_right': '01c 蕾丝阳伞·右翼荷叶边',
    '01d_parasol_handle': '01d 蕾丝阳伞·金色弯柄',
    '02a_shawl_back_bridge': '02a 防晒薄纱·腰后连通纱',
    '02b_shawl_left_tail': '02b 防晒薄纱·左侧飘翼',
    '02c_shawl_right_tail': '02c 防晒薄纱·右侧飘翼',
    '03e_hair_back_mid_curls': '03b 后发·中下垂落卷发',
    '03d_hair_back_left_low': '03c 后发·左下飘逸发尾',
    '03c_hair_back_left_mid': '03d 后发·左中大波浪发束',
    '03b_hair_back_left_top': '03e 后发·左上飞扬金发翼',
    '03f_hair_back_right': '03f 后发·右侧披肩金发束',
    '04a_legs_thigh_chain': '04a 双腿与金色大腿链',
    '04b_skirt_core': '04b 泳裙·核心腰带与裙身',
    '04c_skirt_left_wing': '04c 泳裙·左翼荷叶边',
    '04d_skirt_right_hem': '04d 泳裙·右翼荷叶边',
    '04e_waist_gold_ribbon': '04e 腰侧金色蝴蝶结与飘带',
    '05a_torso_swimsuit': '05a 躯干与比基尼 (胸部呼吸)',
    '05b_chest_bow_knot': '05b 胸前珊瑚红蝴蝶结',
    '05c_chest_bow_tails': '05c 胸前红蝴蝶结飘尾',
    '06a_left_arm_hand': '06a 左臂与握伞玉手 (压伞柄)',
    '06b_shawl_arm_wraps': '06b 防晒薄纱·左臂搭纱',
    '07a_head_face': '07a 头部与甜美面容',
    '07b_blink_closed': '07b 手术级双眸眨眼层',
    '08a_hair_crown': '08a 前发·头顶发冠基底',
    '08f_side_lock_left': '08b 左侧垂落长鬓角',
    '08g_side_lock_right': '08c 右侧垂落长鬓角',
    '08b_bang_left': '08d1 前额·左侧刘海束',
    '08c_bang_mid_l': '08d2 前额·中左主刘海束',
    '08d_bang_mid_r': '08d3 前额·中右主刘海束',
    '08e_bang_right': '08d4 前额·右侧刘海束',
    '08h_hibiscus_hairpiece': '08e 双朵扶桑花与珍珠发饰',
    '08i_starfish_pin': '08f 金色海星发夹',
    '09a_right_arm_hand': '09a 前景3D透视右手与五指',
    '09b_right_wrist_bangles': '09b 右腕金镯与珍珠手链',
    '09c_shawl_right_arm_front': '09c 防晒薄纱·右臂前景搭纱',
    '10a_water_left_arc': '10a 极前景·指尖水花弧线',
    '10b_water_bottom_splash': '10b 极前景·底部飞溅水浪',
    '10c_ribbon_left_fg': '10c 极前景·左侧珊瑚红丝带',
    '10d_ribbon_right_fg': '10d 极前景·右侧珊瑚红丝带',
    '10e_fg_hibiscus_flower': '10e 极前景·大朵珊瑚扶桑花',
    '10f_floating_petals': '10f 极前景·飘落扶桑花瓣群',
    '10g_iridescent_bubbles': '10g 极前景·晶莹彩虹泡泡群',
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
  fxGlintShort: '⚡ 杖グレア',
  whiteBgEnable: '⬜ 白背景チェック（背景非表示）',
  whiteBgRestore: '🌙 元の背景に戻す',
  whiteBgTitle: '境界アルファ確認のため背景を白に切り替え',
  charSwitcherLabel: 'キャラクター切替',
  charSummerBtn: '蒼穹の汐姫 (44層)',
  charCantatrixBtn: '星律大聖堂 (20層)',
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
    // 蒼穹の汐姫 (44層)
    '01a_parasol_canopy': '01a レース日傘・傘面＆骨',
    '01b_parasol_frill_left': '01b レース日傘・左フリル',
    '01c_parasol_frill_right': '01c レース日傘・右フリル',
    '01d_parasol_handle': '01d レース日傘・ゴールド柄',
    '02a_shawl_back_bridge': '02a 透過ショール・背面',
    '02b_shawl_left_tail': '02b 透過ショール・左なびき',
    '02c_shawl_right_tail': '02c 透過ショール・右なびき',
    '03e_hair_back_mid_curls': '03b 後ろ髪・中央下カール',
    '03d_hair_back_left_low': '03c 後ろ髪・左下毛先',
    '03c_hair_back_left_mid': '03d 後ろ髪・左中ウェーブ',
    '03b_hair_back_left_top': '03e 後ろ髪・左上ウィング',
    '03f_hair_back_right': '03f 後ろ髪・右なびき束',
    '04a_legs_thigh_chain': '04a 脚＆ゴールドチェーン',
    '04b_skirt_core': '04b 水着スカート・コア',
    '04c_skirt_left_wing': '04c 水着スカート・左フリル',
    '04d_skirt_right_hem': '04d 水着スカート・右フリル',
    '04e_waist_gold_ribbon': '04e 腰ゴールドリボン＆紐',
    '05a_torso_swimsuit': '05a 胴体＆ビキニ（胸部呼吸）',
    '05b_chest_bow_knot': '05b 胸元コーラルリボン結び目',
    '05c_chest_bow_tails': '05c 胸元コーラルリボン垂れ',
    '06a_left_arm_hand': '06a 左腕＆日傘を持つ手',
    '06b_shawl_arm_wraps': '06b 透過ショール・左腕掛け',
    '07a_head_face': '07a 頭部＆笑顔の顔',
    '07b_blink_closed': '07b 精密まばたき差分',
    '08a_hair_crown': '08a 前髪・頭頂ベース',
    '08f_side_lock_left': '08b 左サイド髪',
    '08g_side_lock_right': '08c 右サイド髪',
    '08b_bang_left': '08d1 前髪・左束',
    '08c_bang_mid_l': '08d2 前髪・中央左メイン',
    '08d_bang_mid_r': '08d3 前髪・中央右メイン',
    '08e_bang_right': '08d4 前髪・右束',
    '08h_hibiscus_hairpiece': '08e ハイビスカス＆真珠髪飾り',
    '08i_starfish_pin': '08f ゴールドヒトデ髪留め',
    '09a_right_arm_hand': '09a 手前3Dパース右腕＆手',
    '09b_right_wrist_bangles': '09b 右手首ゴールド＆真珠ブレス',
    '09c_shawl_right_arm_front': '09c 透過ショール・右腕前面',
    '10a_water_left_arc': '10a 前景・左水しぶきアーク',
    '10b_water_bottom_splash': '10b 前景・下部水しぶき',
    '10c_ribbon_left_fg': '10c 前景・左コーラルリボン',
    '10d_ribbon_right_fg': '10d 前景・右コーラルリボン',
    '10e_fg_hibiscus_flower': '10e 前景・大輪ハイビスカス',
    '10f_floating_petals': '10f 前景・舞う花びら群 (3D)',
    '10g_iridescent_bubbles': '10g 前景・虹色シャボン玉 (3D)',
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
  if (slug === 'summer-siren') {
    return currentLang === 'zh'
      ? '蔚蓝汐影 · 夏日限定泳装 (44层透明底)'
      : currentLang === 'ja'
        ? '蒼穹の汐姫 · サマー水着 SSR (44層透過)'
        : 'Azure Tide Siren · Summer SSR (44 Layers)';
  }
  if (slug === 'astral-cantor-v2') {
    return DICT[currentLang].demoProjectName;
  }
  return fallback;
}
