# Assets 目录说明

本目录存放《Oracle：文明回声》视觉资产。

完整规范见根目录 [UI_ART_BIBLE.md](../UI_ART_BIBLE.md)。

## 目录结构

```
assets/
├── oracle/           # Oracle 神明相关
├── avatars/          # 六角色头像（五角色已完成，warrior 待制作）
├── backgrounds/      # 文明阶段背景（待制作）
├── icons/            # 四维图标、UI 符号（待制作）
├── slots/            # 神谕槽石碑（待制作）
├── sigils/           # 符文装饰包（待制作）
└── overlays/         # 光效、危机暗角等（待制作）
```

## 命名约定

| 类型 | 格式 | 示例 |
|---|---|---|
| Oracle 主参考 | `oracle/oracle-reference.png` | 已完成 |
| Oracle UI 裁切 | `oracle/oracle-portrait-ui.png` | 已完成 |
| Oracle 状态 | CSS + 可选局部 overlay | idle / listening / thinking / speaking / mute |
| 角色头像 | `avatars/avatar-{role}.png` | avatar-farmer.png |
| 文明背景 | `backgrounds/bg-{stage}.png` | bg-village.png |
| 四维图标 | `icons/icon-{dimension}.svg` | icon-happiness.svg |
| 神谕槽 | `slots/slot-{state}.png` | slot-empty.png, slot-filled.png |
| 符文 | `sigils/sigil-{name}.svg` | sigil-cross-circle.svg |
| 叠加层 | `overlays/overlay-{name}.png` | overlay-crisis.png |

## 优先级清单（Part 1）

| 状态 | 优先级 | 资产 |
|---|---|---|
| 已完成 | P0-A | `oracle/oracle-reference.png` |
| 已完成 | P0-B | `oracle/oracle-portrait-ui.png` |
| 待制作 | P0-C | Oracle 五态（CSS filter / mask + 可选局部 overlay，不生成五张完整立绘） |
| 待制作 | P0-D | 六角色剪影 ×6（五角色头像已完成，warrior 待制作） |
| 待制作 | P0-E | 文明背景静帧 ×5–7 |
| 待制作 | P0-F | 四维图标 ×4 |
| 待制作 | P0-G | 神谕槽石碑 ×2 |
| 待制作 | P0-H | 符文装饰包 |
| 待制作 | P1 | 因果树节点样式、危机暗角 overlay |

## 风格约束（摘要）

- 背景与面板底：`#080808`
- 强调色：`#C8A96B`（金线 1px）
- 禁止：高饱和、渐变按钮、玻璃拟态、赛博蓝紫、萌系粉
- 角色剪影：黑底单色 + 1px 描边，无表情细节
- 背景图：中间 50% 区域保留文案安全区（无关键视觉元素）
