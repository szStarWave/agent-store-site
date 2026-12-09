# 发布流程（本站仓规范）

> 最后核对：2026-12-09
>
> **本站只做文档与公告，不再分发任何可执行产物。** 2026-12-05 起单文件二进制退役，npm 是唯一分发渠道，四个包（`protocol` / `client` / `runtime-node` / `sdk`）由 `agent-store-sdk` 仓发布。本站的发布动作就是：把文档与版本号改到位、跑通门禁、合并、触发部署。

## 1. 站点仓在发布体系中的角色

| 角色 | 落点 | 一致性契约 |
|---|---|---|
| **官网前端**（落地页 / 兼容性矩阵） | `src/pages/`、`src/views/` | 页面文案与当前分发方式一致（**不要再出现下载二进制**的描述） |
| **双语技术文档站** | `content/docs/{zh-CN,en-US}/` | 与 SDK 的 wire 面严格对齐：协议指纹（当前 `fp-23`）、`pack_format`（当前 `5`）、路由拆分计数（当前 `57 / 84`） |
| **市场目录页** | `content/market.json` + `market-source/` | 只做展示；客户端实际消费 ModelScope 的 `wb-market/<market>/index.json` |
| **可执行产物分发** | — | **已退役**，本站不产出、不托管、不链接任何二进制 |

### 版本号

- 单一真源：`content/release.json` 的 `version`（当前 `0.1.0-beta.16`）。
- 必须与 `agent-store-sdk` 的 `packages/protocol/package.json` 同值。
- 这条不变量**由 SDK 仓的 `bun run check:release-sync` 强制**：它读本站的 `release.json` 与两份 `typescript-sdk.md`，比对版本号与文档化路由拆分。本站没有能力反向检查那个仓，因此本仓不设跨仓门禁。

## 2. 发布步骤

### 阶段 0：前置条件

- `agent-store-sdk` 已经完成 npm 发布（或至少已确定目标版本号）；
- 本仓工作树 clean，`pnpm install` 已完成。

### 阶段 1：文档同步

按 SDK 仓本次变更更新 `content/docs/`：

- 协议指纹 / `pack_format` / 路由拆分计数（三处都在 `typescript-sdk.md` 的表格与 §5.3）；
- 新增或变更的 RPC 方法、错误码、`StoreItem` / `ExpertConnectorRef` 等类型；
- `changelog` 的待发布台账与 `upgrade.md` 的升级指引。

**验收**：`pnpm run check:docs-sync` 输出 `0 drift`（中英 10 页结构必须完全对称）。

### 阶段 2：版本号

把 `content/release.json` 的 `version` 改成目标版本。改完去 SDK 仓跑一次 `bun run check:release-sync` —— 那是唯一会验证"站点宣布的版本 == 实际发布版本"的地方。

### 阶段 3：门禁

```bash
pnpm run check:release
```

覆盖：文档结构同构、文档同步单测、市场一致性、市场打包单测、TypeScript 全量类型检查。

> 市场门禁需要 `market-source/` 与 `content/market.json` 存在。全新克隆里它们不在，先跑 `pnpm run import:index` / `import:skills-index` / `sync:market`（或 `pnpm run sync`）。

### 阶段 4：提交与合并

```bash
git switch -c docs/release-v<版本号> origin/main
git commit -am "docs(release): 发布 v<版本号>"
git push -u origin docs/release-v<版本号>
# 开 PR 并合并，然后 git switch main && git pull --ff-only
```

禁止直接提交 `main`。

### 阶段 5：触发部署

取合并后 `main` 的 40 位 sha，**用 EdgeOne Makers API 手动下发构建**（`RepoCommitHash` 用该 sha）。EdgeOne 的 GitHub Webhook 自动触发自 2026-09-17 起失效，项目属性为 `Github` 型，CLI 产物上传通道不可用。接口规范、请求体结构与实测记录见 [`deploy-trigger.md`](deploy-trigger.md)。

### 阶段 6：部署后验收

1. **SSG 预渲染**：直接访问 `/<lang>/docs/typescript-sdk`，服务端应返回完整 HTML 正文，而非客户端空容器；
2. **构建配额**：构建日志中不得出现 `File count exceeds project limit` 或 `File size limit exceeded`；
3. **退役资源 404**：`/source/<market>/_files.txt` 及历史静态目录必须 **HTTP 404**（市场已改由 ModelScope 托管，这是切流成功的关键判据）；
4. **静态图标寻址**：目录页头像返回 200，且 URL 大小写与磁盘资源一致；
5. **文案一致性**：落地页不得出现"下载单文件二进制 / 安装包"一类已退役的引导。

### 阶段 7：归档

在 `changelog` §2 追加正式发布记录（版本号、日期、变更明细），把 §4 的未发布条目移入正式列表；同步 `upgrade.md` §8。

## 3. 核心硬性约束

1. **必须用 `pnpm run build`**：直接调 `docusaurus build` 会跳过 `scripts/copy-market-tree.mjs`，产物缺头像，线上目录页全部降级为字母占位符。（`pnpm run preview` 刻意禁用 SPA 兜底，就是为了让这类遗漏立刻暴露。）
2. **新增文档必须在 `src/lib/docOrder.ts` 注册**：侧边栏顺序表与磁盘文件集合强绑定，`docusaurus.config.ts` 在构建期做严格核验，漏注册直接阻断构建。
3. **生成物禁止手改**：`market-source/` 与 `content/market.json` 只能由 `pnpm run sync`（或对应 `import:*`）写入，必须成对提交。
4. **产物规模配额**：EdgeOne 限制**总文件数 ≤ 20,000**、**单文件 ≤ 25 MiB**（无提额渠道）。市场全量文件树曾有 22,612 个文件、专家市场含 45.8 MiB 数据集，整树托管必然超限 —— 这正是市场迁到 ModelScope 的原因。构建完成时核对 `[copy-market-tree] → build/source (N files…)` 的数量。

## 4. 已知缺口

- **没有 CI**：本仓无 GitHub Actions 流水线，`check:release` 与线上回归全靠人工执行；EdgeOne 自动构建也需 API 手动触发。
- **EdgeOne 预览域名带时效签名**：临时域名附 `eo_token`，不可作为长期外部引用地址。
- **`src/lib/platform.ts` 是死代码**：其中 `RELEASED_PLATFORMS` / `assetName()` 仍在构造已退役的二进制下载直链，但已无任何页面引用。下次清理时应删除，避免被误认为现行契约。
