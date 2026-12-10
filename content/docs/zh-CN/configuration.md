# 配置项参考

本 SDK 的配置来自三处：启动时传入的 `HostOptions`、命令行参数，以及运行期通过协议方法写入的状态。宿主不读取 `config.toml` 或 `mcp.json` 之类的配置文件。

---

## 1. `HostOptions`

`launchHarness` 与 `startHost` 接受同一组字段：

| 字段 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `dataDir` | `string` | 临时目录 | 数据目录；缺省时创建临时目录，`close()` 时删除 |
| `transport` | `"memory" \| "ws"` | `"memory"` | `memory` 在进程内直接调用方法表；`ws` 绑定回环地址 |
| `host` | `string` | `"127.0.0.1"` | 仅 `ws`，只接受回环地址 |
| `port` | `number` | `0` | 仅 `ws`，`0` 由系统分配 |
| `mcpServers` | `Record<string, HostMcpServer>` | `{}` | 启动时注册的连接器 |

`launchHarness` 额外接受 `client`、`capabilities`、`token`、`requestTimeoutMs`，含义见 [TypeScript SDK 接口](/zh-CN/docs/typescript-sdk) §4.1。

---

## 2. 命令行

独立入口 `flowy-agent-store-node` 提供四个参数，完整说明见 [命令行](/zh-CN/docs/cli)：

| 参数 | 默认值 | 说明 |
| --- | --- | --- |
| `--host` | `127.0.0.1` | 绑定地址 |
| `--port` | `8787` | 监听端口，`0` 由系统分配 |
| `--data-dir` | `.agent-store` | 数据目录 |
| `--mcp-servers` | 无 | 连接器声明文件 |

---

## 3. 连接器声明文件

`--mcp-servers` 读取一个 JSON 对象，键为连接器 id：

```json
{
  "docs": { "url": "https://example.com/mcp", "type": "streamableHttp" },
  "local": { "command": ["node", "server.mjs"], "env": { "TOKEN": "…" } }
}
```

### 3.1 传输形态

- 带 `command` 数组：按 stdio 子进程启动；
- 带 `url`：按 `type` 选择传输，缺省 `streamableHttp`，`sse` 走旧版 SSE。

两种写法都可以在运行期用 `connector/register` 补充，字段相同。

### 3.2 凭据

- stdio 连接器：凭据库中的键值合并进子进程环境；
- 远端连接器：按注册时声明的 `credential_headers` 模板拼请求头，未声明时 `MCP_AUTHORIZATION` 作为 `Authorization`；
- 写入方式：`connector/credential/set`，值加密后落盘，读取接口只返回键名与 `configured` 状态。

注册时内联提供的 `env` 值同样写入凭据库，状态文件只保留键名。

---

## 4. 市场源

市场源通过 `market/add` 添加，字段如下：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `name` | `string` | 市场 id，同时用于 `markets/<id>/` 目录名 |
| `source_kind` | `string` | `directory`、`index`、`zip`、`url`、`github`、`git`，缺省 `directory` |
| `source` | `string` | 路径或 URL |
| `digest` | `string` | 可选，声明的内容摘要 |

### 4.1 本地目录

`source_kind: "directory"` 直接扫描本地目录，条目按 `plugin.json`、`marketplace.json` 或 `mcp.json` 解析。

### 4.2 远端索引

`source_kind: "url"` 指向 `index.json`。刷新只下载索引，条目在 `store/install-entry` 时按 `sha256` 校验并解包；共享载荷只解出目标成员。

---

## 5. 数据目录

```text
<data-dir>/
├── runtime-state.json        # 快照、安装记录与连接器登记
├── store/snapshots/<id>/     # 不可变资产快照
├── markets/<id>/             # 市场源缓存与已解包条目
├── secrets.json              # 凭据密文，AES-256-GCM
└── secret.key                # 32 字节密钥，权限 0600
```

一个数据目录对应一个宿主实例，不提供跨进程写锁。

---

## 6. 环境变量

宿主自身不读取任何环境变量开关。stdio 连接器继承父进程环境，并叠加凭据库中的键值。`AGENT_STORE_TOOLS`、`config.toml` 的 `[tools]`、`[connector_proxy]` 在本 SDK 中均不生效。

---

## 7. 与桌面端配置的边界

模型供应商、模型注册、记忆蒸馏、工具域裁剪与连接器代理策略属于上层应用的配置，不在本 SDK 范围内。宿主只暴露与资产、市场、连接器和凭据相关的方法，完整清单见 [TypeScript SDK 接口](/zh-CN/docs/typescript-sdk) §5。
