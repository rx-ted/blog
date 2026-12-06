# Blog 项目目录结构与架构规范

> Architecture & Project Structure Specification

- **适用项目：** Qiaomu Blog / 木羽博客
- **技术栈：** Next.js (App Router) + React + TypeScript + Cloudflare Workers（OpenNext）
- **架构模式：** Feature-based + Layer-based + Server Infrastructure Separation
- **状态：** Partially landed（按目标架构持续迁移中）
- **最后更新：** 2026-04-06

> 本文描述**目标结构（To-Be）**，并记录当前已落地进展。迁移期间允许与现状并存；任何迁移都应保持页面 URL、API 契约、数据库结构和业务行为不变。

---

## 1. 架构设计目标

项目采用前后端一体化架构，不做传统意义上的前后端物理分离。

- **Feature-based（一级）**：按业务功能划分模块，控制业务边界。
- **Layer-based（二级）**：在模块内部按职责分层，控制实现复杂度。

核心目标：

- **统一入口：** 应用源代码统一收敛到 `src/`（目标态）。
- **业务隔离：** 每个业务功能拥有独立目录，减少跨模块耦合。
- **职责清晰：** 路由、UI、业务逻辑、数据访问、基础设施各司其职。
- **前后端协同：** React 页面与服务端业务逻辑可在同一 Feature 内组织，但边界明确。
- **基础设施独立：** Cloudflare、D1、R2、KV 等技术实现不散落在业务代码中。
- **渐进迁移：** 新增/迁移功能时不需要重做整体结构。

### 1.1 当前落地状态（As-Is，2026-04-06）

已完成的关键迁移：

- 应用代码已统一进入 `src/`（`src/app`、`src/features`、`src/components`、`src/server`、`src/lib`、`src/config`）。
- `tsconfig.json` 路径别名已切换为 `@/* -> ./src/*`（`vitest` alias 同步）。
- `src/server/*` 已承载 Cloudflare env/bindings、D1 connection/types、KV/cache、HTTP helpers、errors 等基础设施。
- 主要业务已按 Feature 归位：`auth`、`posts`、`editor`、`categories`、`memos`、`media`、`ai`、`settings`、`appearance`、`search`、`publishing`（WeChat/外部发布）。
- 旧 `src/lib/db.ts` compat barrel 已移除；调用方已迁移到 feature/server canonical 模块。
- WeChat/Publish 组件已迁入 `src/features/publishing/components/*`；全局组件已初步整理为 `src/components/{ui,layout,feedback}`，主题组件在 `src/features/posts/components/themes`。
- 架构边界当前以代码评审 + 本文约定为准（不再保留单独的 boundary 检查脚本）。

仍在进行中：

- 部分 API route 仍偏胖（虽已将 `posts`/`uploads`/`images`/部分 admin AI & editor AI route 下沉为薄 route + feature service，但 `src/app/api/editor/ai-chat/route.ts` 对应服务仍需继续内部分层）。
- `src/components` 仍有少量可继续按域归位/收敛的全局组件。
- 边界约束主要依赖评审与目录约定（后续如需要可再引入自动化检查）。

---

## 2. 目标目录结构（示意）

> 以下为目标态示意，不要求与当前路由/文件一一同名；按实际业务增减。标注“按需”的目录仅在需要时创建。

```text
blog/
├── public/                         # 静态资源（按需分子目录）
├── src/                            # 应用源代码（目标态统一入口）
│   ├── app/                        # Next.js App Router 路由入口
│   │   ├── (public)/               # 前台路由组（不影响 URL）
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx            # /
│   │   │   ├── [...slug]/          # 文章详情等（按实际路由）
│   │   │   ├── category/
│   │   │   ├── search/
│   │   │   └── ...
│   │   ├── dashboard/              # 管理后台路由
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx
│   │   │   ├── login/
│   │   │   └── (protected)/        # 受保护后台页面（按实际路由）
│   │   ├── editor/                 # 编辑器路由
│   │   ├── api/                    # Route Handlers（薄适配层）
│   │   │   ├── posts/
│   │   │   ├── uploads/
│   │   │   ├── editor/
│   │   │   ├── settings/
│   │   │   └── ...
│   │   ├── layout.tsx
│   │   ├── globals.css
│   │   ├── error.tsx
│   │   ├── not-found.tsx
│   │   └── loading.tsx
│   │
│   ├── features/                   # 业务功能模块（核心）
│   │   ├── auth/
│   │   ├── posts/
│   │   ├── editor/
│   │   ├── categories/
│   │   ├── tags/
│   │   ├── media/
│   │   ├── ai/
│   │   ├── settings/
│   │   ├── appearance/
│   │   ├── search/
│   │   └── ...                     # 按实际业务增减（如 memos/comments/analytics）
│   │
│   ├── components/                 # 跨 Feature 共享组件
│   │   ├── ui/
│   │   ├── layout/
│   │   ├── feedback/
│   │   └── common/
│   │
│   ├── server/                     # 服务端基础设施（非业务）
│   │   ├── cloudflare/             # bindings/context/env
│   │   ├── database/               # D1 连接/事务/通用 DB 类型
│   │   ├── storage/                # R2 基础操作
│   │   ├── cache/                  # KV 基础操作
│   │   ├── auth/                   # 鉴权基础能力（会话/令牌校验）
│   │   ├── http/                   # 响应/错误映射/请求辅助
│   │   ├── logger/
│   │   └── errors/
│   │
│   ├── lib/                        # 通用工具（纯逻辑/客户端通用）
│   │   ├── utils/
│   │   ├── constants/
│   │   ├── formatters/
│   │   ├── validators/
│   │   └── client/
│   │
│   ├── hooks/                      # 全局 React Hooks
│   ├── providers/                  # 全局 React Providers
│   ├── config/                     # 应用静态配置/默认值
│   └── types/                      # 全局共享类型
│
├── db/                             # 数据库迁移/结构（按需：schema/seeds）
│   └── migrations/
├── scripts/                        # 项目脚本
├── tests/                          # 跨模块集成 / E2E
├── docs/                           # 项目文档
├── ecosystem/                      # 外部生态工具/集成（独立）
├── tools/                          # 开发辅助工具（非运行时）
├── design-previews/                # 设计预览（非运行时）
│
├── open-next.config.ts             # OpenNext 配置（根目录保留）
├── worker.ts                       # Worker 入口（根目录保留）
├── wrangler.jsonc                  # Wrangler 配置（根目录保留）
├── wrangler.local.jsonc            # 本地 Wrangler 配置（如有）
├── wrangler.prod.jsonc             # 生产 Wrangler 配置（如有）
├── cloudflare-env.d.ts             # Cloudflare env 类型
├── next.config.ts
├── tsconfig.json
├── biome.json
├── vitest.config.ts
├── lefthook.yml
├── package.json
└── README.md
```

说明：

- `app/`、`features/`、`components/`、`server/`、`lib/` 等应用代码统一进入 `src/`。
- `public/`、`db/`、`scripts/`、`tests/`、`docs/`、`ecosystem/`、`tools/` 等非应用源代码目录保留在根目录。
- OpenNext/Cloudflare/构建配置保留在根目录；其运行时绑定访问逻辑在 `src/server/cloudflare/` 封装。
- 路由树以实际业务为准；文档中的目录名仅作示意。

---

## 3. 核心目录职责

### 3.1 `src/app` — 路由入口层

**职责：只做路由组织与请求适配，不承载复杂业务。**

- `page.tsx`：页面入口（取参、调用 feature、组合页面）。
- `layout.tsx`：布局。
- `route.ts`：API Route Handler（HTTP 适配）。
- `loading.tsx` / `error.tsx` / `not-found.tsx`：状态边界。

页面入口示例：

```tsx
// src/app/(public)/[slug]/page.tsx
import { PostDetailPage } from '@/features/posts/client'

export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  return <PostDetailPage slug={slug} />
}
```

约束：

- `page.tsx` / `route.ts` 不直接写复杂 SQL、业务规则或大型 UI。
- `(public)` 这类路由组不产生 URL 路径；`dashboard` 等普通目录会产生路径。
- `app/dashboard/*` 只做路由与页面编排，数据组装调用各 Feature 的公开能力。

### 3.2 `src/features` — 业务功能层（核心）

所有具体业务代码优先放在对应 Feature 内，而不是直接堆入 `components/` 或 `lib/`。

推荐模块结构（按需创建，不要求每个 Feature 齐全）：

```text
features/posts/
├── components/      # 业务专属 UI
├── pages/           # 页面级组件/组合
├── hooks/           # 业务 Hooks
├── services/        # 业务用例/流程编排
├── repositories/    # 数据访问（D1/持久化）
├── schemas/         # Zod 等校验
├── types/           # 领域类型
├── constants/       # 业务常量
├── utils/           # 业务内部工具
├── client.ts        # 客户端公开入口（可选）
├── server.ts        # 服务端公开入口（可选，server-only）
├── index.ts         # 仅导出无边界风险的共享内容（可选）
└── README.md        # 复杂模块说明（按需）
```

Feature 内部职责：

| 目录                                   | 职责                     |
| -------------------------------------- | ------------------------ |
| `components/`                          | 当前业务专属 UI 组件     |
| `pages/`                               | 页面级组件与页面组合     |
| `hooks/`                               | 当前业务专属 React Hooks |
| `services/`                            | 业务规则、用例、流程编排 |
| `repositories/`                        | 数据读取/写入/持久化     |
| `schemas/`                             | 输入输出校验（Zod 等）   |
| `types/`                               | 当前业务类型             |
| `constants/` / `utils/`                | 当前业务常量/内部工具    |
| `client.ts` / `server.ts` / `index.ts` | 模块公开入口             |

#### Feature 划分（候选，按实际增减）

| Feature                     | 主要职责                                        | 备注                                 |
| --------------------------- | ----------------------------------------------- | ------------------------------------ |
| `auth`                      | 登录、会话、令牌、权限校验                      | 与 `server/auth`（基础能力）配合     |
| `posts`                     | 文章领域模型、CRUD、发布/草稿、查询、Feed/详情  | 内容领域核心                         |
| `editor`                    | 编辑器体验（Tiptap/Novel/BlockNote）、编辑态 UI | 调用 posts/ai/media 公开能力         |
| `categories` / `tags`       | 分类/标签管理                                   |                                      |
| `media`                     | 上传、图片/资源管理、元数据                     | R2 基础能力在 `server/storage`       |
| `ai`                        | AI 文本/生图/模型配置与调用编排                 | 密钥与 provider 细节不泄露到 client  |
| `settings`                  | 站点设置、导航、可配置项                        | 区分于 `config/`（静态默认）         |
| `appearance`                | 主题、字体、外观                                |                                      |
| `search`                    | 检索与搜索结果                                  |                                      |
| `memos`                     | 备忘录/短内容领域                               | 当前仓库已存在                       |
| `publishing`（含 wechat）   | 外部发布/导出（如微信）                         | 当前仓库已存在相关代码，可按规模独立 |
| `comments` / `analytics` 等 | 对应业务域                                      | **仅在实际存在时建立**               |

边界规则（关键）：

- **`posts` vs `editor`**：`posts` 负责内容领域（模型、持久化、发布规则、查询）；`editor` 负责编辑体验（编辑器 UI、编辑态交互、工具栏/扩展），不拥有文章领域规则的“第二套实现”。
- **`dashboard` 不是 Feature**：它是路由/页面组织区域；业务归属 `posts`、`settings`、`analytics` 等模块。
- 新 Feature 的判定标准：有独立业务语义，且具备独立路由/数据/权限边界或可复用的领域逻辑。

### 3.3 `src/components` — 全局共享组件

只放**真正跨 Feature** 使用的组件。

```text
components/
├── ui/          # 基础 UI（Button/Input/Dialog...）
├── layout/      # 通用布局（Header/Footer/Sidebar/Container）
├── feedback/    # Toast/Dialog/Loading
└── common/      # 通用业务无关组件（Logo/EmptyState...）
```

判断原则：

- 多个 Feature 复用 -> `components/`。
- 仅单个 Feature 使用 -> `features/<name>/components/`。
- 不因“看起来通用”就提前上提到全局；先就近放置。

### 3.4 `src/server` — 服务端基础设施

集中管理运行时环境与基础设施能力，**不承载业务规则**。

```text
server/
├── cloudflare/   # env/bindings/context（对接 cloudflare-env）
├── database/     # D1 连接、事务、通用 DB 类型
├── storage/      # R2 基础读写
├── cache/        # KV 基础读写
├── auth/         # 会话/鉴权基础能力
├── http/         # 响应封装、错误映射、请求辅助
├── logger/
└── errors/       # 统一错误类型/码
```

边界示例：

- `server/storage/r2.ts`：R2 上传/删除/读取等基础操作。
- `features/media/services/media.service.ts`：图片上传业务流程。
- `features/media/repositories/media.repository.ts`：图片元数据持久化。
- `server/auth/*`：会话解析/校验等基础能力；`features/auth/*`：登录流程与业务规则。

规则：

- `server/` 不依赖 `features/`、不依赖 React UI。
- `worker.ts`、`open-next.config.ts`、`wrangler*.jsonc` 保留根目录；`src/server/cloudflare/*` 负责在应用内统一读取 bindings/env。

### 3.5 `src/lib` — 通用工具与客户端库

存放不属于特定业务、也不属于服务端基础设施的通用代码。

```text
lib/
├── utils/        # 纯函数（cn/debounce 等）
├── constants/
├── formatters/
├── validators/   # 通用校验（非领域规则）
└── client/       # 浏览器端通用能力（fetcher/storage 等）
```

约束：

- 不把业务代码默认塞进 `lib/`。
- 现存于根 `lib/` 的 UI 组件/业务逻辑，迁移时必须归位到 `features/*` 或 `components/*` 或 `server/*`。

### 3.6 `src/hooks` — 全局 Hooks

只放跨多个业务模块复用的 Hooks（如 `useDebounce`、`useMediaQuery`）。业务专属 Hooks 放在 `features/<name>/hooks/`。

### 3.7 `src/providers` — 全局 Provider

只放应用级 Context（Theme/Toast/Query 等）。Feature 专属 Provider 放在 Feature 内部。

### 3.8 `src/config` — 应用配置

静态配置、默认值、配置解析（如站点信息、导航默认值、环境变量解析的非敏感部分）。

区分：

- `config/`：应用静态配置/默认值。
- `server/cloudflare/`：运行时绑定与环境访问。
- `features/settings/`：用户可修改的站点设置（业务）。

### 3.9 `src/types` — 全局共享类型

只放跨业务共享类型（如通用 API 响应、分页、Cloudflare 辅助类型）。

- 业务类型留在 `features/<name>/types/`。
- 避免巨型 `types/index.ts`；按领域拆文件。

---

## 4. 前后端职责与调用关系

保持前后端一体化的同时，维持清晰分层。

页面/RSC 调用链：

```text
app/page (RSC) -> features/*/pages|components -> features/*/services -> features/*/repositories -> server/* -> D1/R2/KV
```

HTTP 调用链：

```text
HTTP Request -> app/api/**/route.ts -> features/*/services -> features/*/repositories -> server/* -> Cloudflare Resources
```

职责：

- **Page/Layout**：路由入口与页面组合。
- **Route Handler**：HTTP 协议适配（鉴权、参数解析、响应映射）。
- **Service**：业务规则与用例编排。
- **Repository**：数据访问与持久化。
- **Server**：基础设施实现。

### 4.1 Route Handler 规范

`route.ts` 保持薄：

- 只做：鉴权/权限前置检查、参数解析、调用 service、映射 HTTP 响应。
- 统一错误映射到 `server/errors` / `server/http`。
- 不写 SQL、不写业务规则、不直接操作 R2/KV 细节（除非极薄的基础设施路由，且仍应封装）。

```ts
// src/app/api/posts/route.ts
import { NextResponse } from 'next/server'
import { createPost } from '@/features/posts/server'

export async function POST(request: Request) {
  const body = await request.json()
  const post = await createPost(body)
  return NextResponse.json(post)
}
```

> 实际实现需补齐：输入校验、鉴权、统一异常处理与状态码映射。

### 4.2 Service 规范

- Service 是业务逻辑的主要位置：校验业务规则、权限、编排 repository/其他 feature 公开能力。
- 输入使用 `schemas` 校验；输出返回领域对象或明确的结果类型。
- 不依赖 `NextRequest/NextResponse`、不依赖浏览器 API。

### 4.3 Repository 规范

- 只负责数据读写与数据映射（D1/存储元数据等）。
- 不负责 HTTP、UI、业务流程编排。
- 命名建议统一：`find*` / `list*` / `create*` / `update*` / `delete*`。
- SQL/持久化细节集中在 repository，避免散落在 page/route/service。

---

## 5. 模块依赖与公开接口

### 5.1 允许的依赖

| 来源         | 可以依赖                                                                      |
| ------------ | ----------------------------------------------------------------------------- |
| `app`        | `features`（公开入口）、`components`、`providers`、`config`、`lib`            |
| `features`   | `components`、`lib`、`server`、`types`、`config`、其他 Feature 的**公开入口** |
| `components` | `lib`、`types`、`config`                                                      |
| `server`     | `lib`、`config`、`types`                                                      |
| `hooks`      | `lib`、`types`                                                                |
| `providers`  | `components`、`lib`、`types`、`config`                                        |
| `lib`        | `types`（保持纯净）                                                           |

### 5.2 禁止的依赖

1. `components` / `lib` 不得反向依赖 `features` 内部实现。
2. `server` 不得依赖 React UI / hooks / client-only 代码。
3. Client Component 不得直接导入服务端模块（DB、密钥、R2/KV 直连、`server-only` 模块）。
4. Feature 不得深度导入其他 Feature 内部文件（绕过公开入口）。
5. `app` 不承载核心业务逻辑。
6. 禁止循环依赖（尤其是 Feature 之间）。

### 5.3 公开入口约定（Next.js 边界友好）

为避免 barrel 导出把服务端代码泄露到客户端 bundle，推荐按入口拆分：

- `features/foo/client.ts`：客户端可用导出（components/hooks/client-safe utils）。
- `features/foo/server.ts`：服务端导出（services/repositories），文件顶部标记 `import 'server-only'`。
- `features/foo/index.ts`（可选）：**仅**导出无边界风险的共享类型/常量；不转发 server-only 模块。

跨模块示例：

```ts
import { getPostBySlug } from '@/features/posts/server' // server side
import { PostCard } from '@/features/posts/client' // client side
```

避免：

```ts
import { getPostBySlug } from '@/features/posts/repositories/post.repository'
```

---

## 6. 客户端与服务端边界

Next.js App Router 同时支持 Server Components 与 Client Components，必须显式隔离。

**服务端专属（必须留在 server）：**

- 数据库查询、Cloudflare bindings/env 访问、R2/KV 操作。
- 鉴权、密钥处理、服务端业务逻辑。

**客户端专属：**

- 交互式 UI、表单、浏览器存储、客户端状态、编辑器交互。

约束：

- 服务端专属模块顶部添加 `import 'server-only'`。
- 编辑器（Tiptap/Novel 等）注意 Client Component 边界，避免把编辑器依赖拖入 Server Component。
- 通过 route handler / server action / server-only service 暴露服务端能力给客户端。

---

## 7. Feature 模块协作

Feature 可以协作，但必须有边界：

- 每个 Feature 拥有自己的领域边界与数据所有权。
- 跨模块调用只走对方公开入口（优先 service/facade）。
- 不直接操作其他 Feature 的 repository / 内部状态。
- 避免双向循环依赖；复杂编排放在发起方的 `services/`（应用用例）中。

示例：`editor` 可组合 `posts`、`ai`、`media` 的公开能力，但不复制这些模块的业务实现。

---

## 8. 测试规范

优先就近测试：

```text
features/posts/services/post.service.test.ts
features/posts/repositories/post.repository.test.ts
features/posts/components/PostCard.test.tsx
```

跨模块测试：

```text
tests/integration/
tests/e2e/
```

原则：

- **Unit**：纯函数、service、组件行为。
- **Integration**：Feature 与 DB/基础设施协作（含迁移/绑定的本地验证）。
- **E2E**：关键用户流程。

约定：测试文件统一使用 `*.test.ts(x)`（与仓库现有 Vitest 配置一致）。

---

## 9. 命名规范

统一采用 **点号风格（dot-suffix）** 区分文件角色，文件名主体使用 kebab-case。

| 类型       | 规范                                            | 示例                                |
| ---------- | ----------------------------------------------- | ----------------------------------- |
| React 组件 | PascalCase                                      | `PostCard.tsx`                      |
| Hooks      | `use` + camelCase                               | `usePosts.ts`                       |
| Service    | `kebab-case.service.ts`                         | `post.service.ts`                   |
| Repository | `kebab-case.repository.ts`                      | `post.repository.ts`                |
| Schema     | `kebab-case.schema.ts`                          | `post.schema.ts`                    |
| Types      | `kebab-case.types.ts`                           | `post.types.ts`                     |
| 常量       | `kebab-case.constants.ts`（或 `kebab-case.ts`） | `post.constants.ts`                 |
| 工具       | `kebab-case.ts`                                 | `format-date.ts`                    |
| 测试       | 原名 + `.test.ts(x)`                            | `post.service.test.ts`              |
| 目录       | kebab-case（业务目录用业务名）                  | `features/posts/`、`components/ui/` |

补充约定：

- 目录名统一小写 kebab-case，避免大小写混用。
- 同一类文件保持同一种风格，不混用 `postService.ts` 与 `post.service.ts`。
- 公开入口文件名固定：`client.ts` / `server.ts` / `index.ts`。

---

## 10. 迁移方案（渐进式）

不做一次性大重构；每个 Phase 可独立验证、可回滚。

### 10.1 现状 -> 目标归位映射（基于当前仓库）

> 基于当前 `app/`、`lib/`、`components/` 的实际结构整理；迁移时以“职责归位”为准，同名不强求。

| 现状（示例）                                                                                                                                                                                                            | 目标归位                                                              | 说明                                                                                         |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `app/api/admin/login                                                                                                                                                                                                    | logout                                                                | session`、`lib/admin-auth.ts`、`lib/admin-session-client.ts`、`lib/password.ts`              | `features/auth/`（`server.ts` / services / schemas） + `src/server/auth/`（会话校验基础能力） | 登录流程与权限规则归 auth feature；通用会话/鉴权基础能力归 server |
| `app/api/posts/*`、`app/[slug]`、`app/category/*`、`app/feed.xml`、`lib/repositories/posts.ts`、`lib/repositories/post-mappers.ts`、`lib/post-utils.ts`、`lib/related-content.ts`                                       | `features/posts/`                                                     | 文章领域模型、查询、发布、详情/列表/Feed 组装                                                |
| `app/editor/*`、`app/api/editor/*`、`components/editor/*`、`components/NovelEditor*.tsx`、`lib/editor-*`、`lib/editor/*`                                                                                                | `features/editor/`                                                    | 编辑器体验与编辑态交互；不承载文章领域规则                                                   |
| `app/api/admin/categories`、`lib/repositories/categories.ts`、`components/CategorySelector.tsx`                                                                                                                         | `features/categories/`                                                | 分类领域                                                                                     |
| `app/api/admin/tokens`（如为内容/标签相关 token）/ 标签相关代码（若存在）                                                                                                                                               | `features/tags/` 或对应领域                                           | 按实际业务归属；无独立领域时不单独建 Feature                                                 |
| `app/api/uploads`、`app/api/images/*`、`app/api/editor/media-assets`、`lib/repositories/media-assets.ts`、`lib/client-image.ts`、`lib/default-cover-images.ts`、`components/MediaAssetLibrary.tsx`、`components/Image*` | `features/media/` + `src/server/storage/`                             | R2 基础操作在 server/storage；上传/媒体业务在 media feature                                  |
| `app/api/editor/ai*`、`app/api/admin/ai*`、`lib/ai*.ts`、`lib/ai-post-generator/*`、`lib/ai-modal.tsx`、`components/EditorAiChatPanel.tsx`、`components/ImageGenerationModal.tsx`                                       | `features/ai/`（必要时拆 `features/ai-post-generator/`）              | AI 配置、生成、图像、对话编排；provider/密钥仅服务端                                         |
| `app/api/settings/*`、`app/api/admin/settings`、`lib/site*.ts`、`lib/repositories/settings.ts`                                                                                                                          | `features/settings/` + `src/config/`                                  | 可编辑站点设置归 settings；静态默认值归 config                                               |
| `app/api/settings/appearance`、`lib/appearance.ts`、`components/Theme*`、`components/themes/*`                                                                                                                          | `features/appearance/`                                                | 主题/字体/外观                                                                               |
| `app/api/search`、`lib/repositories/search.ts`、`components/SearchBar.tsx`、`components/SearchEntry.tsx`                                                                                                                | `features/search/`                                                    | 检索能力                                                                                     |
| `app/api/memos/*`、`lib/repositories/memos.ts`、`lib/server/memo-payload.ts`                                                                                                                                            | `features/memos/`                                                     | 备忘录/短内容领域（当前仓库已存在）                                                          |
| `app/api/admin/wechat-*`、`lib/wechat-*`、`components/WeChat*`、`components/ExternalPublishModal.tsx`                                                                                                                   | `features/publishing/`（WeChat/外部发布）                             | **已落地（主体）**：发布域代码/组件已归位到 `src/features/publishing/*`                      |
| `lib/markdown/*`、`lib/code-highlight.ts`、`lib/math-*`、`lib/plantuml.ts`、`lib/ruby-render.ts`                                                                                                                        | `features/posts/`（渲染子模块）或 `src/lib/markdown/`                 | 若仅内容渲染复用，可作为 posts 下的 `rendering/` 或独立 `lib/markdown`（需二选一并保持一致） |
| `lib/db.ts`、`lib/cloudflare.ts`、`lib/cache.ts`、`lib/runtime-capabilities.ts`                                                                                                                                         | `src/server/database/`、`src/server/cloudflare/`、`src/server/cache/` | **已落地（主体）**：基础设施已下沉；`lib/db.ts` compat 已删除                                |
| `lib/server/route-helpers.ts`、`lib/server/cors.ts`、`lib/server/www-rebuild.ts`                                                                                                                                        | `src/server/http/` 或对应 server 子模块                               | HTTP/运行时辅助                                                                              |
| `lib/utils/*`、`lib/formatters/*`（若有）、`lib/chinese-copywriting.ts` 等纯函数                                                                                                                                        | `src/lib/`                                                            | 通用纯逻辑                                                                                   |
| `components/ui`/layout/feedback/common（跨域）                                                                                                                                                                          | `src/components/*`                                                    | 仅保留真正跨 Feature 复用的组件                                                              |
| `worker.ts`、`open-next.config.ts`、`wrangler*.jsonc`、`cloudflare-env.d.ts`                                                                                                                                            | 根目录保留                                                            | 配置入口不进 `src/`；应用内通过 `server/cloudflare` 访问绑定                                 |

### Phase 1：建立 `src/` 骨架（已完成）

- 创建 `src/`，将 `app/`、`components/`、`lib/` 迁入 `src/`。
- 同步配置（**必须一起完成**）：
  - `tsconfig.json`：`paths`（`@/* -> ./src/*`）、`include/exclude`。
  - `next.config.ts` / 构建相关配置：确认路径与 alias 无硬编码。
  - `vitest.config.ts`：alias/测试路径。
  - `biome.json`：lint/format 覆盖范围。
  - Tailwind/PostCSS（若有 content 扫描）：包含 `src/**/*`。
  - OpenNext/Wrangler/脚本：确认引用路径（`open-next.config.ts`、`wrangler*.jsonc`、`worker.ts`、`scripts/*`）。
- 验收：`pnpm typecheck && pnpm test:run && pnpm build`。

### Phase 2：建立服务端基础设施层（已完成主体）

- 新建 `src/server/{cloudflare,database,storage,cache,auth,http,logger,errors}`（按需创建）。
- 从现有 `lib/` 中迁移**纯基础设施**代码（DB 连接、R2/KV 封装、env/bindings、通用鉴权基础）。
- 业务逻辑暂不混入 `server/`。
- 验收：同上 + 本地/预览环境关键链路可用。

### Phase 3：按 Feature 迁移业务（薄 slice，进行中）

建议优先级（按依赖少、边界清晰排序，按实际调整）：

1. `auth` → 2. `posts` → 3. `media` → 4. `categories/tags` → 5. `settings/appearance` → 6. `editor` → 7. `ai` → 8. `search` → 9. `memos/comments/analytics`（若存在）

当前进展（节选）：

- 已落地主体：`auth`、`posts`、`media`、`categories`、`settings/appearance`、`editor`、`ai`、`search`、`memos`、`publishing`。
- 已做 route 薄壳/服务下沉示例：`/api/posts`、`/api/uploads`、`/api/images/[...key]`、`/api/admin/posts/[slug]`、部分 admin/editor AI routes（含 `ai-chat` route 薄壳 + service）。
- 仍待继续：更多 fat route 内部分层（尤其 AI chat 大服务）、少量残余跨域组件收敛。

每迁一个 Feature：

- 迁移 `services/repositories/schemas/types` 与相关 UI/hooks。
- `app/*` 仅保留薄路由入口。
- 保持 URL/API/数据结构不变；单 Feature 单 PR。
- 验收：`pnpm typecheck && pnpm test:run && pnpm build`。

### Phase 4：整理全局共享层

- `components/` 只保留真正跨 Feature 组件。
- 全局 hooks/providers/config/types 归位。
- 清理 `lib/`：纯函数留 `lib/`，其余回收到 feature/server/components。

### Phase 5：固化架构约束（进行中）

- 以本文约定 + code review checklist 约束跨 Feature 内部导入、client/server 边界与导出面。
- 建议后续在 CI 中固定执行：typecheck、test、build（按项目现有流程）。
- 如边界回归增多，可再引入自动化检查（依赖图/导出面/类型级约束）。

### 迁移验收清单（每次）

- [ ] 路由 URL / API 契约无变化
- [ ] `pnpm typecheck` 通过
- [ ] `pnpm test:run` 通过
- [ ] `pnpm build` 通过
- [ ] 无 client bundle 引入 server-only 代码
- [ ] 无跨 Feature 深度导入

---

## 11. 架构原则（速查）

| 原则         | 约定                                         |
| ------------ | -------------------------------------------- |
| 源码统一     | 应用代码放 `src/`                            |
| 路由薄       | `app/` 只做路由入口/HTTP 适配                |
| 业务归位     | 业务代码优先归属 `features/*`                |
| 组件就近     | 先放 Feature，跨模块复用再上提 `components/` |
| 基础设施隔离 | `server/` 只放基础设施，不放业务             |
| 工具收敛     | `lib/` 只放通用纯逻辑/客户端通用             |
| 类型就近     | 业务类型在 Feature，全局类型才进 `types/`    |
| 数据访问集中 | SQL/持久化在 repository                      |
| 公开入口     | 跨 Feature 通过 `client.ts`/`server.ts` 协作 |
| 渐进迁移     | 小步迁移、每步可验证可回滚                   |

---

## 12. 维护说明

- 本文是架构规范文档，应随结构演进一起更新（纳入 PR 审查）。
- 当目录/边界约定发生变化时：先更新本文，再实施代码迁移。
- 若本文与代码现状不一致，以“现状快照 + 迁移计划”章节标注差异，并在迁移完成后收敛。
