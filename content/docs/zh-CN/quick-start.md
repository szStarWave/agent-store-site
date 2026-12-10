# 快速开始

> 一句话：`npm i @flowy-agent-store/sdk`，在你的进程内启动商店宿主，浏览与安装资产，然后直接调用 MCP 工具。
>
> **2026-12-05 起**：SDK 不再携带、也不再下载任何可执行文件。宿主以 npm 包分发，由当前进程加载；默认 `memory` 传输不占端口，`ws` 传输才绑定回环地址。

---

## 1. 环境要求

- **Node.js ≥ 22**（或 Bun 1.1+）
- 操作系统不限：SDK 只有 JS，没有原生扩展

---

## 2. 安装

```bash
npm i @flowy-agent-store/sdk
```

一次安装会带来四个包：`protocol`（类型契约与编解码）、`client`（传输与子客户端）、`runtime-node`（宿主实现）、`sdk`（启动封装与导出助手）。

---

## 3. 启动宿主并浏览目录

```ts
import { launchHarness } from "@flowy-agent-store/sdk";

const harness = await launchHarness({
  client: { name: "my-app", version: "1.0.0" },
});

// 目录：所有已启用市场里的条目，带安装状态
const items = await harness.store.list();

// 只想要某一类
const experts = await harness.store.search("", { kind: "agent" });
```

`launchHarness()` 默认使用 **in-memory transport**：SDK 直接调用宿主的方法表，不建监听端口。握手遵循 `fp-24` 协议指纹，`harness` 就是一个已连接的 `AppServerClient`。

---

## 4. 安装条目并原地读取资源

```ts
const outcome = await harness.store.install(items[0]);
if (!outcome.ok) throw new Error(outcome.errors.join("; "));

// 资源清单：唯一绝对路径 + 其余全部为相对 root 的 POSIX 路径
const manifest = await harness.store.resources(outcome.snapshotId!);
// manifest.root / skills[] / personas[] / assets[] / connectors[]

// 需要一份可搬运的目录时（硬链接，零额外字节）
const materialized = await materializeInstalled(harness, outcome.snapshotId!, "./expert");
```

技能字节以**硬链接**落地，安装不产生第二份副本；`root` 指向的不可变快照才是唯一的字节源。

---

## 5. 连接 MCP 服务器

```ts
// 启动时注册
const harness = await launchHarness({
  client: { name: "my-app", version: "1.0.0" },
  mcpServers: {
    github: { command: ["npx", "-y", "@modelcontextprotocol/server-github"] },
  },
});

// 运行时注册（stdio）
await harness.connectors.register({
  name: "filesystem",
  transport: { type: "stdio", command: "npx", args: ["-y", "@modelcontextprotocol/server-filesystem", "/data"] },
});

// 自检 → 调用
await harness.connectors.test("filesystem");
const result = await harness.connectors.call("filesystem", "read_file", { path: "/data/README.md" });
```

需要鉴权的服务器：用 `connectors.setCredentials()` 写入（AES-256-GCM 加密落盘，读面只回键名），或 `connectors.authStart()` 走浏览器 OAuth。凭据会在每次拉起子进程时注入环境变量。

---

## 6. 生命周期与数据目录

```ts
await harness.close(); // 关闭宿主 + 清理临时数据目录，可重复调用
```

- 不传 `dataDir` → 使用临时目录，`close()` 时删除
- 传 `dataDir` → 你拥有它，SDK 不删除（`harness.host.ownsDataDir` 说明归属）
- 需要一个可被其他进程访问的 HTTP/WS 端点时，传 `transport: "ws"`（仅 loopback）

---

## 7. 常见问题

| 现象 | 说明 |
| --- | --- |
| 想要图形工作台 / 对话窗口 | 那是 **Flowy 桌面应用**，不是 SDK：SDK 是给"自带 agent"的调用方用的资源宿主 |
| `EADDRINUSE` / 防火墙提示 | 默认 memory transport 不绑定端口；只有 `transport: "ws"` 才会监听 loopback |
| 模型调用报 401 | SDK 不跑 agent，也不调用模型；密钥与推理在你的应用里 |
| 数据目录被另一个进程占用 | 同一个 `dataDir` 只应有一个宿主实例 |

---

## 8. 下一步

- [TypeScript SDK 接口](/zh-CN/docs/typescript-sdk) —— 完整客户端面与 `store.resources`
- [SDK 示例](/zh-CN/docs/examples-sdk) —— 端到端范式
- [插件与市场](/zh-CN/docs/plugins-market) —— 市场源、专家团与私有连接器接入
- [兼容性矩阵](/zh-CN/docs/compatibility) —— 平台与清单格式
- [升级与迁移指引](/zh-CN/docs/upgrade) —— 从旧版（携带二进制）迁移
