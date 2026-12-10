# Flowy Agent Store — 官方网站与文档中心

<p align="center">
  <img src="src/assets/logo.png" alt="Flowy Agent Store Logo" width="120" />
</p>

<p align="center">
  <strong>本地优先（Local-First）智能体运行时的官方门户、双语文档站与资源市场</strong>
</p>

<p align="center">
  <a href="https://docusaurus.io/"><img src="https://img.shields.io/badge/Docusaurus-3.10-3ECC5F?logo=docusaurus" alt="Docusaurus 3.10" /></a>
  <a href="https://react.dev/"><img src="https://img.shields.io/badge/React-19-61DAFB?logo=react" alt="React 19" /></a>
  <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript" alt="TypeScript 7" /></a>
  <a href="https://pnpm.io/"><img src="https://img.shields.io/badge/pnpm-12-FF8A00?logo=pnpm" alt="pnpm 12" /></a>
  <a href="https://github.com/szStarWave/agent-store-site/blob/main/LICENSE"><img src="https://img.shields.io/badge/License-Apache--2.0-blue.svg" alt="License" /></a>
  <img src="https://img.shields.io/badge/Protocol-fp--23-orange" alt="Protocol fp-23" />
  <img src="https://img.shields.io/badge/Release-0.1.0--beta.16-blue" alt="Release 0.1.0-beta.16" />
</p>

---

## 📌 项目概述

**Flowy Agent Store** 是一款本地优先的智能体运行时：全链路执行、敏感凭据与会话状态 100% 驻留本机，通过统一的 App Server 协议对外提供专家（Agent）、技能（Skill）与连接器（MCP Connector）三类资源。

本仓库（`agent-store-site`）是它的**官方门户**，采用纯静态站点生成（SSG），承担三项核心职责：

1. 🎯 **产品落地页**：基于暖白珊瑚红视觉风格呈现产品全景、技术支柱、交互式工作流与多端兼容矩阵；
2. 📚 **双语技术文档站**：架构、快速开始、配置、TypeScript SDK、实操范式与版本迁移，中文 `/zh-CN/docs/*` 与英文 `/en-US/docs/*` 各 11 篇且结构严格对齐；
3. 🧩 **生态资源市场目录**：聚合专家 / 技能 / 连接器三大市场源的索引快照与元数据，支持全量检索与能力预览。

> [!NOTE]
> 本站原先基于 React Router v8（Framework 模式 + SSG）与 Vite 构建，现已整站迁移至 **Docusaurus 3.10**。迁移考量、架构取舍与避坑实践见 [迁移纪要](docs/docusaurus-migration.md)。

---

## 🔗 与其它仓库的关系

产品由三个**彼此独立**的仓库组成，没有任何一个需要检出另一个才能构建：

| 仓库 | 内容 | 与本仓的关系 |
| --- | --- | --- |
| `szStarWave/agent-store-site`（本仓） | 门户、双语文档、市场目录页 | — |
| `szStarWave/agent-store-sdk` | 四个 npm 包（`protocol` / `client` / `runtime-node` / `sdk`）及其发布脚本 | 它读本仓的 `content/release.json` 与两份 SDK 文档做一致性校验；本仓不读它 |
| `Michael-Lfx/allo` | Rust 宿主实现（`nomifun-app-server`） | 无任何关联 |

**分发渠道只有一个：npm。** 2026-12-05 起不再分发单文件二进制（npm 与 GitHub Release 均不再提供），`flowy-agent-store` CLI 已退役，其文档页仅作历史参数说明保留。

`content/release.json` 是本站对外宣布的版本号单一真源，必须与 `agent-store-sdk` 的 `packages/protocol/package.json` 同值。该约束由 SDK 仓的 `bun run check:release-sync` 强制校验。

---

## 🛠️ 技术栈与核心特性

- **静态站点生成（SSG）**：Docusaurus 3.10 驱动，预渲染全量 HTML，无服务端运行时依赖；
- **现代前端生态**：React 19 + TypeScript 7 + pnpm 包管理与脚本执行环境；
- **原生双语前缀架构**：单 Locale + 双 Docs 插件实例，严格保留 `/zh-CN/` 与 `/en-US/` 显式路由前缀，正文互链严格对称；
- **极简原生 CSS 架构**：纯 CSS 变量（`tokens.css`）+ 站点组件样式（`style.css`）+ Docusaurus 外壳覆盖（`docusaurus-overrides.css`），不依赖 Tailwind / UnoCSS 流水线；
- **历史锚点算法兼容**：内置 `src/remark/legacy-heading-ids.ts`，保证已有外链与历史锚点（含复杂中文标点）永久有效；
- **高性能市场树构建**：构建期只拷贝目录页所需的头像资产，规避静态目录大文件阻塞，产物严格控制在边缘托管上限之内。

---

## 🚀 快速开始

### 依赖环境

- [pnpm](https://pnpm.io/) ≥ 12（`corepack enable` 即得）或 Node.js ≥ 22
- Git

### 本地开发

```bash
git clone https://github.com/szStarWave/agent-store-site.git
cd agent-store-site

pnpm install
pnpm run dev          # http://127.0.0.1:5173
```

> [!TIP]
> Windows PowerShell 下若遇到 `safe-delete` / `trash` 相关报错，先执行 `$env:NODE_OPTIONS=""` 清空干扰变量再启动。

---

## 📋 常用命令

| 命令 | 类别 | 说明 |
| --- | --- | --- |
| `pnpm run dev` | 本地开发 | 热重载开发服务器（`docusaurus start --host 127.0.0.1 --port 5173`） |
| `pnpm run build` | 静态编译 | Docusaurus SSG 打包至 `build/`，随后由 `copy-market-tree.mjs` 抽取市场头像到 `build/source/` |
| `pnpm run preview` | 产物预览 | 本地静态托管 `build/`（不设 SPA 兜底，以暴露 404 漏拷贝） |
| `pnpm run serve` | 产物服务 | `docusaurus serve` |
| `pnpm run typecheck` | 类型检查 | `tsc --noEmit` |
| `pnpm run sync` | 市场同步 | `sync:tree` + `sync:market` 串联 |
| `pnpm run sync:tree` | 市场镜像 | 将三个市场工作目录镜像写入 `market-source/` 并生成 `_files.txt` |
| `pnpm run sync:market` | 快照生成 | 解析 `market-source/` 生成目录页数据源 `content/market.json` |
| `pnpm run import:experts` | 专家导入 | 从上游专家市场 bundle 拉取专家至站外副本与存档目录 |
| `pnpm run import:skills-index` | 技能索引导入 | 从 WMC 技能索引生成 `market-source/skills/`（只含清单与图标） |
| `pnpm run import:index` | 专家/连接器导入 | 从 WMC 索引生成 `market-source/{experts,connectors}/`（只含清单与图标） |
| `pnpm run check:docs-sync` | 文档门禁 | 双语文档结构强一致性（标题、代码块、表格、链接对称性） |
| `pnpm run test:docs-sync` | 文档测试 | 上述检测脚本自身的单元测试 |
| `pnpm run check:market` | 市场门禁 | 校验清单重复项，并核对 `market-source/` 与 `content/market.json` 一致 |
| `pnpm run test:market` | 市场测试 | 市场校验逻辑与清单算法的单元测试 |
| `pnpm run test:market-zips` | 归档测试 | 确定性 Zip 压缩、CRC32 校验与大小写防撞库单测 |
| `pnpm run check:release` | 发布门禁 | 综合大门禁：`check:docs-sync` + `test:docs-sync` + `check:market` + `test:market` + `test:market-zips` + `typecheck` |

---

## 🏛️ 目录结构

```text
agent-store-site/
├── .agents/                 # 智能体技能配置（skills/：agent-store-docs-polish、market-maintenance）
├── content/                 # 权威内容与数据源
│   ├── docs/                # 双语 Markdown 文档（非生成物，纯 Markdown 解析）
│   │   ├── zh-CN/           # 中文文档 11 篇
│   │   └── en-US/           # 英文文档 11 篇（与 zh-CN 结构 100% 对齐）
│   ├── market.json          # 目录页聚合快照（由 sync:market 生成）
│   ├── market-hosts.json    # 市场托管地址映射（本地镜像自检用）
│   └── release.json         # 对外版本号单一真源（站点 UI 读它）
├── docs/                    # 面向维护者的开发与运维指南（不进入站点编译）
├── market-source/           # 市场索引镜像（三个市场，只含清单与图标）
│   ├── experts/
│   ├── skills/
│   └── connectors/
├── scripts/                 # 研发工程脚本
│   ├── check-docs-sync.mjs  # 双语文档结构门禁（+ .test.mjs）
│   ├── check-market.mjs     # 市场一致性门禁（+ .test.mjs）
│   ├── copy-market-tree.mjs # 构建后抽取市场头像到 build/source/
│   ├── sync-market-tree.mjs # 工作目录 → market-source/ 镜像
│   ├── sync-market-data.mjs # market-source/ → content/market.json
│   ├── import-*.mjs         # 上游 / WMC 索引导入
│   ├── pack-market-zips.mjs # 遗留市场打包（+ .test.mjs）
│   ├── publish-market-zips.mjs
│   ├── optimize-skill-icons.py # 技能图标体积优化（Python 辅助）
│   └── preview.mjs          # 产物本地托管
├── src/                     # 站点应用源码
│   ├── assets/              # 全局静态媒体资源（Logo、实拍截图等）
│   ├── clientModules/       # 客户端增强模块（Prism JSONC 高亮补全）
│   ├── components/          # 通用 React 组件（代码复制、SEO、折叠问答等）
│   ├── css/                 # 样式体系（tokens / style / docusaurus-overrides）
│   ├── i18n/                # UI 文本字典与上下文（zh-CN.ts / en-US.ts）
│   ├── lib/                 # 基础工具库（locale 常量、市场数据模型、docOrder 排序表）
│   ├── pages/               # 页面级路由（根重定向、双语首页、市场页、文档入口）
│   ├── plugins/             # 本地 Docusaurus 插件（开发态源码映射、作用域隔离）
│   ├── remark/              # Remark AST 转换（历史锚点兼容）
│   ├── theme/               # Swizzle 主题扩展（Root 注入、导航与页脚包装）
│   ├── types/               # 站点全局类型声明
│   └── views/               # 核心大视图（Landing 落地页、Market 市场页）
├── static/                  # 纯静态资源（仅 favicon.ico；市场资产严禁放这里）
├── docusaurus.config.ts     # Docusaurus 核心配置（双 Docs 实例、Prism、构建规则）
├── edgeone.json             # 腾讯云 EdgeOne Makers 部署与缓存规则
├── package.json             # 依赖声明与任务脚本
└── tsconfig.json            # TypeScript 编译选项
```

---

## 📦 市场资源与托管机制

### 市场源规格（对外接口已退役）

本站**不再**作为市场源对外分发清单或文件树。官方客户端直接消费上游索引型市场（ModelScope）：

| 市场类型 | 客户端清单（官方源） |
| --- | --- |
| 专家市场（Experts） | `…/wb-market/experts/index.json`（每条一个 `tar.gz`） |
| 技能市场（Skills） | `…/wb-market/skills/index.json`（共享 `payload` zip + 条目 `member`） |
| 连接器市场（Connectors） | `…/wb-market/connectors/index.json`（共享 `payload` zip + 条目 `member`） |

生产环境 `HOSTED_DEFAULT` 为空：`/source/<market>/…` 与 `_files.txt` 不对外提供（`/source/**` 只剩目录页头像）。`market-source/` 内的 `_files.txt` 与 `content/market-hosts.json` 仅供本地镜像自检与遗留 zip 打包，**不是客户端契约**。

### 生产托管边界与优化

1. **避免静态目录遍历风暴**
   - 市场源镜像（当前索引型，约 1.7k 文件；历史全量载荷曾达 22,600+ 文件）**严禁置于 `static/` 下**；
   - Docusaurus 编译时会深层全量拷贝 `static/`，会拖垮本地开发与 CI 构建；
   - 构建结束后由 `scripts/copy-market-tree.mjs` 按需精准抽取卡片所需图标（约 1,708 个）到 `build/source/`。
2. **ModelScope 归档解耦**
   - 官方市场以索引型（`wb-market/<market>/index.json` + `payload` / `entries`）托管在 ModelScope，由 `workbuddy-market-collect` 生成并上传；
   - 本站严守边缘托管的两项硬限制（**文件总数 ≤ 20,000**、**单文件 ≤ 25 MiB**），只托管目录页图片与轻量元数据。

---

## 🔒 核心开发约束

### 1. 生成物严禁手工编辑

- `market-source/` 是上游市场的镜像，`content/market.json` 是目录页快照，**两者只能由 `pnpm run sync`（或对应 `import:*`）写入**；
- 两个产物强关联，必须成对提交，严禁单侧修改，否则页面与静态文件映射会失配；
- 每次修改后必须跑通 `pnpm run check:market`。

### 2. 双语技术文档结构强对齐

- `content/docs/zh-CN/` 与 `content/docs/en-US/` 必须同名同数量（当前各 11 篇）；
- 翻译可以本土化重写，但**标题层级、代码块数量与标注语言、表格列数、相对路由链接必须 100% 对齐**；
- 新增或调整文档须在 `src/lib/docOrder.ts` 同步登记，构建期会核验；
- 提交前必须通过 `pnpm run check:docs-sync`。

### 3. 禁止开启 Docusaurus 内置 i18n

站点要求 URL 保留显式 `/zh-CN/` 与 `/en-US/` 前缀（正文存在上百处强依赖前缀的静态链接）。Docusaurus 默认 i18n 会省略默认语言前缀，因此本项目采用单 locale + 两个独立 docs 插件实例，切勿启用全局 i18n。

### 4. 禁止给 `package.json` 添加 `"type": "module"`

Docusaurus 生成的 `.docusaurus/*.js` 为 CommonJS 形态；一旦根目录标记为 ESM，Webpack 在构建 Server Bundle 时会把部分模块当作原生 ESM，导致 `require.resolveWeak` 丢失并在 SSG 渲染阶段抛异常。

### 5. UI 字符串双向成对增加

全站 UI 文本收敛于 `src/i18n/zh-CN.ts` 与 `src/i18n/en-US.ts`，增改时必须两侧同步；`zh-CN` 作为兜底回退语言。

---

## 🚢 部署与发版

### 边缘托管（EdgeOne Makers）

站点托管于**腾讯云 EdgeOne Makers（Pages）**，构建配置见 [`edgeone.json`](./edgeone.json)：

```json
{
  "installCommand": "corepack pnpm install --frozen-lockfile --config.minimumReleaseAge=0",
  "buildCommand": "pnpm run build",
  "outputDirectory": "build"
}
```

- **静态长期缓存**：`/assets/**`（哈希资源）`max-age=31536000, immutable`；
- **强校验缓存**：`/source/**`（无哈希的头像与元数据）`max-age=0, must-revalidate`，图标更换后即时生效；
- **拒绝 SPA 兜底**：`rewrites` 为空数组，切勿添加回退 `index.html` 的规则，否则静态资源 404 时会把 HTML 当 JS 加载并语法崩溃。

> [!WARNING]
> EdgeOne 的 GitHub 自动构建触发可能偶发延迟或失效。推送 `main` 后未自动部署时，需走 OpenAPI 手动触发，步骤见 [手动触发部署指南](docs/deploy-trigger.md)。

### 发版协同机制

本站的发布是**文档与公告**性质的，npm 包的发布由 `agent-store-sdk` 负责：

1. 版本号单一真源是 [`content/release.json`](./content/release.json)，仅需修改此文件；
2. 它必须等于 `agent-store-sdk` 的 `packages/protocol/package.json`。那个仓的 `bun run check:release-sync` 会读本仓的 `release.json` 与两份 `typescript-sdk.md`，校验版本号与文档化路由拆分（当前 `57 / 84`）同时对齐 不一致时该门禁失败；本仓没有能力读取该仓，故不设反向校验；
3. 本仓侧发布动作与验收判据见 [发布流程指南](docs/release-process.md)；
4. 上线前在本仓跑通 `pnpm run check:release`。

---

## 📖 维护文档索引

| 文档路径 | 内容 |
| --- | --- |
| [`docs/docusaurus-migration.md`](docs/docusaurus-migration.md) | **架构迁移纪要**：框架取舍、目录映射、Swizzle 包装与核心踩坑 |
| [`docs/market-maintenance.md`](docs/market-maintenance.md) | **市场维护手册**：条目规范、同步操作、冲突处理、托管边界与门禁排错 |
| [`docs/release-process.md`](docs/release-process.md) | **本站发行流程**：版本真源、发布动作序列与部署后验证 |
| [`docs/deploy-trigger.md`](docs/deploy-trigger.md) | **EdgeOne 手动触发**：Pages API 鉴权、签名构建、日志排查 |
| [`docs/connector-coverage.md`](docs/connector-coverage.md) | **连接器覆盖现状**：生态分类、成熟度评级与近似项甄别 |
| [`docs/market-expert-import-plan.md`](docs/market-expert-import-plan.md) | **专家批量导入方案**：从上游 bundle 获取专家与版本快照规范 |
| [`docs/modelscope-mcp-api.md`](docs/modelscope-mcp-api.md) | **ModelScope 市场 API**：索引型市场的接口形态与鉴权 |

---

## 📄 开源许可证

本项目基于 [Apache License 2.0](LICENSE) 开源。
