# 棱镜弹射 · Prism Ricochet

> 100% 原创 TypeScript 开发的 **Orca 竖屏侧边栏光学肉鸽弹射小游戏插件**  
> 最低权限 `sandboxed-ui` · 零额外能力申请（`capabilities: []`）· 零外部网络/CDN/字体/美术依赖

![Prism Ricochet Cover](assets/cover.png)

![Prism Ricochet Gameplay](assets/screenshot-gameplay.png)

---

## 核心玩法亮点

- **纯回合制 · 碎片时间零惩罚**：发射前随时切回写代码、看终端，无倒计时压迫；自动保存当前对局进度与历史最高波次/最高分，关闭侧边栏或重启 Orca 后一键「继续上次对局」。
- **极速解压弹射**：底部按住拖拽瞄准（实时绘制含第一次反射预测的虚线激光），拉回底部即取消发射；弹射中支持 **1x / 2x / 4x 实时倍速** 与 **一键召回全部光子**。
- **精细物理与防卡死**：
  - 高速子步进（sub-stepping）碰撞检测，杜绝 4x 倍速下穿墙/穿砖。
  - 正方形矩阵块、45° 直角三角折射块（真实斜边法线反射）、六边形重甲块、菱形分光棱镜、能量补给球（`+1` 光子）与金色棱镜核心。
  - 防水平死循环机制：连续多次极小垂直速度反弹时自动施加向下偏转角。
- **五大肉鸽流派 × 三大棱镜核心**：
  - **3 种开局核心**：
    1. **散射核心（Scatter Core）**：高弹幕开局（9 颗光子），自带「回响光子」连击分裂。
    2. **聚光核心（Beam Core）**：高基础伤害，自带「首球聚光」横向穿透激光扫射整行。
    3. **超新星核心（Nova Core）**：自带「超新星爆裂」溅射脉冲与 1 层底部护盾容错。
  - **每 3 波（或击碎金色棱镜核心）触发三选一强化**，覆盖 16 种可叠加模组：
    - **分裂流**：分光折射、菱镜共振、回响光子
    - **激光流**：首球聚光（横向）、纵贯光束（纵向）、激光过载（增伤+易伤）
    - **爆破流**：超新星爆裂（3×3 冲击波）、灼热余辉（回合末持续灼烧）、链式殉爆
    - **冰霜流**：绝对零度（冻结砖块跳过本回合下落）、脆冰裂解（冻结增伤）、重力停滞场
    - **弹道流**：光子扩容、高能聚焦、暴击透镜（暴击击杀穿透）、棱镜护盾（挡住一次触底危机并气化底行）
- **双模式挑战**：
  - **无尽模式（Endless）**：随机光学阵列，不断突破波次与最高分。
  - **每日挑战（Daily Challenge）**：基于当日 UTC 日期固定种子，所有玩家共享同一套波次与强化序列。
- **程序化视觉与音频**：
  - 全程 HTML5 Canvas 2D 高清矢量绘制（支持 `devicePixelRatio` 与 300px–480px 竖屏自适应）。
  - Web Audio API 实时程序化合成五声音阶光学折射音效（连击越高音调越清亮），首次交互自动解锁，一键静音。
- **三语国际化支持（简体中文 / English / 日本語）**：
  - 零外部依赖强类型 `i18n`，支持自动检测语言（按 URL 参数 `?lang=` / `?locale=` → 非默认 `html[lang]` → `navigator.languages` / `navigator.language` 优先级，`zh*` → 中文、`ja*` → 日语、其余自动回退英文）。
  - 主菜单顶部内置紧凑语言切换器（`Auto` / `中文` / `EN` / `日本語`），即时切换 HUD、核心、16 种强化模组、构筑面板与 Canvas 画面提示文案，自动持久化且不中断当前对局。

---

## 操作与快捷键

| 操作 / 快捷键 | 功能 |
| --- | --- |
| **按住画布拖拽 → 松手** | 瞄准并发射光子（实时显示一次反射路径） |
| **拖拽回底部基线松手** / `Esc` | 取消本次瞄准发射 |
| `Space` | 切换弹射倍速（`1x` → `2x` → `4x`） |
| `R` | 弹射中一键召回全部光子 |
| `1` / `2` / `3` | 三选一强化界面快速选择对应光学模组 |
| `B` | 打开 / 关闭当前构筑与遗物面板 |
| `M` | 开启 / 静音程序化音效 |

---

## 在 Orca 中加载与预览

1. **校验与查看权限**：
   ```sh
   orca plugin validate . --json
   orca plugin inspect . --json
   orca plugin check . --json
   ```
2. **以开发插件加载到 Orca**：
   ```sh
   orca plugin dev load . --json
   # 若提示需要授权，确认仅申请 sandboxed-ui 且 capabilities 为空后，按提示附加 --approve <fingerprint>
   orca plugin open local.prism-ricochet --panel prism-ricochet
   ```
3. **命令面板快捷打开**：
   在 Orca 命令面板搜索并运行 **`Prism Ricochet: Open Sidebar`**（`prism-ricochet.open`）。

---

## 开发与测试（TypeScript）

源码全部采用严格模式 TypeScript 编写在 `src/` 目录，编译输出原生浏览器 ES 模块至 `panel/`，零运行时依赖、零打包冗余：

```sh
# 运行单元测试（Node 22+ 原生执行 TypeScript，无需安装任何依赖）
npm test

# 若需修改 src/*.ts 后重新类型检查并编译至 panel/*.js
npm install
npm run typecheck
npm run build
```

### 目录结构

```text
.
├── orca-plugin.json        # Orca Format 2 插件清单（sandboxed-ui, capabilities: []）
├── package.json            # TypeScript 构建与 Node 原生 TS 测试脚本
├── tsconfig.json           # 严格 TS 编译配置（src/*.ts -> panel/*.js）
├── src/                    # 100% 严格 TypeScript 源码
│   ├── types.ts            # 领域类型定义
│   ├── i18n.ts             # 零依赖强类型三语国际化（zh / en / ja）与语言自动检测
│   ├── constants.ts        # 棋盘几何常量与 Mulberry32 可序列化 PRNG
│   ├── upgrades.ts         # 3 种核心与 16 种五流派肉鸽模组定义
│   ├── engine.ts           # 无头物理引擎、防卡死、射线预测、肉鸽触发与序列化
│   ├── storage.ts          # 浏览器本地存档与容错读取适配器
│   ├── audio.ts            # Web Audio API 实时程序化光学音效合成器
│   ├── renderer.ts         # HTML5 Canvas 2D 高清程序化矢量渲染器
│   └── main.ts             # 侧边栏 UI 交互、快捷键与动画主循环
├── panel/                  # Orca 侧边栏直接加载的自包含面板产物
│   ├── index.html
│   ├── styles.css
│   └── *.js                # 由 src/*.ts 编译生成的原生 ES 模块
└── test/
    ├── engine.test.ts      # 覆盖物理、防卡死、肉鸽流派、每日挑战与存读档的单元测试
    └── i18n.test.ts        # 覆盖语言自动检测、三语字典完整性与旧版存档兼容的单元测试
```

---

## 100% 原创与零侵权声明

- 本项目全部 TypeScript 源码、HTML/CSS 布局、Canvas 2D 程序化矢量图形、Web Audio API 合成音频及核心玩法数值均为 **100% 从零原创编写**。
- **零外部网络请求**，不包含任何第三方 CDN、版权字体、外部图片、音频素材或第三方游戏 IP 名称。
- 以 MIT 协议开源发布。
