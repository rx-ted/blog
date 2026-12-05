# 木羽（MUYU）品牌默认色规范

> Brand Color System · RXTED

## 1. 规范说明

本文档定义木羽（MUYU / RXTED）的默认颜色体系，作为个人品牌及旗下项目的统一视觉基础。

适用项目：

- Personal Hub
- Blog
- Picx
- Resume
- 其他 RXTED 个人项目

设计原则：

- 使用统一的品牌颜色和语义变量。
- 同一语义变量在 Light / Dark 主题下使用不同的颜色值。
- 组件优先使用语义变量，不直接硬编码颜色。
- 保留兼容性变量，避免影响现有样式。
- 颜色规范与布局、字体、圆角、阴影等设计变量保持分离。

## 2. 品牌默认颜色

当前项目采用低饱和度的蓝灰色系作为默认主题。

### 2.1 Light Theme

| 颜色角色 | 色值      | CSS 变量                    |
| -------- | --------- | --------------------------- |
| 页面背景 | `#fcfcfc` | `--muyu-background`         |
| 主要表面 | `#fcfcfa` | `--muyu-surface`            |
| 次级表面 | `#efeeea` | `--muyu-surface-secondary`  |
| 主要文字 | `#24292f` | `--muyu-foreground`         |
| 次要文字 | `#5c6670` | `--muyu-muted-foreground`   |
| 品牌主色 | `#3f6a7f` | `--muyu-primary`            |
| 主色文字 | `#f7f9fa` | `--muyu-primary-foreground` |
| 次级颜色 | `#efeeea` | `--muyu-secondary`          |
| 强调色   | `#7f93a3` | `--muyu-accent`             |
| 边框     | `#d9dde1` | `--muyu-border`             |
| 弱化背景 | `#ecebe8` | `--muyu-muted`              |
| 链接     | `#356f8a` | `--muyu-link`               |

### 2.2 Dark Theme

| 颜色角色 | 色值      | CSS 变量                    |
| -------- | --------- | --------------------------- |
| 页面背景 | `#15191d` | `--muyu-background`         |
| 主要表面 | `#1d2329` | `--muyu-surface`            |
| 次级表面 | `#262d35` | `--muyu-surface-secondary`  |
| 主要文字 | `#e7eaee` | `--muyu-foreground`         |
| 次要文字 | `#aab4bf` | `--muyu-muted-foreground`   |
| 品牌主色 | `#8cb6ca` | `--muyu-primary`            |
| 主色文字 | `#15191d` | `--muyu-primary-foreground` |
| 次级颜色 | `#262d35` | `--muyu-secondary`          |
| 强调色   | `#95a7b6` | `--muyu-accent`             |
| 边框     | `#36404a` | `--muyu-border`             |
| 弱化背景 | `#232a31` | `--muyu-muted`              |
| 链接     | `#9cc4d8` | `--muyu-link`               |

## 3. 状态反馈颜色

用于表单反馈、操作结果、提示信息及异常状态。

| 颜色角色         | Light     | Dark      | CSS 变量             |
| ---------------- | --------- | --------- | -------------------- |
| 成功 Success     | `#4f8a68` | `#8bc4a0` | `--muyu-success`     |
| 警告 Warning     | `#b07a3a` | `#d8b06a` | `--muyu-warning`     |
| 危险 Destructive | `#c45b55` | `#e28a84` | `--muyu-destructive` |
| 信息 Info        | `#5b86a3` | `#9bc5de` | `--muyu-info`        |

## 4. 颜色变量分类

所有颜色变量统一使用 `--muyu-*` 前缀。

| 分类                 | CSS 变量                                                                    |
| -------------------- | --------------------------------------------------------------------------- |
| Background & Surface | `--muyu-background`、`--muyu-surface`、`--muyu-surface-secondary`           |
| Typography           | `--muyu-foreground`、`--muyu-muted-foreground`、`--muyu-primary-foreground` |
| Brand & Interactive  | `--muyu-primary`、`--muyu-secondary`、`--muyu-accent`、`--muyu-link`        |
| Border & Muted       | `--muyu-border`、`--muyu-muted`                                             |
| Semantic Colors      | `--muyu-success`、`--muyu-warning`、`--muyu-destructive`、`--muyu-info`     |

## 5. 兼容性变量

为兼容现有项目 CSS，保留以下旧变量，并映射至语义颜色。

| 兼容变量      | 映射目标                                     |
| ------------- | -------------------------------------------- |
| `--bg`        | `--muyu-background`                          |
| `--bg-subtle` | `--muyu-surface-secondary`                   |
| `--card`      | `--muyu-surface`                             |
| `--text`      | `--muyu-foreground`                          |
| `--muted`     | `--muyu-muted-foreground`                    |
| `--border`    | `--muyu-border`                              |
| `--accent`    | `--muyu-primary`                             |
| `--accent-2`  | `--muyu-accent`                              |
| `--link`      | `--muyu-link`                                |
| `--highlight` | Light: `--muyu-primary`；Dark: `--muyu-link` |
| `--on-accent` | `--muyu-primary-foreground`                  |

新代码优先使用 `--muyu-*`，旧变量仅用于兼容已有组件。

## 6. 其他设计变量

这些变量属于基础设计系统，不属于品牌颜色。

### 6.1 Shape & Spacing

| CSS 变量      | 默认值                        | 用途         |
| ------------- | ----------------------------- | ------------ |
| `--radius`    | `16px`                        | 默认圆角     |
| `--radius-sm` | `10px`                        | 小尺寸圆角   |
| `--max-width` | `1080px`                      | 内容最大宽度 |
| `--gutter`    | `clamp(1.25rem, 5vw, 2.5rem)` | 页面左右间距 |

### 6.2 Typography

| CSS 变量 | 默认值                                                                                                                             | 用途       |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| `--font` | `ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, "Apple Color Emoji", "Segoe UI Emoji", sans-serif` | 全局字体族 |

### 6.3 Shadows

| CSS 变量      | Light                                                                | Dark                             |
| ------------- | -------------------------------------------------------------------- | -------------------------------- |
| `--shadow-sm` | `0 1px 2px rgba(36, 41, 47, 0.05), 0 1px 3px rgba(36, 41, 47, 0.04)` | `0 1px 2px rgba(0, 0, 0, 0.28)`  |
| `--shadow-md` | `0 10px 30px rgba(36, 41, 47, 0.07)`                                 | `0 8px 24px rgba(0, 0, 0, 0.32)` |
| `--shadow-lg` | `0 24px 60px rgba(36, 41, 47, 0.1)`                                  | `0 20px 50px rgba(0, 0, 0, 0.4)` |

### 6.4 Motion

| CSS 变量 | 默认值                           | 用途             |
| -------- | -------------------------------- | ---------------- |
| `--ease` | `cubic-bezier(0.22, 1, 0.36, 1)` | 全局动画缓动曲线 |

## 7. CSS 使用规范

### 7.1 主题变量

```css
:root,
:root[data-theme="light"] {
  color-scheme: light;

  --muyu-background: #fcfcfc;
  --muyu-surface: #fcfcfa;
  --muyu-primary: #3f6a7f;
  --muyu-foreground: #24292f;
}

:root[data-theme="dark"] {
  color-scheme: dark;

  --muyu-background: #15191d;
  --muyu-surface: #1d2329;
  --muyu-primary: #8cb6ca;
  --muyu-foreground: #e7eaee;
}
```

以上仅展示主题变量的写法，完整变量以项目 `src/styles/base/theme.css` 为准。

### 7.2 组件使用

推荐：

```css
.card {
  color: var(--muyu-foreground);
  background: var(--muyu-surface);
  border: 1px solid var(--muyu-border);
  border-radius: var(--radius);
}

.button-primary {
  color: var(--muyu-primary-foreground);
  background: var(--muyu-primary);
}

.link {
  color: var(--muyu-link);
}
```

不推荐：

```css
.card {
  color: #24292f;
  background: #fcfcfa;
  border: 1px solid #d9dde1;
}
```

### 7.3 维护原则

1. 颜色调整集中在主题变量中进行。
2. 不在业务组件中重复定义品牌色。
3. Light / Dark 主题必须保持相同的语义变量名称。
4. 新增颜色时，优先判断是否属于现有语义角色。
5. 只有确实存在新语义时，才新增 `--muyu-*` 变量。
6. 修改品牌默认色时，同步检查所有使用该规范的项目。

## 8. 项目参考

当前规范以 Personal Portfolio 的主题实现为基础：

- `src/styles/base/theme.css`：主题颜色和设计变量定义。
- `src/styles/index.css`：全局样式入口。

GitHub：

<https://github.com/rx-ted/personal-portfolio/tree/main/src/styles>

---

**文档定位：** 木羽（MUYU / RXTED）品牌默认颜色与基础设计变量规范。

**维护原则：** 本文档作为颜色规范的说明文档，实际 CSS 变量以各项目主题文件为准。任何品牌色调整应先更新本规范，再同步至各项目。
