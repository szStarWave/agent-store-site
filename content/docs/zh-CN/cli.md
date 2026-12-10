# 命令行（flowy-agent-store-node）

`@flowy-agent-store/runtime-node` 附带独立入口 `flowy-agent-store-node`，用于不编写代码时启动宿主，供外部客户端通过回环 WebSocket 接入。

```bash
npx @flowy-agent-store/runtime-node --host 127.0.0.1 --port 8787 --data-dir .agent-store
```

## 启动宿主

| 参数 | 说明 | 默认 |
| --- | --- | --- |
| `--host <ip>` | 绑定地址 | `127.0.0.1` |
| `--port <n>` | 监听端口；`0` 表示由系统分配 | `8787` |
| `--data-dir <dir>` | 数据目录 | 配置文件或 `.agent-store` |
| `--config <file>` | 配置文件路径 | 数据目录旁的 `config.toml`，否则配置目录下的同名文件 |
| `--auth-token <token>` | 启用鉴权；建议改用 `FLOWY_AGENT_STORE_AUTH_TOKEN` | 无 |
| `--mcp-servers <file>` | 连接器声明文件 | `[mcp] file` 或与 `config.toml` 同目录的 `mcp.json` |

连接器声明文件是 JSON 对象，键为连接器 id，值为连接器配置：

```json
{
  "docs": { "url": "https://example.com/mcp", "type": "streamableHttp" },
  "local": { "command": ["node", "server.mjs"], "env": { "TOKEN": "${TOKEN}" } }
}
```

## 启动后打印什么

绑定成功后向 stdout 输出单行 JSON：

```json
{"agent_store":"listening","runtime":"node","auth":"disabled-local","host":"127.0.0.1","port":8787,"protocol_version":"fp-24","url":"http://127.0.0.1:8787/"}
```

调用方以包含 `agent_store: "listening"` 的行为就绪信号，读取其中的 `port` 与 `protocol_version`。`protocol_version` 需与客户端严格相等，不等时握手失败。

## 连接方式

外部客户端通过 `ws://127.0.0.1:<port>/api/app-server/ws` 建立连接。HTTP 路由表提供健康检查、资产读取与只读查询。

```ts
const transport = new WebSocketTransport(`ws://127.0.0.1:${port}/api/app-server/ws`);
```

## 常用示例

```bash
# 端口占用时交给系统分配
flowy-agent-store-node --port 0

# 固定数据目录，跨进程复用同一份状态
flowy-agent-store-node --data-dir /var/lib/agent-store

# 启动时注册连接器
flowy-agent-store-node --mcp-servers ./mcp.json
```

## 停止与信号

`SIGINT` 与 `SIGTERM` 触发优雅关闭：断开连接、停止连接的子进程、释放端口，数据目录保留。

## 说明

- 一个数据目录对应一个宿主实例，同一目录由多个实例同时写入不受支持；
- 默认只监听回环地址。绑定非回环地址时没有内置鉴权，网络内任何客户端都可调用宿主方法，因此只在受控网络中使用；
- 命令行不接受凭据参数。凭据通过 `connector/credential/set` 写入加密凭据库。
