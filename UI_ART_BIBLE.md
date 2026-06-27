# UI Art Bible — Part 1: Foundations

> 《Oracle：文明回声》视觉语言规范（第一部分）
>
> 版本：Part 1 — Foundations（配色 / 字体 / 风格 / 布局 / 资产）
>
> **权威顺序**：本文件 > PRD 中与之冲突的旧美术描述

---

## 0. 元信息

### 0.1 Oracle 主参考

Step 1 已锁定 Oracle（神明）具象形象。所有配色、线条、符文语汇均从此图提取，禁止自行发明主色调。

- 主参考图：[`assets/oracle/oracle-reference.png`](assets/oracle/oracle-reference.png)
- 形象要点：银发少女、金光环、发光典籍、浮动符文、深黑虚空背景
- 气质：神性、克制、古老、低饱和（除金色外）

### 0.2 对 PRD 的覆盖说明

| PRD 原描述 | Art Bible 裁定 |
|---|---|
| §4.2 Oracle 为雾蓝/青白几何光体 | **以 Step 1 具象立绘为准**（右侧 30% 常驻） |
| §10 整体冷色调美学 | **以 Oracle 金黑神性配色为准** |
| §10.2 四层布局（无独立编年史行） | **以本文件 §2.4 五层布局为准** |

---

## 2.1 配色

> 规则：**不要自己想颜色。** 全部从 Oracle 参考图提取。

### 核心色板

| Token | CSS 变量名 | HEX / 值 | 用途 |
|---|---|---|---|
| `bg-void` | `--color-bg-void` | `#080808` | 全局背景、面板底 |
| `gold-primary` | `--color-gold-primary` | `#C8A96B` | 标题、神谕、因果树高亮、光环、关键描边 |
| `text-body` | `--color-text-body` | `#E6E3DC` | 正文、角色台词、Oracle 气泡 |
| `text-muted` | `--color-text-muted` | `#666666` | 次要说明、衰退节点、编年史脚注 |
| `danger-decline` | `--color-danger-decline` | `#8E3B3B` | 灾难、战争、灭亡、危机时代 |

### 辅助色（从图中推导，非自创）

| Token | CSS 变量名 | 值 | 用途 |
|---|---|---|---|
| `gold-glow` | `--color-gold-glow` | `rgba(200, 169, 107, 0.35)` | 典籍光晕、Oracle 说话态、节点高亮晕 |
| `border-subtle` | `--color-border-subtle` | `rgba(255, 255, 255, 0.08)` | 全局 1px 细线边框 |
| `hair-silver` | `--color-hair-silver` | `#E6E3DC` | 高亮发丝、星芒（与 `text-body` 同色） |

### 禁止误用

- `gold-primary` 不得用于大面积铺底（仅强调、描边、标题）
- `danger-decline` 不得用于普通 UI 装饰（仅限衰亡/灾难语义）
- 不得在 `bg-void` 上使用高对比渐变底

### 全局禁令

以下风格**一律禁止**：

- 蓝紫赛博朋克
- 高饱和颜色
- 渐变按钮
- 玻璃拟态（glassmorphism）
- 萌系粉色

---

## 2.2 字体

固定四字体，均来自 Google Fonts。

| 层级 | 字体 | Google Fonts | 用途 | 示例 |
|---|---|---|---|---|
| 标题 / 品牌 | **Cinzel** | `Cinzel` | 页面标题、章节名、结局名 | `ORACLE` / `文明回声` |
| 正文 / UI | **Inter** | `Inter` | 按钮、状态条、角色台词、说明 | 回合提示、状态说明 |
| 编年史 | **Cormorant Garamond** | `Cormorant Garamond` | 每回合历史、终局编年史 | 「第五个纪元，文明在内耗中失去了往日的秩序。」 |
| 神谕谕文 | **Noto Serif SC** | `Noto Serif SC` | 神谕槛位、卡牌、自由输入、Oracle 气泡/聊天谕文 | 「秩序将渗入日常」 |

### 排版参数

| 层级 | 字重 | 字号建议 | 行高 | 字间距 | 其他 |
|---|---|---|---|---|---|
| Cinzel 标题 | 400–600 | 24–32px | 1.2 | `0.12em` | 全大写可选，营造神性 |
| Inter 正文 | 400 | 14–16px | 1.5 | 默认 | — |
| Inter UI 小字 | 400 | 12px | 1.4 | 默认 | 次要说明 |
| Cormorant 编年史 | 300–400 | 18–22px | 1.6 | 默认 | italic 可选，古书感 |
| Noto Serif SC 神谕 | 400–500 | 12–14px | 1.45 | `0.06em` | 石碑刻感；filled 槛位可用 500 |

### Google Fonts 引入参考（开发阶段使用）

```
https://fonts.googleapis.com/css2?family=Cinzel:wght@400;600&family=Inter:wght@400&family=Cormorant+Garamond:ital,wght@0,300;0,400;1,400&family=Noto+Serif+SC:wght@400;500&display=swap
```

---

## 2.3 UI 风格

### 关键词

**NieR HUD** · **黑镜** · **死亡搁浅**

极简、细线、高对比、低噪音。UI 是「神谕的框架」，不是喧宾夺主的装饰。

### 基础属性

| 属性 | 规范 |
|---|---|
| 边框 | `1px solid rgba(255, 255, 255, 0.08)` |
| 圆角 | `12px`（小圆角；禁止 pill、禁止大圆角卡片） |
| 阴影 | 几乎没有；靠明暗对比与金线发光 |
| 装饰线 | 1px 几何符文（十字圆、竖线、四角星，取自 Oracle 浮动符号） |
| 默认过渡 | `transition: 1s ease` |

### 动画

**允许：**

- 淡入淡出（`opacity`）
- 光晕呼吸（`gold-glow` 强度缓慢变化）
- 细线描边渐显

**禁止：**

- bounce
- scale 弹跳
- 卡片跳动
- 弹性缓动（`cubic-bezier` 过冲曲线）

### Oracle 面板特殊规则

- Oracle **永远占据右侧 30%**（见 §2.4）
- 以角色立绘为视觉锚点；视觉重心在她身上
- UI 元素不得遮挡面部与光环中心
- 气泡文字叠在立绘下方或左侧边缘，半透明底 `rgba(8, 8, 8, 0.85)` + `border-subtle` 边框

---

## 2.4 布局比例

以 **16:9 主画布** 为基准。垂直五区：

```
┌─────────────────────────────────────────────────────────┐
│  TopBar 10%          四维状态条（心/盾/秤/眼）           │
├──────────┬──────────────────────────┬───────────────────┤
│          │                          │                   │
│ Villagers│  Background 50%          │  Oracle 30%       │
│   20%    │  文明长卷 / 事件文案      │  立绘 + 气泡       │
│          │                          │                   │
├──────────┴──────────────────────────┴───────────────────┤
│  ChronicleRow          编年史（本回合一句）               │
├─────────────────────────────────────────────────────────┤
│  OracleSlots           四神谕槽（石碑槛位）               │
└─────────────────────────────────────────────────────────┘
```

### 硬性比例

| 区域 | 水平占比 | 垂直占比 |
|---|---|---|
| TopBar | 100% | 10% |
| Villagers（左） | 20% | 主内容行剩余高度（约 50–55%） |
| Background（中） | 50% | 同上 |
| Oracle（右） | **30%（固定，不可压缩）** | 同上 |
| ChronicleRow | 100% | 建议 12–15% |
| OracleSlots | 100% | 建议 15–18% |

### 开发建议值（`min-height`）

```css
--layout-topbar: 10vh;
--layout-chronicle: 12vh;
--layout-slots: 15vh;
--layout-main: calc(100vh - var(--layout-topbar) - var(--layout-chronicle) - var(--layout-slots));
--layout-villagers: 20%;
--layout-background: 50%;
--layout-oracle: 30%;
```

### 与 PRD 功能映射

| 布局区 | PRD 对应 |
|---|---|
| TopBar | §2 四维条状图（无数字） |
| Villagers 20% | §3 角色智能体剪影（每回合 2–3 人） |
| Background 50% | §10 文明背景长卷 + 事件/角色台词 |
| Oracle 30% | §4 Oracle 陪伴区（立绘替代原几何光体） |
| ChronicleRow | §12 编年史每回合一句 |
| OracleSlots | §5 四神谕槛 |

---

## 2.5 资产优先（本阶段不做页面）

资产确定后，Cursor 写页面会非常容易。以下为 **Asset Backlog Part 1**，按优先级排列。

| 优先级 | 文件名 | 说明 | 风格约束 |
|---|---|---|---|
| P0-A | `oracle-reference.png` | Step 1 主图 | **已完成** → `assets/oracle/` |
| P0-B | `oracle-portrait-ui.png` | 右侧 30% 面板裁切版（透明底） | **已完成** → `assets/oracle/` |
| P0-C | Oracle 五态 | idle / listening / thinking / speaking / mute | **CSS filter / mask + 可选局部 overlay**（如 mute 合书）；不生成五张完整立绘 |
| P0-D | `avatar-{role}.png` ×6 | farmer / scholar / warrior / priest / ruler / merchant | 黑底单色剪影 + 1px 描边；无表情 |
| P0-E | `bg-{stage}.png` ×5–7 | village → settlement → town → cityState → kingdom → empire → goldenAge / ruins | 宽画幅；中间 50% 为文案安全区 |
| P0-F | `icon-{dimension}.svg` ×4 | happiness / survival / order / thought | 金线 1px 线框，无填充 |
| P0-G | `slot-{empty\|filled}.png` ×2 | 神谕槽石碑 | 黑石 + 金线蚀刻；空槛带裂纹 |
| P0-H | `sigil-{name}.svg` | 十字圆、竖线、四角星等 | 从 Oracle 图提取，1px 线宽 |
| P1 | 因果树节点样式 | 线框节点 + 灰色虚线衰退 | active 用 `gold-primary`；衰退用 `text-muted` 虚线 |
| P1 | `overlay-crisis.png` | 危机时代暗角/裂纹 | 叠在 Background 50% 区域 |

### 六角色剪影描边色（沿用 PRD §3，线宽 1px）

| 角色 | 描边色 |
|---|---|
| 农夫 farmer | 土黄 `#B8860B` |
| 学者 scholar | 靛蓝 `#4A6FA5` |
| 战士 warrior | 赭红 `#8B4513` |
| 祭司 priest | 乳白 `#E8E4D9` |
| 执政者 ruler | 墨灰 `#4A4A4A` |
| 商人 merchant | 赤金 `#C8A96B`（与 `gold-primary` 一致） |

### 明确排除（本阶段）

- 任何 HTML / React 页面
- 组件库 / Storybook
- 构建配置（package.json、vite.config 等）

---

## 附录 A：CSS 变量命名草案

> 仅供日后开发引用命名，**本阶段不创建样式文件**。

```css
:root {
  /* Colors */
  --color-bg-void: #080808;
  --color-gold-primary: #C8A96B;
  --color-text-body: #E6E3DC;
  --color-text-muted: #666666;
  --color-danger-decline: #8E3B3B;
  --color-gold-glow: rgba(200, 169, 107, 0.35);
  --color-border-subtle: rgba(255, 255, 255, 0.08);
  --color-hair-silver: #E6E3DC;

  /* Typography */
  --font-title: 'Cinzel', serif;
  --font-body: 'Inter', sans-serif;
  --font-chronicle: 'Cormorant Garamond', serif;
  --font-oracle: 'Noto Serif SC', serif;

  /* Layout */
  --radius-sm: 12px;
  --border-subtle: 1px solid rgba(255, 255, 255, 0.08);
  --transition-slow: 1s ease;
}
```

---

## 附录 B：验收清单

- [x] Part 1 五步（2.1–2.5）内容完整
- [x] 配色 5 色 + 禁令与规格一致
- [x] Oracle 右侧 30% 布局明确
- [x] 资产清单列出下一步要制作的图
- [x] 注明对 PRD 旧描述的覆盖关系
- [x] 本阶段无页面代码
