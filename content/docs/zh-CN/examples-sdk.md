# TypeScript SDK 实战示例

本文档为 [TypeScript SDK 接口参考](/zh-CN/docs/typescript-sdk) 的配套实战示例集，采用由浅入深的进阶编排，覆盖从拉起宿主到市场与连接器集成、资产导出及生产部署的完整工程范式。

> **分层速查**：`@flowy-agent-store/protocol` 提供类型契约与错误模型；`@flowy-agent-store/client` 提供传输解耦的 `AppServerClient` 与各业务子客户端；`@flowy-agent-store/runtime-node` 是宿主实现；`@flowy-agent-store/sdk` 提供 `launchHarness` 等启动封装。实时事件流使用 `WebSocketTransport`。

> **阅读前提**：本文示例均在 `@flowy-agent-store/runtime-node` 上运行。会话编排与模型调用不在宿主范围内，相关接口由上层应用实现。

## 1. 快速上手：拉起宿主并读取市场目录

| 包名 | 职责与适用场景 | 运行环境 |
| --- | --- | --- |
| `@flowy-agent-store/protocol` | 纯类型契约、错误定义与编解码工具函数 | 通用环境（Node.js / 浏览器 / 零运行时依赖） |
| `@flowy-agent-store/client` | 传输解耦的 `AppServerClient` 客户端及各业务子模块 | 通用环境（Node.js / 浏览器 / Electron 渲染进程） |
| `@flowy-agent-store/runtime-node` | 宿主实现：存储、市场、连接器、OAuth、凭据 | Node.js ≥ 22 |
| `@flowy-agent-store/sdk` | `launchHarness`、`startHost` 与导出助手 | Node.js ≥ 22 |

```bash
# 安装 SDK 统一封装包（依赖 Node.js ≥ 22 或 Bun）
npm install @flowy-agent-store/sdk # 或 pnpm add @flowy-agent-store/sdk
```

```ts
import { launchHarness } from "@flowy-agent-store/sdk";

// 1. 一键启动本地宿主进程、动态分配端口并完成协议握手
const harness = await launchHarness({
  client: { name: "quickstart-app", version: "1.0.0" },
});

try {
  // 2. 读取市场目录与分类字典
  const store = await harness.listStore();
  const categories = await harness.listStoreCategories();
  console.log(`条目 ${store.items.length}，市场更新中: ${store.markets_pending}`);
  console.log(`分类 ${categories.items.length} 个`);
} finally {
  // 3. 退出时断开连接并回收临时数据目录
  await harness.close();
}
```

## 2. 资源市场与连接器集成

### 2.1 市场条目检索、安装与原地原子升级

```ts
// 1. 统一目录列表检索与一键安装
const store = await client.listStore();
const targetItem = store.items.find((item) => item.entry_name === "frontend-backend-experts");

if (targetItem && !targetItem.installed) {
  await client.installStoreEntry(targetItem.marketplace_id, targetItem.entry_name);
}

// 2. 高阶状态机安装编排（内置就绪等待与状态校验）
const searchResults = await client.store.search("github", { kind: "connector" });
const outcome = await client.store.install(searchResults[0], { waitForReady: true });

if (!outcome.ok) {
  console.warn("部分依赖组件安装失败:", outcome.components.filter((c) => !c.ok));
}

// 3. 检查更新并执行原地原子升级（0.1.0-beta.8 起推荐用法）
const outdated = await client.store.checkUpdates();
for (const entry of outdated) {
  if (client.store.updateHint(entry) === "update") {
    // 原地原子升级：先装新版本，就绪后安全释放旧版本产物；中途失败保留旧安装
    const updateOutcome = await client.store.update(entry, { waitForReady: true });
    console.log(`升级结果: ${updateOutcome.ok ? "成功" : "失败"}`);
  }
}

// 4. 停用与彻底卸载
// await client.store.setEnabled(searchResults[0], false); // 变更目录启用标记
// await client.store.uninstall(searchResults[0]);         // 彻底清理并释放运行时磁盘快照
```

### 2.2 分类筛选与双语标签渲染（fp-15 起）

分类字典与标签元数据现由 `store/categories` 透出协议面：返回各启用市场的分类字典与市场级标签全集。每个条目携带 `category_id`（源 manifest 的裸引用）与宿主已解析的 `category`（字典未命中该 id 时省略）。本地化文本为 `{zh, en}` 可选对，按当前语言取对应字段：

```ts
// 1. 拉取分类字典与标签全集（筛选栏素材；items 为空表示市场未声明字典，非错误）
const { items: categories, marketplace_tags } = await client.store.categories();
const activeCategory = categories.find((c) => c.id === "04-DataAI");
console.log(`分类: ${activeCategory?.name.zh} / ${activeCategory?.name.en}`);
console.log("市场级标签:", marketplace_tags?.map((t) => t.zh ?? t.en));

// 2. 按分类筛选条目（宿主已 join 字典，客户端直接按 item.category.id 过滤）
const catalog = await client.store.list();
const dataAiExperts = catalog.filter((item) => item.category?.id === "04-DataAI");

// 3. 渲染条目标签角标（skill / connector 条目的标签取自市场索引行，legacy 旧名已合并去重）
for (const item of dataAiExperts) {
  const tags = (item.tags ?? []).map((tag) => tag.zh ?? tag.en ?? "");
  console.log(`${item.name} [${item.category?.name.zh ?? item.category_id ?? "未分类"}]: ${tags.join(" · ")}`);
}

// 4. 搜索覆盖标签与分类名（haystack 含 tags 与 category.name）
const hits = await client.store.search("办公协同");
```

| 字段 | 语义 | 缺席含义 |
| --- | --- | --- |
| `item.category_id` | 源 manifest 的裸分类引用（如 `04-DataAI`） | 该条目在源 manifest 中未声明分类 |
| `item.category` | 宿主 join 字典后的完整分类（含双语 `name`） | 字典未命中该 id（宿主不做推断），此时仅有裸 id |
| `item.tags` | 本地化标签数组（`{zh, en}` 按位配对） | 空数组或省略 = 无标签 |
| `marketplace_tags` | 市场级标签全集（与 `store/categories` 一同返回） | 无启用市场声明标签全集 |

> **字典从哪来**：优先用**市场自己声明**的分类字典（市场根上的 `manifest.json`）；一个市场都没声明时，宿主回填内置词表（与 WorkBuddy 目录索引同一套 15 个分类 id），因此该端点通常不为空。两者不合并——市场声明优先，避免同一个 id 出现两个名字。分类 id 与条目 `plugin.json` 的 `categoryId` 是同一套词汇。

### 2.3 连接器工具探针测试与动态调用

```ts
// 1. 执行连通性测试并探针获取可用工具签名
const probe = await client.connectors.test("github");
if (!probe.success) {
  throw new Error(probe.error ?? "连接器探针测试失败");
}

// 2. 检索指定工具及其输入参数契约
const targetTool = probe.tools?.find((tool) => tool.name === "create_issue");
console.log("工具描述:", targetTool?.description);

// 3. 结构化传参调用外部工具
const invocation = await client.connectors.call("github", "create_issue", {
  owner: "flowy-org",
  repo: "agent-store",
  title: "SDK 文档示例同步",
});

if (invocation.is_error) {
  // 外部调用被拒绝或参数不符时，Promise 正常返回，错误承载在 result 对象中
  console.error("工具执行返回错误:", invocation.result);
} else {
  console.log("工具执行成功:", invocation.result);
}
```

超时可以在两处设置：注册时用 `request_timeout_ms` 指定该连接器的默认值，单次调用再用 `timeout_ms` 覆盖。失败返回稳定错误码，`timeout` 表示超时，`connector_unreachable` 表示连接不上，`authorization_required` 表示需要重新授权，`unsupported_operation` 表示服务端没有实现该能力。

### 2.4 连接器用户凭据表单与私有服务注册

> `credential/get|set`、`get`、`call` 均只接受 `mcp_server_id`（UUID），不接受服务名：先按 name 从 `connectors.list()` 取得 `.id`，再将其传给上述三个方法。为聚焦凭据面本身，下方片段省略该解析步骤。

```ts
// 1. 查询连接器所需的凭据配置表单
const credForm = await client.connectors.credentials("weather-service");

if (credForm.missing.length > 0) {
  console.warn(`缺失必需凭据: ${credForm.missing.join(", ")}`);

  // 2. 定向安全写入敏感凭据（单向加密落盘，网络回包中永不越界返回明文）
  await client.connectors.setCredentials("weather-service", {
    WEATHER_API_KEY: "sk-live-mock-api-key-9988",
  });
}

// 3. 动态注册私有 MCP 模板服务（由 ${secret:NAME} 模板自动派生凭据字段）
await client.connectors.register({
  name: "custom-internal-db",
  transport: {
    sse: {
      url: "https://internal.corp/db/sse",
      headers: { Authorization: "Bearer ${secret:INTERNAL_DB_TOKEN}" },
    },
  },
});

// 4. 重置或清除不再需要的凭据
// await client.connectors.clearCredentials("weather-service", ["WEATHER_API_KEY"]);
```

### 2.5 连接器 OAuth 授权全流程

```ts
const connectorId = "github";

// 1. 检查当前认证状态，已处于 authenticated 时无需重复授权
const initialStatus = await client.connectors.authStatus(connectorId);

if (initialStatus.state !== "authenticated") {
  // 2. 发起宿主浏览器 OAuth 授权流（此调用立即返回 started 状态，非阻塞）
  const startResult = await client.connectors.authStart(connectorId);
  if (startResult.state !== "started") {
    throw new Error(startResult.error ?? "启动 OAuth 浏览器窗口失败");
  }

  // 3. 等待用户在浏览器中完成授权（默认 120 秒超时预算）
  const authResult = await client.connectors.waitForAuth(connectorId);
  if (authResult.state === "error") {
    throw new Error(`OAuth 授权失败: ${authResult.error}`);
  }
  if (authResult.state === "timeout") {
    throw new Error("用户浏览器授权超时");
  }
}

// 4. 验证连接器健康状态
const health = await client.connectors.status(connectorId);
console.log(`连接器运行状态: ${health.status}`);

// 5. 任务结束后可安全吊销凭据
// await client.connectors.logout(connectorId);
```

授权结果整份写入加密凭据库：access token、refresh token、过期时间、token 端点与 client_id。距过期 60 秒以内再次使用时，先用 refresh token 换新，调用方无感；刷新失败则不发送 `Authorization` 头，调用返回 `authorization_required`，由调用方重新发起授权。动态注册的 client_id 随连接器保存，第二次授权复用同一个客户端。

### 2.6 市场源动态管理

```ts
// 1. 列出当前已配置的所有市场源
const marketplaces = await client.listMarketplaces();

// 2. 动态注册新的第三方市场源并立即刷新索引
const added = await client.addMarketplace({
  source_kind: "url",
  source: "https://example.com/custom-market.json",
});
await client.refreshMarketplace(added.marketplace_id);

// 3. 级联移除市场源（cascade: true 同步注销关联的未持久化快照）
await client.removeMarketplace(added.marketplace_id, /* cascade */ true);
```

### 2.7 自带 Token 的连接器：GitHub / 百度网盘

市场条目同样适用 4.4 的凭据表单。市场 `connectors.json` 将条目声明为 `auth_mode: "token"` 时，安装后的连接器自带凭据表单，无需像 4.4 的私有服务那样手动调用 `register()`。以下以 allo 自有的 `token-connectors` 市场（zip 归档，托管于 ModelScope）为例，给出完整流程：

```ts
// 1. 注册市场源（zip 归档，归档根即市场根）
const market = await client.addMarketplace({
  name: "token-connectors",
  source_kind: "zip",
  source:
    "https://www.modelscope.cn/models/me9rez/flowy-marketplace/resolve/master/token-connectors.zip",
});

// 2. 定位本市场条目：同一台宿主可能同时安装官方 connectors 市场，须按 marketplace_id 过滤
const item = (await client.store.search("github-token")).find(
  (hit) => hit.marketplace_id === market.marketplace_id,
);
if (!item) throw new Error("token-connectors 市场中不存在 github-token 条目");

// 3. 安装。凭据未填时 install 会等待 ready 直至超时才返回，其 ready 结果可忽略
const installed = await client.store.install(item, { timeoutMs: 20_000 });
console.log(installed.ok, installed.installedCount, installed.warnings);

// 4. 按 name 从 connectors.list() 解析出 mcp_server_id（UUID）：
//    credential/get|set、get、call 只接受 UUID，不接受服务名（见 4.4）
const row = (await client.connectors.list()).find((c) => c.name === "github-token");
if (!row) throw new Error("github-token 连接器未安装");

// 5. 读取凭据面：mode 为 token，missing 列出仍缺失的键（只返回键名，不返回值）
const form = await client.connectors.credentials(row.id);
console.log(form.mode, form.missing); // → "token" ["GITHUB_PAT"]

// 6. 写入凭据：只接受条目声明过的键；secret 写入宿主凭据存储，响应不回显明文
await client.connectors.setCredentials(row.id, { GITHUB_PAT: process.env.GITHUB_PAT! });

// 7. 探活并调用：写入凭据后才返回工具表（未写入时 get() 返回空数组），工具名以服务端返回为准
const detail = await client.connectors.get(row.id);
console.log(detail.tools.map((tool) => tool.name));
const call = await client.connectors.call(row.id, detail.tools[0].name, {});
if (call.is_error) console.warn(call.result);
```

百度网盘复用同一流程，仅条目名与凭据键不同：

| 条目 | 远端服务 | 凭据键 | 凭据获取入口 |
| --- | --- | --- | --- |
| `github-token` | `https://api.githubcopilot.com/mcp/` | `GITHUB_PAT` | [github.com/settings/tokens](https://github.com/settings/tokens) |
| `baidu-netdisk-token` | `https://mcp-pan.baidu.com/sse` | `BAIDU_NETDISK_ACCESS_TOKEN` | [pan.baidu.com/union/doc/Wm9sl0i0j](https://pan.baidu.com/union/doc/Wm9sl0i0j) |

这两个条目与官方市场的 `github` / `baidu-netdisk` 指向**同一个远端服务**，差异仅在认证方式：官方条目为 `server-side`（凭据由平台侧持有，界面不提供凭据表单），这两个条目为 `token`（用户自备）。二者的 id 与显示名互不相同，同一台宿主同时安装两个市场时不会产生同名条目，也不会发生按名覆盖。

未填凭据即调用时为 fail-closed：宿主直接返回 `MCP_MISSING_CREDENTIAL`，不向远端发出任何请求。

> **协议版本演进说明（fp-17 起）**：条目 manifest 中的 `auth_mode` 在底层协议摘要中已统一映射为 `auth_transport`（`token` 映射为 `user_token`，`server-side` 映射为 `platform_proxy`），SDK 客户端与目录检索返回的数据模型保持平滑兼容。

### 2.8 目录检索、高亮区间与使用提示

`store.search` 支持多词匹配：查询字符串按空白切分为多个 term，条目在任意可搜字段中组合命中全部 term 即判定匹配（不要求位于同一字段）。`store.searchWithHits` 额外返回命中的字段名、匹配语种以及字符级高亮区间；`store.searchInstalled` 限定仅检索已安装条目；`store.listStatus` 则用于探测后台内置市场的异步就绪态。检索语义与取数契约的完整定义见 [TypeScript SDK 接口参考](/zh-CN/docs/typescript-sdk) §3.3。

下例演示目录检索与高亮渲染的标准交互链路：
1. **冷启动与就绪探测**：一次性拉取目录并校验 `marketsPending` 完整性状态位；
2. **高频零 I/O 检索**：通过复用内存 `items` 消除频繁磁盘投影，并基于 `ranges` 逆向切片安全渲染 `<mark>` 标签；
3. **已安装范围过滤与提示词（`quick_prompts`）读取**。

```ts
import { launchHarness } from "@flowy-agent-store/sdk";

// 运行环境：Node.js ≥ 22；宿主在进程内启动，无需预置二进制
const harness = await launchHarness({
  client: { name: "catalog-search-demo", version: "1.0.0" },
});

try {
  // 1. 取一次目录并读完整性标志：marketsPending 为 true 表示内置市场仍在异步注册
  const { items, marketsPending } = await harness.store.listStatus();
  if (marketsPending) {
    console.warn("市场仍在注册，目录可能不全：此时的空结果不代表条目不存在");
  }

  // 2. 输入时零 I/O：items 由调用方持有，后续检索直接在内存中过滤，不再触发 store/list
  const matches = await harness.store.searchWithHits("百度 网盘", { items, kind: "connector" });
  for (const { item, hits, offLanguage } of matches) {
    const nameHit = hits.find((hit) => hit.field === "name");
    // offLanguage 为 true 表示命中的是另一语种文案，当前界面展示文本中不含该词
    // reduceRight 从后向前逆向替换，确保前序区间的字符偏移量保持有效
    const rendered =
      nameHit && !offLanguage
        ? nameHit.ranges.reduceRight(
            (text, [start, end]) => `${text.slice(0, start)}<mark>${text.slice(start, end)}</mark>${text.slice(end)}`,
            item.name,
          )
        : item.name;
    console.log(rendered);
  }

  // 3. 限定已安装范围检索（复用同一份 items，不再向宿主拉取目录）
  const installed = await harness.store.searchInstalled("网盘", { items });
  console.log("已安装命中:", installed.map((item) => item.entry_name).join(", "));

  // 4. 使用提示：技能/连接器取自市场索引行 examples_*，专家/专家团取自 plugin.json quickPrompts
  for (const item of items.slice(0, 3)) {
    const hint = item.quick_prompts?.[0];
    console.log(`${item.name}: ${hint ? (hint.zh ?? hint.en) : "（市场未声明提示词，不渲染该行）"}`);
  }
} finally {
  // 释放宿主子进程与其数据目录
  await harness.server.close();
}
```

| 约束 | 违反后的可观察后果 |
| --- | --- |
| 禁止在 `input` 等高频事件中调用未传入 `items` 的 `search()` | 每次击键均触发一次全量目录投影（逐条目读取磁盘 manifest，外加两次数据库查询）。传入预取 `items`（`search(q, { items })` / `searchWithHits(q, { items })`）后退化为本地匹配（**零 I/O**），方可安全置于事件中调用。 |
| 禁止依据 `search()` 返回空数组判定目录为空 | 启动初期内置市场尚在异步注册中，空结果与「没有该条目」不可区分；必须通过 `listStatus().marketsPending` 判定就绪态。 |
| 禁止将 `ranges` 作用于对应字段之外的字符串 | 区间偏移量与 `field` 指明的字段原始值绝对绑定，作用于其他文本会导致乱码或截断错位。 |
| 禁止在 `offLanguage: true` 时按当前语言强行高亮 | 命中词位于另一语种文案，当前界面展示文本中不含该词，直接截取必然产生文本错位。 |

### 2.9 按界面语言渲染条目卡片（`fp-18`）

自 `fp-18` 起，已安装实体的四个目录接口（`agents` / `teams` / `skills` / `connectors`）均返回同构的可选展示字段集合。调用方可在**无需访问任何市场源文件**的前提下，统一执行标题、简介、标签与引导提示词的双语渲染：

```ts
import { launchHarness } from "@flowy-agent-store/sdk";

const harness = await launchHarness({ bin, client: { name: "card-render", version: "1.0.0" } });
try {
  const lang = "zh" as const;

  // 四个目录面：统一字段结构与渲染路径
  const cards = [
    ...(await harness.agents.list()).map((item) => ({ kind: "专家", ...pick(item) })),
    ...(await harness.teams.list()).map((item) => ({ kind: "专家团", ...pick(item) })),
    ...(await harness.skills.list()).map((item) => ({ kind: "技能", ...pick(item) })),
    ...(await harness.connectors.list()).map((item) => ({ kind: "连接器", ...pick(item) })),
  ];

  for (const card of cards.slice(0, 5)) {
    console.log(`[${card.kind}] ${card.title}`);
    if (card.summary) console.log(`  ${card.summary}`);
    if (card.hint) console.log(`  提示词：${card.hint}`);
  }

  function pick(item: {
    name: string;
    display_name?: { zh?: string; en?: string } | null;
    display_description?: { zh?: string; en?: string } | null;
    quick_prompts?: { zh?: string; en?: string }[];
  }) {
    // 逐语种回退：当前语言 -> 备选语言 -> name 运行时标识
    const text = (pair?: { zh?: string; en?: string } | null) =>
      (lang === "zh" ? (pair?.zh ?? pair?.en) : (pair?.en ?? pair?.zh)) ?? null;
    return {
      title: text(item.display_name) ?? item.name,
      summary: text(item.display_description),
      hint: text(item.quick_prompts?.[0]),
    };
  }
} finally {
  await harness.server.close();
}
```

展示字段消费与边界契约：

| 约束 | 违反后的可观察后果 |
| --- | --- |
| 连接器标题必须优先读取 `display_name`，禁止直接渲染 `name` | `name` 为运行时标识（如 `fenbi_mcp`），同时作为工具命名空间 `connector__<name>__<tool>` 的前缀段；直接上屏将导致内部系统标识泄露给终端用户。 |
| 禁止假设展示字段必然存在 | 市场源仅部分声明多语言元数据（例如技能市场 268 项条目中仅 15 项声明中文名称）；`display_*` 缺席属于标准契约，回退至 `name` 为规范流程而非异常分支。 |
| 禁止将顶层单语 `description` 假定为指定语种的展示文案 | 连接器索引行的顶层 `description` 语种未做规范化约束（当前 283 项中 210 项为英文）；确定性多语言展示文案必须严格提取自 `display_description`。 |

### 2.10 资源、提示词与连接器注销

连接器除工具外还可能暴露资源与提示词。这几个方法与 `connector/remove` 只存在于协议面，通过传输层直接调用：

```ts
const tools = await harness.transport.request("mcp/tools", { connector_id: "docs" });
const resources = await harness.transport.request("mcp/resources", { connector_id: "docs" });
const read = await harness.transport.request("mcp/resource-read", {
  connector_id: "docs",
  uri: "docs://intro",
});
const prompts = await harness.transport.request("mcp/prompts", { connector_id: "docs" });
const prompt = await harness.transport.request("mcp/prompt-get", {
  connector_id: "docs",
  name: "review",
});

// 注销连接器：删除注册与其存储的凭据
await harness.transport.request("connector/remove", { connector_id: "docs" });
```

服务端没有实现资源或提示词时返回 `unsupported_operation`。每个方法都接受 `timeout_ms` 覆盖默认超时。

## 3. 进阶编排与资产物化导出

### 3.1 专家与团队全量资源物化导出

```ts
import { exportAgent, exportTeam, materializePack } from "@flowy-agent-store/sdk";

// 模式 A：使用 exportTeam 物化团队（自动聚合包级技能与各成员声明，按 id 去重）
// teamId 取自 teams.list() 的组件 ID（形如 wb-<包名>-team）
const teamResult = await exportTeam(client, "wb-stock-partner-team-team", "./exported-team");
console.log(`已物化技能数: ${teamResult.writtenSkills.length}`);
if (teamResult.danglingSkills.length > 0) {
  console.warn("缺失引用的悬空技能:", teamResult.danglingSkills);
}

// 模式 B：使用 exportAgent 物化单专家
const agentResult = await exportAgent(client, "wb-architect", "./exported-expert");
console.log(`单专家物化路径: ${agentResult.dir}`);

// 模式 C：内存中处理 ExpertPack 并调用 materializePack 落盘
const pack = await client.agents.export("wb-architect");
const customResult = await materializePack(client, pack, "./exported-custom");
console.log(`自定义物化技能: ${customResult.writtenSkills.join(", ")}`);
```

#### 3.1.1 插件级资产（avatars / bin / scripts）随包导出

`fp-14`（`pack_format 2`）起随包导出与 `skills/` 平级的 `avatars/`、`bin/`、`scripts/` 资产，以支持自带脚本基于插件根路径的相对寻址（如 `PLUGIN_ROOT/bin/init_task.py`）：

```ts
// 确认宿主支持资产面（未提供时 pack.assets 恒为空表）
if (client.initializeInfo?.capabilities.snapshot_assets) {
  const result = await exportTeam(client, "wb-stock-partner-team-team", "./exported-team");

  // pack.assets：按引用的清单，按 path 排序，kind 区分显示资产与可执行脚本
  for (const asset of result.pack.assets) {
    console.log(`${asset.kind.padEnd(6)} ${asset.digest.slice(0, 12)} ${asset.path}`);
  }

  // 包级头像：快照相对路径，保证已列在 assets 里
  console.log(`包级头像: ${result.pack.avatar}`);
  console.log(`已落盘资产: ${result.writtenAssets.join(", ")}`);
}
```

```text
./exported-team/
├── expert-pack.json
├── members/<id>/persona.md
├── skills/md-to-html/scripts/render.py
├── avatars/team.png
├── bin/init_task.py
└── scripts/check.sh
```

#### 3.1.2 类别与标签随包导出（pack_format 3 起）

`fp-16`（`pack_format 3`）起包的展示元数据随定义一同交付。作用域与 `assets` **相反**：分类为逐包声明，成员包各带自己的值：

```ts
const result = await exportTeam(client, "wb-stock-partner-team-team", "./exported-team");

// 顶层包：团队行自己的声明
console.log(`格式: ${result.pack.pack_format}`);            // 3
console.log(`团队标签: ${JSON.stringify(result.pack.tags)}`);
console.log(`团队分类: ${result.pack.category_id}`);         // 裸 id，如 "04-DataAI"

// 成员包各带自己的值（未声明即字段缺席，不补空数组）
for (const member of result.pack.team?.members ?? []) {
  console.log(`${member.name}: ${member.category_id ?? "(未分类)"}`);
}

// 裸 id 解析为双语名：id 来自宿主，名称需在本地字典中查得；查不到就显示裸 id（不猜）
const { items: categories } = await client.store.categories();
const categoryName = (id?: string | null) =>
  categories.find((c) => c.id === id)?.name.zh ?? id ?? "未分类";
console.log(`解析后: ${categoryName(result.pack.category_id)}`);
```

已安装资源的目录面与导出面同源：`client.teams.list()` 的 `tags` / `category_id` 为包级声明；`client.skills.list()` 的 `tags` 取自市场索引行，导入时固化，市场侧后续修改标签需经一次 `store.update()` 才生效。

#### 3.1.3 逐实体图标引用消费与物化（pack_format 4 起）

自 `fp-19`（`pack_format 4`）起，`ExpertPack` 中的被引用技能（`skills[].icon`）与连接器（`connectors[].icon`）可携带独立的图标相对路径。导出包物理上仅声明路径字符串，读取字节需根据不同实体的寻址坐标系走对应的读取接口：

```ts
import { exportAgent, materializePack } from "@flowy-agent-store/sdk";

// 模式 A：使用 exportAgent / exportTeam 自动物化落盘（推荐）
// materializePack 会自动遍历两套寻址坐标系并将图标写出至对应子目录
const result = await exportAgent(client, "wb-architect", "./exported-expert");

console.log(`导出包格式版本: ${result.pack.pack_format}`); // 4
console.log(`物化落盘的资产文件清单: ${result.writtenAssets.join(", ")}`);

// 模式 B：直接在内存中消费 ExpertPack 并按坐标系分流读取图标字节
const pack = await client.agents.export("wb-architect");

// 1. 技能图标：技能目录相对路径，通过 skills.readFile 读取字节
for (const skill of pack.skills ?? []) {
  if (skill.icon) {
    console.log(`技能 [${skill.name}] 图标路径: ${skill.icon}`);
    const iconBytes = await client.skills.readFile(skill.id, skill.icon);
    console.log(`技能图标读取成功，字节长度: ${iconBytes.byteLength}`);
  }
}

// 2. 连接器图标：不可变快照根目录相对路径，通过 readImportAsset 读取字节
for (const conn of pack.connectors ?? []) {
  // 注意：团队包内通过 mcpServers 声明的连接器无独立图标源，icon 属性恒缺省
  if (conn.icon) {
    console.log(`连接器 [${conn.name}] 图标路径: ${conn.icon}`);
    const iconBytes = await client.readImportAsset(pack.provenance.snapshot_id, conn.icon);
    console.log(`连接器图标读取成功，字节长度: ${iconBytes.byteLength}`);
  }
}
```

```text
./exported-expert/
├── expert-pack.json
├── persona.md
├── skills/code-analysis/
│   ├── SKILL.md
│   └── assets/icon.png             ← 技能图标自动落盘至 skills/<name>/ 内部
└── avatars/connectors/github.svg   ← 连接器图标自动落盘至快照资产路径
```

#### 3.1.4 切换市场源后导出新版本资源

导出只读**已安装快照**；换市场源只刷新目录。要让导出拿到新版本，先对齐已安装条目：

```ts
// 1. 先确认市场已经刷新、条目有新版
const items = await client.store.list();
const item = items.find(
  (i) => i.marketplace_id === "experts" && i.entry_name === "stock-partner-team",
);
console.log("installed:", item?.installed_version, "market:", item?.version);

// 2. 导出前自动更新（只处理“已安装且有新版”；不会安装未安装的条目）
const result = await exportTeam(client, "wb-stock-partner-team-team", "./exported-team", undefined, {
  replaceExisting: true,
  syncToMarketVersion: { marketplaceId: "experts", entryName: "stock-partner-team" },
});

// 3. 用包里的 version / snapshot_id 核验确实来自新快照
console.log(result.pack.version, result.pack.provenance.snapshot_id);
```

关键边界：

- `syncToMarketVersion` 只在 `installed && update_available` 时执行 `store.update()`（新版安装成功才释放旧版）；
- 未安装的条目直接报错，不会顺手安装；
- 市场**同版本改内容**时 `update_available` 为 false，本选项无动作；发布端必须 bump `version`，
  否则会被不可变快照的 digest 冲突拒绝（卸载重装也解决不了）。

### 3.2 技能内部文件读取

```ts
// 技能内部文件读取（受宿主 skill_files 能力门禁管控）
if (client.initializeInfo?.capabilities.skill_files) {
  const inventory = await client.skills.files("release-notes");
  for (const file of inventory.files) {
    console.log(`文件: ${file.path}, 大小: ${file.size}, 摘要: ${file.digest}`);
  }

  // 读取技能包内的相对路径文件字节流并转码（路径已做穿越校验）
  const fileBytes = await client.skills.readFile("release-notes", "references/guide.md");
  const content = new TextDecoder().decode(fileBytes);
  console.log("文件内容:", content);
}
```

## 4. 宿主接入架构与生产工程化

### 4.1 传输层与通信协议选型

系统提供两种传输通道实现，二者的功能边界与选型依据如下：

| 关键特性 | WebSocketTransport | HttpTransport |
| --- | --- | --- |
| 实时事件订阅（`follow` / `onNotification`） | **支持**（双向长连接，流式推送） | **不支持**（调用将抛出 `TransportError`） |
| 握手与连接生命周期 | 单次握手建立会话，复用长连接通道 | 每次调用独立建立 HTTP 请求并认证 |
| 推荐应用场景 | 桌面 GUI、Web 前端界面、持续任务执行监听 | 运维脚本、CI 单次检查、一次性数据查询 |

```ts
import { AppServerClient, HttpTransport, WebSocketTransport, httpRouteTable } from "@flowy-agent-store/client";

// 模式 A：WebSocketTransport（适用于实时交互界面与流式事件监听）
const wsTransport = new WebSocketTransport("ws://127.0.0.1:8787/api/app-server/ws", {
  token: process.env.AGENT_STORE_TOKEN,
  requestTimeoutMs: 30_000,
});
const wsClient = new AppServerClient({
  transport: wsTransport,
  client: { name: "desktop-ui", version: "1.0.0" },
});
await wsClient.connect();

// 模式 B：HttpTransport（适用于轻量无状态脚本与一次性查询）
const httpTransport = new HttpTransport({
  baseUrl: "http://127.0.0.1:8787",
  token: process.env.AGENT_STORE_TOKEN,
});
const httpClient = new AppServerClient({
  transport: httpTransport,
  client: { name: "cli-tool", version: "1.0.0" },
});
await httpClient.connect(); // HTTP 模式下 connect() 为空操作（No-op）
const store = await httpClient.listStore();
console.log(`HTTP 支持的方法数: ${Object.keys(httpRouteTable()).length}`);
```

### 4.2 宿主多形态接入范式

#### 4.2.1 自持数据目录托管（生产与测试部署）

```ts
import { launchHarness } from "@flowy-agent-store/sdk";

const harness = await launchHarness({
  dataDir: "/var/lib/my-app/agent-store", // 自持目录：close 时不删除，可跨进程复用
  transport: "ws",                        // 绑定回环端口，允许外部消费者接入
  requestTimeoutMs: 120_000,              // 单次请求超时预算（120 秒）
  client: { name: "ci-worker", version: "1.0.0" },
});

try {
  const store = await harness.listStore();
  console.log(`市场条目: ${store.items.length}, 市场更新中: ${store.markets_pending}`);
  console.log(`监听地址: ${harness.host.url}`);
} finally {
  await harness.close(); // 断开连接并停止宿主，自持数据目录保持完整
}
```

#### 4.2.2 宿主与客户端分离（startHost 加外部客户端）

```ts
import { startHost } from "@flowy-agent-store/sdk";
import { AppServerClient, WebSocketTransport } from "@flowy-agent-store/client";

// 只启动宿主，不创建内建客户端；外部进程通过回环 WebSocket 接入
const host = await startHost({
  dataDir: "/var/lib/my-app/agent-store",
  transport: "ws",
  host: "127.0.0.1",
  port: 0, // 由系统分配可用端口
});

try {
  const client = new AppServerClient({
    transport: new WebSocketTransport(`${host.url.replace(/^http/, "ws")}/api/app-server/ws`),
    client: { name: "external-client", version: "1.0.0" },
  });
  await client.connect();

  const catalog = await client.connectors.list();
  console.log(`连接器数量: ${catalog.length}`);
} finally {
  await host.close(); // 停止宿主
}
```

#### 4.2.3 Web 浏览器与 Electron 混合架构

```ts
// 模式 A：Web 浏览器环境（连接既有服务端，无法执行进程 spawn）
import { AppServerClient, WebSocketTransport } from "@flowy-agent-store/client";

const token = window.sessionStorage.getItem("agent_store_token") ?? undefined;
const transport = new WebSocketTransport("ws://127.0.0.1:8787/api/app-server/ws", {
  token,
  requestTimeoutMs: 15_000,
});
const webClient = new AppServerClient({
  transport,
  client: { name: "web-dashboard", version: "1.0.0" },
});
await webClient.connect();

// 模式 B：Electron 混合架构（主进程 spawn 托管进程，渲染进程通过 IPC 建立通信）
// 主进程管理二进制与数据目录，渲染进程仅持有连接凭据，隔离私有密钥
```

### 4.3 结构化错误处理与指数退避重试

```ts
import { withRetry } from "@flowy-agent-store/client";
import { AppServerError, formatError, isRetryableTransportError } from "@flowy-agent-store/protocol";

// 模式 A：使用 withRetry 自动执行幂等操作的指数退避重试
const probe = await withRetry(() => client.connectors.test("github"), {
  maxAttempts: 4,
  baseDelayMs: 500,
  maxDelayMs: 5000,
  onRetry: ({ attempt, delayMs, error }) => {
    console.warn(`执行第 ${attempt} 次重试，等待 ${delayMs}ms, 原因: ${formatError(error)}`);
  },
});

// 模式 B：捕获 AppServerError 依据结构化 code 进行确定性业务分流
try {
  await client.connectors.call("github", "list_issues", { limit: 5 });
} catch (error) {
  if (error instanceof AppServerError) {
    switch (error.code) {
      case "connector_unavailable":
        console.error("连接器离线或未完成认证，请引导用户重新连接");
        break;
      case "agent_not_installed":
        console.error("目标专家未安装至本地存储");
        break;
      default:
        console.error(`服务端业务异常 [${error.code}]:`, formatError(error));
    }
  } else if (isRetryableTransportError(error)) {
    console.warn("网络层瞬时异常，可择机重试");
  } else {
    throw error;
  }
}
```

### 4.4 生产环境核心规范与避坑要点

- **数据目录互斥排他锁**：同一 `dataDir` 具有独占文件锁，禁止并发多个进程挂载同一目录；自动化测试或多实例场景需分配独立隔离路径。
- **市场后台异步预热**：冷启动时首个 `store/list` 不阻塞等待市场包解压；空列表时需持续检查 `markets_pending` 标志直至为 `false`。
- **连接器初始状态**：新导入的连接器默认禁用，`install` 会完成启用；启用后建议先 `connectors.test` 探测连通性。
- **版本演进与升级规约**：早期版本遵循卸载后重新安装（`uninstall_reinstall`）生命周期规范；`0.1.0-beta.8` 起商店条目推荐使用 `store.update()` 执行原地原子更新。
- **技能停用与卸载区别**：技能无运行时热卸载机制，`store.setEnabled(item, false)` 仅置目录状态标记，完全移除需执行 `uninstall`。
- **协议版本全等校验**：运行时进程与 SDK 之间的 `protocol_version` 必须完全一致，存在版本差异时子进程启动阶段将立即主动退出并报错。
- **临时目录安全回收**：在测试或脚本中使用 `launchHarness` 且未指定 `dataDir` 时，必须确保在 `finally` 块中调用 `close()`，以防进程强制退出遗留孤儿文件。

