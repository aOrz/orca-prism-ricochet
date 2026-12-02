// Prism Ricochet - Zero-Dependency Strongly-Typed i18n (zh / en / ja)
export const SUPPORTED_LOCALES = ['zh', 'en', 'ja'];
export const LOCALE_PREFS = ['auto', 'zh', 'en', 'ja'];
export const HTML_LANG_BY_LOCALE = {
    zh: 'zh-CN',
    en: 'en',
    ja: 'ja'
};
const ZH_MESSAGES = {
    // App & Page
    'app.pageTitle': '棱镜弹射 · Prism Ricochet',
    'app.brand': '棱镜弹射',
    // Language Switcher
    'lang.ariaLabel': '选择界面语言',
    'lang.auto': 'Auto',
    'lang.zh': '中文',
    'lang.en': 'EN',
    'lang.ja': '日本語',
    'lang.autoTitle': '自动检测系统语言（当前：{lang}）',
    // Modes
    'mode.endless': '无尽模式',
    'mode.daily': '每日挑战',
    // HUD
    'hud.modeDaily': '每日 {date}',
    'hud.wave': '波次',
    'hud.score': '分数',
    'hud.combo': '连击',
    'hud.photons': '光子',
    'hud.damage': '伤害 {value}',
    'hud.shield': '护盾 {value}',
    'hud.danger': '⚠ 危急',
    'hud.bestWave': '最高 W{wave}',
    // Controls Bar
    'controls.speed': '倍速',
    'controls.speedTitle': '切换弹射倍速 (Space)',
    'controls.recall': '召回',
    'controls.recallTitle': '召回全部光子 (R)',
    'controls.build': '构筑',
    'controls.buildTitle': '查看已选遗物与构筑 (B)',
    'controls.soundOn': '音效',
    'controls.soundMuted': '已静音',
    'controls.muteTitle': '开启/静音音效 (M)',
    'controls.menu': '菜单',
    'controls.menuTitle': '打开主菜单 / 新对局',
    // Menu Overlay
    'menu.title': '棱镜弹射 · Prism Ricochet',
    'menu.subtitle': '纯回合光学肉鸽 · 随时切回写代码零惩罚',
    'menu.closeAria': '返回当前对局',
    'menu.resumeInfo': '{mode} · {core} · W{wave}',
    'menu.resumeScore': '{score} 分',
    'menu.resumeBtn': '继续上次对局',
    'menu.modeAria': '选择游戏模式',
    'menu.recEndless': '最高 W{wave} · {score}',
    'menu.recDailyPlayed': '{date} · W{wave}',
    'menu.recDailySeed': '{date} 固定种子',
    'menu.startNew': '开始新对局',
    // Upgrade Modal
    'upgrade.titleDefault': '棱镜强化 · 三选一',
    'upgrade.titleRelic': '金色棱镜核心 · 额外强化',
    'upgrade.titleWave': '波次 {wave} 突破 · 三选一',
    'upgrade.subtitle': '选择 1 项光学模组构筑流派（点击或按 1 / 2 / 3）',
    'upgrade.stackDelta': 'Lv.{from}→{to}',
    // Build Drawer
    'build.title': '当前光学构筑',
    'build.coreSummary': '{core}（{tagline}）',
    'build.statPhotons': '光子数量',
    'build.photonCount': '{count} 颗',
    'build.statDamage': '基础伤害',
    'build.statCrit': '暴击概率',
    'build.statShields': '底部护盾',
    'build.shortcutsTitle': '操作与快捷键：',
    'build.shortcutsAim': '拖拽瞄准，拉回底部取消；',
    'build.shortcutsSpeed': '切换 1x/2x/4x；',
    'build.shortcutsRecall': '一键召回；',
    'build.shortcutsMute': '静音；',
    'build.shortcutsPick': '快速选择强化。',
    // Relics
    'relics.empty': '尚未获得强化模组（每 3 波或击碎金色棱镜核心触发三选一）',
    'relics.level': 'Lv.{count}',
    // Game Over Modal
    'gameover.title': '光学阵列过载',
    'gameover.modeEndless': '无尽模式 · {core}',
    'gameover.modeDaily': '每日挑战 {date} · {core}',
    'gameover.newRecord': '新纪录!',
    'gameover.statWave': '抵达波次',
    'gameover.statScore': '本局总分',
    'gameover.statCombo': '最高连击',
    'gameover.statBest': '历史最高',
    'gameover.waveValue': 'Wave {wave}',
    'gameover.comboValue': '{combo} 连击',
    'gameover.bestValue': 'W{wave} · {score}',
    'gameover.relicsHeading': '本局构筑遗物',
    'gameover.retry': '原核心再来一局',
    'gameover.switchMode': '切换模式/核心',
    // Common
    'common.close': '关闭',
    // Canvas & Floating Combat Text
    'canvas.ariaLabel': '棱镜弹射游戏画布',
    'canvas.aimHint': '按住拖拽瞄准 · 松手发射光子',
    'canvas.cancelAim': '松手取消发射',
    'canvas.bonusUpgrade': '+棱镜强化!',
    'canvas.orbGain': '+1 球',
    'canvas.shieldSave': '护盾触发 · 危机解除!',
    'canvas.boardClear': '全清奖励 +{bonus}!',
    // Archetypes
    'archetype.split': '分裂流',
    'archetype.laser': '激光流',
    'archetype.blast': '爆破流',
    'archetype.frost': '冰霜流',
    'archetype.ballistics': '弹道流',
    // Starter Prism Cores
    'core.scatter.name': '散射核心',
    'core.scatter.tagline': '高弹幕 · 分光连击',
    'core.scatter.desc': '初始 +4 颗光子球（共 9 颗），自带 1 层「回响光子」：每 14 连击折射出额外子光子。',
    'core.beam.name': '聚光核心',
    'core.beam.tagline': '激光穿透 · 整行扫射',
    'core.beam.desc': '初始基础伤害 +1，自带 1 层「首球聚光」：每回合首颗光子首次命中触发横向贯穿激光。',
    'core.nova.name': '超新星核心',
    'core.nova.tagline': '连锁爆破 · 护盾容错',
    'core.nova.desc': '自带 1 层「超新星爆裂」与 1 层底部护盾：击碎砖块触发周围脉冲溅射。',
    // 16 Upgrades
    'upgrade.prism_split.name': '分光折射',
    'upgrade.prism_split.desc': '命中 18% (+10%/层) 概率折射出 1 颗临时子光子（存在 4 次弹射）',
    'upgrade.diamond_amplify.name': '菱镜共振',
    'upgrade.diamond_amplify.desc': '命中菱形棱镜额外折射 +1 (+1/层) 颗子光子，且子光子伤害 +35%',
    'upgrade.cascade_echo.name': '回响光子',
    'upgrade.cascade_echo.desc': '每累计 14 次连击（每层 -3 次），从撞击点分裂出额外追踪子光子',
    'upgrade.first_laser.name': '首球聚光',
    'upgrade.first_laser.desc': '每回合前 1 (+1/层) 颗光子首次命中砖块时，激发横向穿透激光扫射整行',
    'upgrade.vertical_pulse.name': '纵贯光束',
    'upgrade.vertical_pulse.desc': '每累计 11 次命中（每层 -2 次），向命中列发射纵向穿透激光',
    'upgrade.laser_overcharge.name': '激光过载',
    'upgrade.laser_overcharge.desc': '所有激光伤害 +65%/层，并对命中的砖块施加易伤（承受伤害 +25%）',
    'upgrade.nova_shatter.name': '超新星爆裂',
    'upgrade.nova_shatter.desc': '击碎砖块触发周围 3×3 能量冲击波，造成 3×基础伤害 (+2×/层) 溅射',
    'upgrade.thermal_burn.name': '灼热余辉',
    'upgrade.thermal_burn.desc': '命中施加灼烧：每回合结束时灼烧砖块自动扣除 2×基础伤害 (+1.5×/层)',
    'upgrade.chain_detonate.name': '链式殉爆',
    'upgrade.chain_detonate.desc': '灼烧中的砖块被击碎时，向相邻格传播灼烧并追加范围脉冲',
    'upgrade.cryo_prism.name': '绝对零度',
    'upgrade.cryo_prism.desc': '命中 24% (+12%/层) 概率冻结砖块，冻结砖块本回合结束时不会下落',
    'upgrade.brittle_shatter.name': '脆冰裂解',
    'upgrade.brittle_shatter.desc': '对冻结中的砖块造成 +60% (+45%/层) 额外伤害，并在暴击时传播冻结',
    'upgrade.gravity_well.name': '重力停滞场',
    'upgrade.gravity_well.desc': '每 3 回合（2 层为每 2 回合），自动冻结最底部的 2 行危险砖块',
    'upgrade.photon_pack.name': '光子扩容',
    'upgrade.photon_pack.desc': '永久增加 +3 颗发射光子球，火力更密集',
    'upgrade.high_energy.name': '高能聚焦',
    'upgrade.high_energy.desc': '所有光子基础伤害永久 +1，暴击与技能收益同步放大',
    'upgrade.critical_lens.name': '暴击透镜',
    'upgrade.critical_lens.desc': '22% (+14%/层) 概率触发 2.2× 暴击伤害，击杀时直接穿透不反弹',
    'upgrade.aegis_barrier.name': '棱镜护盾',
    'upgrade.aegis_barrier.desc': '立即获得 +1 层底部护盾（最多 3 层）：挡住一次触底危机并气化底行砖块'
};
const EN_MESSAGES = {
    // App & Page
    'app.pageTitle': 'Prism Ricochet',
    'app.brand': 'Prism Ricochet',
    // Language Switcher
    'lang.ariaLabel': 'Select display language',
    'lang.auto': 'Auto',
    'lang.zh': '中文',
    'lang.en': 'EN',
    'lang.ja': '日本語',
    'lang.autoTitle': 'Auto-detect language (active: {lang})',
    // Modes
    'mode.endless': 'Endless',
    'mode.daily': 'Daily Run',
    // HUD
    'hud.modeDaily': 'Daily {date}',
    'hud.wave': 'Wave',
    'hud.score': 'Score',
    'hud.combo': 'Combo',
    'hud.photons': 'Photons',
    'hud.damage': 'DMG {value}',
    'hud.shield': 'SHD {value}',
    'hud.danger': '⚠ DANGER',
    'hud.bestWave': 'Best W{wave}',
    // Controls Bar
    'controls.speed': 'Speed',
    'controls.speedTitle': 'Cycle ricochet speed (Space)',
    'controls.recall': 'Recall',
    'controls.recallTitle': 'Recall all photons (R)',
    'controls.build': 'Build',
    'controls.buildTitle': 'Inspect build & relics (B)',
    'controls.soundOn': 'Sound',
    'controls.soundMuted': 'Muted',
    'controls.muteTitle': 'Toggle sound effects (M)',
    'controls.menu': 'Menu',
    'controls.menuTitle': 'Open main menu / new run',
    // Menu Overlay
    'menu.title': 'Prism Ricochet',
    'menu.subtitle': 'Turn-based optical roguelite · Pause anytime',
    'menu.closeAria': 'Return to current run',
    'menu.resumeInfo': '{mode} · {core} · W{wave}',
    'menu.resumeScore': '{score} pts',
    'menu.resumeBtn': 'Resume Last Run',
    'menu.modeAria': 'Select game mode',
    'menu.recEndless': 'Best W{wave} · {score}',
    'menu.recDailyPlayed': '{date} · W{wave}',
    'menu.recDailySeed': '{date} · Seed',
    'menu.startNew': 'Start New Run',
    // Upgrade Modal
    'upgrade.titleDefault': 'Prism Upgrade · Pick 1',
    'upgrade.titleRelic': 'Golden Relic Core · Bonus Mod',
    'upgrade.titleWave': 'Wave {wave} Cleared · Pick 1',
    'upgrade.subtitle': 'Choose 1 optical module for your build (click or press 1 / 2 / 3)',
    'upgrade.stackDelta': 'Lv.{from}→{to}',
    // Build Drawer
    'build.title': 'Current Optical Build',
    'build.coreSummary': '{core} ({tagline})',
    'build.statPhotons': 'Photons',
    'build.photonCount': '{count}',
    'build.statDamage': 'Base DMG',
    'build.statCrit': 'Crit Chance',
    'build.statShields': 'Aegis Shields',
    'build.shortcutsTitle': 'Controls & Shortcuts:',
    'build.shortcutsAim': 'Drag to aim, pull back to bottom to cancel; ',
    'build.shortcutsSpeed': 'cycle 1x/2x/4x; ',
    'build.shortcutsRecall': 'recall volley; ',
    'build.shortcutsMute': 'mute; ',
    'build.shortcutsPick': 'quick-pick upgrade.',
    // Relics
    'relics.empty': 'No optical mods yet (draft 1 of 3 every 3 waves or by shattering a Golden Core)',
    'relics.level': 'Lv.{count}',
    // Game Over Modal
    'gameover.title': 'Optical Array Overload',
    'gameover.modeEndless': 'Endless · {core}',
    'gameover.modeDaily': 'Daily {date} · {core}',
    'gameover.newRecord': 'NEW BEST!',
    'gameover.statWave': 'Wave Reached',
    'gameover.statScore': 'Final Score',
    'gameover.statCombo': 'Best Combo',
    'gameover.statBest': 'All-Time Best',
    'gameover.waveValue': 'Wave {wave}',
    'gameover.comboValue': '{combo} hits',
    'gameover.bestValue': 'W{wave} · {score}',
    'gameover.relicsHeading': 'Run Optical Modules',
    'gameover.retry': 'Play Again',
    'gameover.switchMode': 'Mode & Core',
    // Common
    'common.close': 'Close',
    // Canvas & Floating Combat Text
    'canvas.ariaLabel': 'Prism Ricochet game board',
    'canvas.aimHint': 'Drag to aim · Release to fire',
    'canvas.cancelAim': 'Release to cancel',
    'canvas.bonusUpgrade': '+PRISM MOD!',
    'canvas.orbGain': '+1 ORB',
    'canvas.shieldSave': 'SHIELD SAVED!',
    'canvas.boardClear': 'CLEAR +{bonus}!',
    // Archetypes
    'archetype.split': 'Split',
    'archetype.laser': 'Laser',
    'archetype.blast': 'Blast',
    'archetype.frost': 'Frost',
    'archetype.ballistics': 'Ballistics',
    // Starter Prism Cores
    'core.scatter.name': 'Scatter Core',
    'core.scatter.tagline': 'Volley · Split Combos',
    'core.scatter.desc': 'Starts with +4 photons (9 total) and Lv.1 Cascade Echo: refracts a bonus mini-photon every 14 combo hits.',
    'core.beam.name': 'Beam Core',
    'core.beam.tagline': 'Piercing Row Lasers',
    'core.beam.desc': 'Starts with +1 base DMG and Lv.1 Lead Beam: first photon hit each turn fires a piercing row laser.',
    'core.nova.name': 'Nova Core',
    'core.nova.tagline': 'Splash Blast · Aegis Shield',
    'core.nova.desc': 'Starts with Lv.1 Nova Shatter and 1 bottom shield: shattering bricks unleashes a 3×3 shockwave.',
    // 16 Upgrades
    'upgrade.prism_split.name': 'Prism Split',
    'upgrade.prism_split.desc': '18% (+10%/stack) chance on hit to refract 1 temporary mini-photon (4 bounces).',
    'upgrade.diamond_amplify.name': 'Diamond Resonance',
    'upgrade.diamond_amplify.desc': 'Diamond prisms refract +1 (+1/stack) extra mini-photon, and mini-photon DMG +35%.',
    'upgrade.cascade_echo.name': 'Cascade Echo',
    'upgrade.cascade_echo.desc': 'Every 14 combo hits (-3/stack), split an extra mini-photon from the impact point.',
    'upgrade.first_laser.name': 'Lead Beam',
    'upgrade.first_laser.desc': 'First 1 (+1/stack) photon each turn fires a piercing horizontal row laser on hit.',
    'upgrade.vertical_pulse.name': 'Vertical Pulse',
    'upgrade.vertical_pulse.desc': 'Every 11 hits (-2/stack), fire a piercing vertical laser down the struck column.',
    'upgrade.laser_overcharge.name': 'Laser Overcharge',
    'upgrade.laser_overcharge.desc': 'All laser DMG +65%/stack and inflict Vulnerable (+25% damage taken) on hit.',
    'upgrade.nova_shatter.name': 'Nova Shatter',
    'upgrade.nova_shatter.desc': 'Shattering a brick emits a 3×3 shockwave dealing 3× (+2×/stack) base DMG.',
    'upgrade.thermal_burn.name': 'Thermal Burn',
    'upgrade.thermal_burn.desc': 'Hits apply Burn, dealing 2× (+1.5×/stack) base DMG to burning bricks each turn end.',
    'upgrade.chain_detonate.name': 'Chain Detonate',
    'upgrade.chain_detonate.desc': 'Shattering a burning brick spreads Burn to neighbors with a bonus blast pulse.',
    'upgrade.cryo_prism.name': 'Cryo Prism',
    'upgrade.cryo_prism.desc': '24% (+12%/stack) chance on hit to Freeze bricks, halting their descent for 1 turn.',
    'upgrade.brittle_shatter.name': 'Brittle Shatter',
    'upgrade.brittle_shatter.desc': 'Deal +60% (+45%/stack) bonus DMG to Frozen bricks; crits spread Freeze nearby.',
    'upgrade.gravity_well.name': 'Gravity Stasis',
    'upgrade.gravity_well.desc': 'Every 3 turns (every 2 at Lv.2), auto-Freeze the lowest 2 rows of threat bricks.',
    'upgrade.photon_pack.name': 'Photon Pack',
    'upgrade.photon_pack.desc': 'Permanently add +3 photons to every volley for denser ricochet firepower.',
    'upgrade.high_energy.name': 'High-Energy Focus',
    'upgrade.high_energy.desc': 'Permanently increase base photon DMG by +1, scaling crits and mod effects too.',
    'upgrade.critical_lens.name': 'Critical Lens',
    'upgrade.critical_lens.desc': '22% (+14%/stack) chance for 2.2× crit DMG; lethal crits pierce straight through.',
    'upgrade.aegis_barrier.name': 'Aegis Barrier',
    'upgrade.aegis_barrier.desc': 'Gain +1 bottom shield (max 3): blocks a breach and vaporizes the bottom rows.'
};
const JA_MESSAGES = {
    // App & Page
    'app.pageTitle': 'プリズム・リコシェ · Prism Ricochet',
    'app.brand': 'プリズム・リコシェ',
    // Language Switcher
    'lang.ariaLabel': '表示言語を選択',
    'lang.auto': 'Auto',
    'lang.zh': '中文',
    'lang.en': 'EN',
    'lang.ja': '日本語',
    'lang.autoTitle': '言語を自動検出（現在：{lang}）',
    // Modes
    'mode.endless': 'エンドレス',
    'mode.daily': 'デイリー挑戦',
    // HUD
    'hud.modeDaily': 'デイリー {date}',
    'hud.wave': 'ウェーブ',
    'hud.score': 'スコア',
    'hud.combo': 'コンボ',
    'hud.photons': '光子',
    'hud.damage': '攻撃 {value}',
    'hud.shield': '盾 {value}',
    'hud.danger': '⚠ 危険',
    'hud.bestWave': '最高 W{wave}',
    // Controls Bar
    'controls.speed': '速度',
    'controls.speedTitle': '反射速度を切替 (Space)',
    'controls.recall': '回収',
    'controls.recallTitle': '全光子を即時回収 (R)',
    'controls.build': 'ビルド',
    'controls.buildTitle': '現在のビルドと遺物を確認 (B)',
    'controls.soundOn': '音声',
    'controls.soundMuted': '消音',
    'controls.muteTitle': '効果音のオン/オフ (M)',
    'controls.menu': 'メニュー',
    'controls.menuTitle': 'メインメニュー / 新規開始',
    // Menu Overlay
    'menu.title': 'プリズム・リコシェ',
    'menu.subtitle': 'ターン制光学ローグライト・いつでも中断OK',
    'menu.closeAria': 'プレイに戻る',
    'menu.resumeInfo': '{mode} · {core} · W{wave}',
    'menu.resumeScore': '{score} pt',
    'menu.resumeBtn': '前回の続きから再開',
    'menu.modeAria': 'ゲームモードを選択',
    'menu.recEndless': '最高 W{wave} · {score}',
    'menu.recDailyPlayed': '{date} · W{wave}',
    'menu.recDailySeed': '{date} シード',
    'menu.startNew': '新しく始める',
    // Upgrade Modal
    'upgrade.titleDefault': 'プリズム強化・3択',
    'upgrade.titleRelic': '黄金プリズム核・ボーナス強化',
    'upgrade.titleWave': 'Wave {wave} 突破・3択強化',
    'upgrade.subtitle': '光学モジュールを1つ選択（クリックまたは 1 / 2 / 3 キー）',
    'upgrade.stackDelta': 'Lv.{from}→{to}',
    // Build Drawer
    'build.title': '現在の光学ビルド',
    'build.coreSummary': '{core}（{tagline}）',
    'build.statPhotons': '光子数',
    'build.photonCount': '{count}発',
    'build.statDamage': '基礎攻撃',
    'build.statCrit': '会心率',
    'build.statShields': '底部シールド',
    'build.shortcutsTitle': '操作とショートカット：',
    'build.shortcutsAim': 'ドラッグで照準、下端へ戻してキャンセル；',
    'build.shortcutsSpeed': '1x/2x/4x 切替；',
    'build.shortcutsRecall': '光子回収；',
    'build.shortcutsMute': '消音；',
    'build.shortcutsPick': '強化を即選択。',
    // Relics
    'relics.empty': '強化モジュール未取得（3ウェーブ毎、または黄金プリズム破壊で3択発生）',
    'relics.level': 'Lv.{count}',
    // Game Over Modal
    'gameover.title': '光学アレイ過負荷',
    'gameover.modeEndless': 'エンドレス · {core}',
    'gameover.modeDaily': 'デイリー {date} · {core}',
    'gameover.newRecord': '新記録!',
    'gameover.statWave': '到達ウェーブ',
    'gameover.statScore': '最終スコア',
    'gameover.statCombo': '最大コンボ',
    'gameover.statBest': '自己ベスト',
    'gameover.waveValue': 'Wave {wave}',
    'gameover.comboValue': '{combo} 連鎖',
    'gameover.bestValue': 'W{wave} · {score}',
    'gameover.relicsHeading': '今回の光学モジュール',
    'gameover.retry': '同じコアで再戦',
    'gameover.switchMode': 'モード/コア変更',
    // Common
    'common.close': '閉じる',
    // Canvas & Floating Combat Text
    'canvas.ariaLabel': 'プリズム・リコシェのゲーム盤面',
    'canvas.aimHint': 'ドラッグで照準・離して発射',
    'canvas.cancelAim': '離してキャンセル',
    'canvas.bonusUpgrade': '+プリズム強化!',
    'canvas.orbGain': '+1 光子',
    'canvas.shieldSave': 'シールド発動・危機回避!',
    'canvas.boardClear': '全消し +{bonus}!',
    // Archetypes
    'archetype.split': '分裂系',
    'archetype.laser': 'レーザー系',
    'archetype.blast': '爆破系',
    'archetype.frost': '氷結系',
    'archetype.ballistics': '弾道系',
    // Starter Prism Cores
    'core.scatter.name': '散乱コア',
    'core.scatter.tagline': '高弾幕・分光連鎖',
    'core.scatter.desc': '初期光子+4（計9発）、Lv.1「残響光子」搭載：14コンボ毎に子光子を追加屈折。',
    'core.beam.name': '集光コア',
    'core.beam.tagline': '貫通レーザー・横一掃',
    'core.beam.desc': '初期攻撃+1、Lv.1「先鋒レーザー」搭載：各ターン最初の命中で横貫通レーザーを発射。',
    'core.nova.name': '超新星コア',
    'core.nova.tagline': '連鎖爆破・シールド保険',
    'core.nova.desc': 'Lv.1「超新星爆裂」と底部シールド1枚を初期装備：破壊時に周囲3×3へ衝撃波。',
    // 16 Upgrades
    'upgrade.prism_split.name': '分光屈折',
    'upgrade.prism_split.desc': '命中時 18% (+10%/層) の確率で子光子を1発屈折生成（4回反射）。',
    'upgrade.diamond_amplify.name': '菱鏡共振',
    'upgrade.diamond_amplify.desc': 'ダイヤプリズム命中時の子光子+1 (+1/層)、さらに子光子ダメージ+35%。',
    'upgrade.cascade_echo.name': '残響光子',
    'upgrade.cascade_echo.desc': '14コンボごと（-3/層）に命中地点から追加の子光子を分裂射出。',
    'upgrade.first_laser.name': '先鋒レーザー',
    'upgrade.first_laser.desc': '毎ターン先頭 1 (+1/層) 発目の初命中時、行全体を貫通する横レーザーを発射。',
    'upgrade.vertical_pulse.name': '縦貫パルス',
    'upgrade.vertical_pulse.desc': '11ヒットごと（-2/層）に命中した列へ縦貫通レーザーを発射。',
    'upgrade.laser_overcharge.name': 'レーザー過負荷',
    'upgrade.laser_overcharge.desc': '全レーザー威力+65%/層。命中したブロックに脆弱（被ダメ+25%）を付与。',
    'upgrade.nova_shatter.name': '超新星爆裂',
    'upgrade.nova_shatter.desc': 'ブロック破壊時に周囲3×3へ衝撃波を放ち、基礎攻撃×3 (+2×/層) の範囲ダメージ。',
    'upgrade.thermal_burn.name': '灼熱の残光',
    'upgrade.thermal_burn.desc': '命中時に炎上を付与。ターン終了時に基礎攻撃×2 (+1.5×/層) の継続ダメージ。',
    'upgrade.chain_detonate.name': '連鎖起爆',
    'upgrade.chain_detonate.desc': '炎上中のブロック破壊時、隣接マスへ炎上を拡散し追加の爆発パルスを発生。',
    'upgrade.cryo_prism.name': '絶対零度',
    'upgrade.cryo_prism.desc': '命中時 24% (+12%/層) でブロックを凍結させ、そのターンの落下を阻止。',
    'upgrade.brittle_shatter.name': '脆氷粉砕',
    'upgrade.brittle_shatter.desc': '凍結ブロックへのダメージ+60% (+45%/層)。会心時に周囲へ凍結を拡散。',
    'upgrade.gravity_well.name': '重力停滞場',
    'upgrade.gravity_well.desc': '3ターンごと（Lv.2で2ターンごと）に最下段2行のブロックを自動凍結。',
    'upgrade.photon_pack.name': '光子増設',
    'upgrade.photon_pack.desc': '発射する光子を永久に+3発増加させ、弾幕密度を強化。',
    'upgrade.high_energy.name': '高出力収束',
    'upgrade.high_energy.desc': '光子の基礎ダメージを永久に+1。会心やスキル威力も連動強化。',
    'upgrade.critical_lens.name': '臨界レンズ',
    'upgrade.critical_lens.desc': '22% (+14%/層) で2.2倍クリティカル発動。撃破時は反射せずそのまま貫通。',
    'upgrade.aegis_barrier.name': 'イージス防壁',
    'upgrade.aegis_barrier.desc': '底部シールドを+1獲得（最大3）。到達危機を1回防ぎ下段ブロックを消去。'
};
export const MESSAGES = {
    zh: ZH_MESSAGES,
    en: EN_MESSAGES,
    ja: JA_MESSAGES
};
export function isLocale(value) {
    return value === 'zh' || value === 'en' || value === 'ja';
}
export function isLocalePref(value) {
    return value === 'auto' || isLocale(value);
}
export function hasKey(key) {
    return Object.prototype.hasOwnProperty.call(ZH_MESSAGES, key);
}
export function normalizeLocaleTag(raw) {
    if (typeof raw !== 'string')
        return null;
    const trimmed = raw.trim().toLowerCase();
    if (!trimmed || trimmed === 'auto')
        return null;
    if (trimmed.startsWith('zh'))
        return 'zh';
    if (trimmed.startsWith('ja'))
        return 'ja';
    return 'en';
}
function captureInitialHostDocumentLang() {
    if (typeof document === 'undefined' || !document.documentElement)
        return null;
    const el = document.documentElement;
    const lang = (el.lang || '').trim();
    if (!lang)
        return null;
    const defaultLang = (el.dataset?.defaultLang || '').trim();
    if (defaultLang && lang.toLowerCase() === defaultLang.toLowerCase()) {
        return null;
    }
    return lang;
}
const initialHostDocumentLang = captureInitialHostDocumentLang();
function readRuntimeEnv() {
    const search = typeof location !== 'undefined' ? location.search : '';
    let documentLang = null;
    let documentLangIsDefault = true;
    if (typeof document !== 'undefined' && document.documentElement) {
        const el = document.documentElement;
        if (el.dataset?.i18nManaged === 'true') {
            documentLang = initialHostDocumentLang;
            documentLangIsDefault = !initialHostDocumentLang;
        }
        else {
            const lang = (el.lang || '').trim();
            const defaultLang = (el.dataset?.defaultLang || '').trim();
            documentLang = lang || null;
            documentLangIsDefault =
                !lang || (Boolean(defaultLang) && lang.toLowerCase() === defaultLang.toLowerCase());
        }
    }
    const nav = typeof navigator !== 'undefined' ? navigator : undefined;
    return {
        search,
        documentLang,
        documentLangIsDefault,
        languages: nav?.languages ? Array.from(nav.languages) : null,
        language: nav?.language ?? null
    };
}
export function detectLocale(env) {
    const source = env ?? readRuntimeEnv();
    // 1. URL query (?lang= / ?locale=)
    if (source.search) {
        try {
            const params = new URLSearchParams(source.search);
            const queryCandidate = params.get('lang') ?? params.get('locale');
            const fromQuery = normalizeLocaleTag(queryCandidate);
            if (fromQuery)
                return fromQuery;
        }
        catch {
            // ignore malformed query strings
        }
    }
    // 2. document.documentElement.lang (only when non-default)
    if (!source.documentLangIsDefault && source.documentLang) {
        const fromDoc = normalizeLocaleTag(source.documentLang);
        if (fromDoc)
            return fromDoc;
    }
    // 3. navigator.languages
    if (Array.isArray(source.languages)) {
        for (const candidate of source.languages) {
            const matched = normalizeLocaleTag(candidate);
            if (matched)
                return matched;
        }
    }
    // 4. navigator.language
    const fromLang = normalizeLocaleTag(source.language);
    if (fromLang)
        return fromLang;
    // 5. Default fallback
    return 'en';
}
export function resolveLocale(pref, env) {
    return pref === 'auto' ? detectLocale(env) : pref;
}
let currentPref = 'auto';
let currentLocale = detectLocale();
export function getLocalePref() {
    return currentPref;
}
export function getLocale() {
    return currentLocale;
}
export function setLocalePref(pref, env) {
    currentPref = isLocalePref(pref) ? pref : 'auto';
    currentLocale = resolveLocale(currentPref, env);
    return currentLocale;
}
export function getHtmlLang(locale = currentLocale) {
    return HTML_LANG_BY_LOCALE[locale];
}
export function t(key, params, locale = currentLocale) {
    const dict = MESSAGES[locale] ?? MESSAGES.en;
    const template = dict[key];
    if (!params)
        return template;
    return template.replace(/\{(\w+)\}/g, (match, name) => {
        if (Object.prototype.hasOwnProperty.call(params, name)) {
            return String(params[name]);
        }
        return match;
    });
}
