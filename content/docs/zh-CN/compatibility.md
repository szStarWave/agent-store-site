# 兼容性矩阵

本文说明运行环境支持范围、资源导入规范与资产兼容性状态评定体系。

## 平台

**2026-12-05 起不再分发任何预编译二进制。** SDK 是纯 JavaScript 包，随 npm 发布，凡支持 **Node.js ≥ 22** 的系统都可运行，无平台构建差异、无原生扩展。

| 操作系统 | 架构 | 状态 |
| --- | --- | --- |
| Windows | x86_64 | 支持 |
| macOS | Apple 芯片（aarch64） | 支持 |
| macOS | Intel（x86_64） | 支持 |
| Linux | x86_64 | 支持 |
| Linux | aarch64 | 支持 |

> 唯一的运行前提是 Node.js ≥ 22；文件系统能力由 Node.js 提供，不涉及平台相关的编译产物。

## 来源格式

| 来源 | 导入方式 | 可能得到的兼容性状态 |
| --- | --- | --- |
| CodeBuddy Plugin | Importer → PluginSnapshot | `compatible` / `compatible-with-adapter` / `manual-review` |
| WorkBuddy Skill | Importer → PluginSnapshot | `compatible`（附属脚本仅导入存储，不自动执行） |
| WorkBuddy Connector | Importer → PluginSnapshot | `compatible-with-adapter`（MCP）；`manual-review`（CLI 连接器） |
| 未确认版权资源 | 标记 `pending-legal-review` | 排除在公开分发之外 |

### 兼容性状态的含义

兼容性状态界定资产在当前产品中的可用程度与适配边界，而非其在原生宿主中的功能特性：

| 状态 | 含义 |
| --- | --- |
| `compatible` | 结构与语义完全原生支持 |
| `compatible-with-adapter` | 经适配层协议转换后可用（例如：MCP 连接器经工具命名空间注入后接入） |
| `manual-review` | 需人工安全审查后方可启用（例如：CLI 连接器、Hook、LSP 服务） |
| `unsupported` | 当前环境明确不受支持 |
| `pending-legal-review` | 资产版权或再分发授权尚未明确，禁止进入公开市场与默认安装包 |

### 三维正交评定体系

UI 呈现的状态为综合视图。导入报告从三个正交维度独立评估，避免将「语义可转换」误判为「具备实际运行能力」：

| 维度 | 取值 | 回答的问题 |
| --- | --- | --- |
| `semantic_status` | 上述兼容性状态枚举 | 资产语义能否在导入后完整保留 |
| `runtime_status` | `not-verified` → `adapter-verified` → `runtime-verified` → `release-eligible` | 适配层与核心运行时是否完成验证 |
| `distribution_status` | `local-only` | 是否允许安装与再分发 |

> 组件仅在满足 `runtime-verified` 且通过发布门禁的前提下才标记为可运行；`pending-legal-review` 具备最高优先级，将覆盖所有分发状态。目录接口使用连字符命名（如 `compatibility_status`），导入报告内部使用下划线字段，两者映射同一状态枚举。

## 连接器

连接器（MCP Server）由宿主管理连接与凭据，代表调用方执行工具能力。方法分为两类：

| 面 | 方法 | 说明 |
| --- | --- | --- |
| 读面（目录 / 状态 / 探测） | `connector/list`、`connector/get`、`connector/status`、`connector/test` | 宿主直接响应，不经过策略层 |
| 调用面（真正执行工具） | `connector/call` | 宿主直接代理到已注册的连接器，不做策略拦截；是否允许调用由上层应用决定 |

- **传输协议**：支持 stdio、Streamable HTTP 与 SSE。传输形态在注册时确定（`command` 为 stdio，`url` 加 `type` 为远端）。
- **凭据边界**：stdio 连接器的凭据以环境变量注入子进程；远端连接器按注册时声明的 `credential_headers` 模板拼装请求头，未声明时 `MCP_AUTHORIZATION` 作为 `Authorization`。凭据以 AES-256-GCM 存于独立文件，读取接口只返回键名与配置状态。
- **调用寻址**：调用方只能按已注册的连接器 id 发起请求，不能在调用时指定 URL、命令或请求头；这些只能在注册时声明。

### 运行时状态

`connector/status` 返回连接池中的实际状态：

| 顺序 | 条件 | 状态 |
| --- | --- | --- |
| 1 | 池中有存活连接 | `connected` |
| 2 | 其余情况 | `disconnected` |

> 连接在首次用到时建立。`connector/test` 会先丢弃缓存连接再重新建连，因此可作为健康探测；探测结果带 `ok`、`tool_count` 与失败时的 `code`。

## 错误码

失败一律以同一个错误对象返回：`code`、`message`、`details`、`retryable`、`request_id`。11 个码的取值、`details` 必填键与 HTTP 状态见 [错误码参考](/zh-CN/docs/errors)；本页只给稳定性承诺：

| 承诺 | 内容 |
| --- | --- |
| 新增码 | 加法变更，随下一个预发布版本发布，调用方保留默认分支即可继续工作 |
| 删除或改名已有码 | 破坏性变更，按 [升级与迁移指引](/zh-CN/docs/upgrade) 的规则同批升级 |
| `retryable` | 由宿主按码表派生，调用方按值取用，不要自行推断 |
| `details` 必填键 | 只会在破坏性变更中收窄；新增可选键不算变更 |

## 非目标（V1）

云端托管执行、多租户隔离、高可用编排、市场审核后台与代码签名热更新不在本 SDK 范围内。连接器调用策略、工具域裁剪、会话编排与模型调用同样属于上层应用，由上层自行实现。
