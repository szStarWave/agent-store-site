# 配置项参考

配置与数据分开存放。`config.toml` 与 `mcp.json` 属于用户配置，默认位于用户配置目录；数据目录只放快照、市场缓存、状态文件与凭据，可以随时删除重建。启动参数、配置文件、默认值三层的优先级是显式参数高于配置文件，配置文件高于默认值。

配置目录的平台默认值：

| 平台 | 路径 |
| --- | --- |
| Windows | `%APPDATA%\flowy-agent-store` |
| macOS | `~/Library/Application Support/flowy-agent-store` |
| Linux | `$XDG_CONFIG_HOME/flowy-agent-store`，未设置时 `~/.config/flowy-agent-store` |

环境变量 `FLOWY_AGENT_STORE_CONFIG_DIR` 可覆盖该目录，容器部署通常指向挂载点。

---

## 1. `config.toml`

查找顺序：

1. `--config <file>` 或 `HostOptions.configPath` 指定的路径；
2. 数据目录旁的 `config.toml`（单目录部署，配置与数据放在一起）；
3. 配置目录下的 `config.toml`。

文件里只有宿主实际使用的三张表：`[host]`、`[mcp]`、`[[market]]`。

```toml
[host]
data_dir = "/var/lib/flowy-agent-store"   # 相对路径按本文件所在目录解析
transport = "ws"                          # memory | ws
host = "127.0.0.1"
port = 8787

[mcp]
file = "mcp.json"                         # 相对本文件所在目录

[[market]]
name = "flowy-market"
source_kind = "url"
source = "https://example.com/wb-market/connectors/index.json"
```

### `[host]`

| 键 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `data_dir` | 字符串 | `.agent-store` | 数据目录，相对路径按配置文件所在目录解析 |
| `transport` | 字符串 | 由入口决定 | `memory` 进程内直调；`ws` 绑定回环地址 |
| `host` | 字符串 | `127.0.0.1` | 绑定地址，仅 `ws` |
| `port` | 整数 | `0` | 监听端口，`0` 表示由系统分配 |
| `auth_token` | 字符串 | 无 | 设置后 WS 握手与 HTTP 路由都校验该令牌，缺省不校验 |

> 开了令牌校验后，请求没带令牌或带错令牌返回 `unauthorized`（HTTP 401），`details.phase` 标出被拒的是握手还是单次请求。未设置 `auth_token` 时不存在这个码。完整码表与排查步骤见 [错误码参考](/zh-CN/docs/errors)。

### `[mcp]`

| 键 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `file` | 字符串 | `mcp.json` | 连接器声明文件，相对路径按配置文件所在目录解析 |

### `[[market]]`

可以有多条，启动时按 `name` 幂等登记，已在库中的跳过。`source` 的相对路径按配置文件所在目录解析。

| 键 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `name` | 字符串 | 是 | 市场 id，同时用于 `markets/<id>/` 目录名 |
| `source_kind` | 字符串 | 否 | `directory`、`index`、`zip`、`url`、`github`、`git`，缺省 `directory` |
| `source` | 字符串 | 是 | 路径或 URL |
| `digest` | 字符串 | 否 | 声明的内容摘要 |

---

## 2. `mcp.json`

默认与 `config.toml` 同目录，也可由 `[mcp] file` 或 `--mcp-servers` 指向别处。启动时读取并注册为连接器，之后仍可用 `connector/register` 追加。

两种形状都接受：

```json
{ "mcpServers": { "docs": { "url": "https://example.com/mcp", "type": "streamableHttp" } } }
```

```json
{ "local": { "command": "node", "args": ["server.mjs"], "env": { "TOKEN": "…" } } }
```

- `command` 加 `args` 与单个 `command` 数组等价，统一归一为 argv；
- 带 `url` 的条目按 `type` 选择传输，缺省 `streamableHttp`，`sse` 走旧版 SSE；
- `headers`、`env`、`credential_headers`、`request_timeout_ms` 原样透传给连接池；
- 文件中的连接器先注册，显式传入的 `mcpServers` 后注册，同 id 以后者为准。

---

## 3. 优先级

每个生效值都带来源标记，托管方可以据此决定自己的默认值（例如 CLI 的默认端口 8787）：

| 来源 | 何时生效 |
| --- | --- |
| `explicit` | 命令行参数或 `HostOptions` 显式给出 |
| `config` | `config.toml` 中声明 |
| `default` | 两者都没有 |

`--config` 或 `HostOptions.configPath` 点名的文件必须存在，缺失直接报错；查找顺序里另外两处的文件缺失不算错误。

---

## 4. 校验行为

- `[host]` 与 `[[market]]` 出现未知键，报错并带键名，避免拼写错误静默无效；
- 顶层未知表（如 `[providers]`、`[memory]`）只记为 warning，因为同一个文件也被桌面端使用；
- `[mcp]` 中的未知键同样降级为 warning；
- TOML 语法错误抛出带行号的错误，不支持行内表、日期与多行字符串；
- `[[market]]` 的 `source` 取字节失败记 warning，不阻断启动。

---

## 5. 命令行

独立入口 `flowy-agent-store-node` 的参数，详见 [命令行](/zh-CN/docs/cli)：

| 参数 | 默认值 | 说明 |
| --- | --- | --- |
| `--host` | 配置文件或 `127.0.0.1` | 绑定地址 |
| `--port` | 配置文件或 `8787` | 监听端口 |
| `--data-dir` | 配置文件或 `.agent-store` | 数据目录 |
| `--auth-token` | 无 | 启用鉴权；建议改用 `FLOWY_AGENT_STORE_AUTH_TOKEN`，避免令牌出现在进程列表 |
| `--config` | 数据目录旁的 `config.toml`，否则配置目录下的同名文件 | 配置文件路径 |
| `--mcp-servers` | `[mcp] file` 或与 `config.toml` 同目录的 `mcp.json` | 连接器声明文件 |

---

## 6. 目录布局

配置目录存放用户配置，数据目录存放状态与缓存：

```text
<configDir>/                  # Windows: %APPDATA%\flowy-agent-store
├── config.toml               # 宿主配置
└── mcp.json                  # 连接器声明

<data-dir>/                   # 可删除重建
├── runtime-state.json        # 快照、安装记录与连接器登记
├── store/snapshots/<id>/     # 不可变资产快照
├── markets/<id>/             # 市场源缓存与已解包条目
├── secrets.json              # 凭据密文，AES-256-GCM
└── secret.key                # 32 字节密钥，权限 0600
```

---

## 7. 环境变量与边界

宿主只读取 `FLOWY_AGENT_STORE_CONFIG_DIR` 与 `FLOWY_AGENT_STORE_AUTH_TOKEN` 两个变量，前者覆盖配置目录，后者作为 CLI 的鉴权令牌。stdio 连接器继承父进程环境，并叠加凭据库中的键值。模型供应商、记忆蒸馏、工具域裁剪与连接器代理策略属于上层应用，出现对应配置表时只记录 warning。

---

## 8. 完整示例

下面这份配置可以直接使用：`config.toml` 与 `mcp.json` 放在同一个配置目录，数据目录由 `[host] data_dir` 指定。

```toml
# <configDir>/config.toml
[host]
data_dir = "C:/data/flowy-agent-store"   # 相对路径按本文件所在目录解析
transport = "ws"
host = "127.0.0.1"
port = 8787

[mcp]
file = "mcp.json"

# 本地开发目录，条目直接读磁盘
[[market]]
name = "local-dev"
source_kind = "directory"
source = "./market"

# 远端索引，刷新只拉 index.json
[[market]]
name = "flowy-market"
source_kind = "url"
source = "https://www.modelscope.cn/models/me9rez/flowy-marketplace/resolve/master/wb-market/connectors/index.json"
```

```json
{
  "mcpServers": {
    "docs": {
      "type": "streamableHttp",
      "url": "https://mcp.example.com/docs",
      "credential_headers": { "Authorization": "Bearer {DOCS_TOKEN}" },
      "request_timeout_ms": 30000
    },
    "github": {
      "type": "sse",
      "url": "https://mcp.example.com/github/sse",
      "headers": { "X-Tenant": "acme" },
      "request_timeout_ms": 20000
    },
    "local-tools": {
      "command": "node",
      "args": ["tools/server.mjs"],
      "env": { "LOG_LEVEL": "info" },
      "request_timeout_ms": 15000
    }
  }
}
```

```bash
flowy-agent-store-node --data-dir /var/lib/flowy-agent-store
```

凭据不写在文件里：`DOCS_TOKEN` 通过 `connector/credential/set` 写入加密库，调用时按 `credential_headers` 模板拼进请求头。stdio 连接器的凭据以环境变量注入，同名时覆盖文件里的 `env` 字面量。
