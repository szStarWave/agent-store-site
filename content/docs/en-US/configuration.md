# Configuration reference

Configuration and data are kept apart. `config.toml` and `mcp.json` are user configuration and live in the user config directory by default; the data directory holds snapshots, the marketplace cache, the state file, and credentials, and can be deleted and rebuilt at any time. Across startup arguments, the config file, and defaults, precedence is explicit argument over file, and file over default.

The platform default for the config directory:

| Platform | Path |
| --- | --- |
| Windows | `%APPDATA%\flowy-agent-store` |
| macOS | `~/Library/Application Support/flowy-agent-store` |
| Linux | `$XDG_CONFIG_HOME/flowy-agent-store`, or `~/.config/flowy-agent-store` when unset |

`FLOWY_AGENT_STORE_CONFIG_DIR` overrides that directory; container deployments usually point it at a mount.

---

## 1. `config.toml`

Lookup order:

1. the path given by `--config <file>` or `HostOptions.configPath`;
2. a `config.toml` beside the data directory (single-directory deployments that keep both together);
3. `config.toml` in the config directory.

The file carries the three tables the host acts on: `[host]`, `[mcp]`, and `[[market]]`.

```toml
[host]
data_dir = "/var/lib/flowy-agent-store"   # relative paths resolve against this file
transport = "ws"                          # memory | ws
host = "127.0.0.1"
port = 8787

[mcp]
file = "mcp.json"                         # relative to this file

[[market]]
name = "flowy-market"
source_kind = "url"
source = "https://example.com/wb-market/connectors/index.json"
```

### `[host]`

| Key | Type | Default | Description |
| --- | --- | --- | --- |
| `data_dir` | string | `.agent-store` | Data directory; relative paths resolve against the config file's directory |
| `transport` | string | decided by the entry point | `memory` calls the method table in process; `ws` binds a loopback address |
| `host` | string | `127.0.0.1` | Bind address, `ws` only |
| `port` | integer | `0` | Listening port; `0` lets the system assign one |
| `auth_token` | string | none | When set, the WS handshake and HTTP routes both check the token |

> With the token check enabled, a request that carries no token or the wrong one returns `unauthorized` (HTTP 401), and `details.phase` says whether the handshake or the individual request was rejected. Without `auth_token` this code never appears. Full code table and diagnostic steps: [Error codes](/en-US/docs/errors).

### `[mcp]`

| Key | Type | Default | Description |
| --- | --- | --- | --- |
| `file` | string | `mcp.json` | Connector declaration file; relative paths resolve against the config file's directory |

### `[[market]]`

There may be several; each is registered by `name` at startup, and an existing entry is skipped. A relative `source` resolves against the config file's directory.

| Key | Type | Required | Description |
| --- | --- | --- | --- |
| `name` | string | yes | Marketplace id, also used for the `markets/<id>/` directory |
| `source_kind` | string | no | `directory`, `index`, `zip`, `url`, `github`, or `git`; defaults to `directory` |
| `source` | string | yes | Path or URL |
| `digest` | string | no | Declared content digest |

---

## 2. `mcp.json`

It sits next to `config.toml` by default; `[mcp] file` or `--mcp-servers` can point elsewhere. The file is read at startup and registered as connectors; `connector/register` still adds more later.

Both shapes are accepted:

```json
{ "mcpServers": { "docs": { "url": "https://example.com/mcp", "type": "streamableHttp" } } }
```

```json
{ "local": { "command": "node", "args": ["server.mjs"], "env": { "TOKEN": "…" } } }
```

- `command` plus `args` is equivalent to a single `command` array; both normalise to one argv;
- an entry with `url` picks its transport from `type`: `streamableHttp` by default, `sse` for the older transport;
- `headers`, `env`, `credential_headers`, and `request_timeout_ms` pass through to the pool untouched;
- file-declared connectors register first, explicit `mcpServers` last, and a duplicate id resolves to the latter.

---

## 3. Precedence

Every effective value carries a source marker, so an entry point can apply its own fallback (the CLI's default port 8787, for instance):

| Source | When it applies |
| --- | --- |
| `explicit` | Given on the command line or in `HostOptions` |
| `config` | Declared in `config.toml` |
| `default` | Neither of the above |

A file named by `--config` or `HostOptions.configPath` must exist; a missing one is an error. A miss at the other two lookup locations is not.

---

## 4. Validation

- An unknown key under `[host]` or `[[market]]` is an error naming the key, so a typo never silently does nothing;
- unknown top-level tables (`[providers]`, `[memory]`) become warnings, because the desktop host shares the same file;
- unknown keys under `[mcp]` are warnings as well;
- TOML syntax errors throw with a line number; inline tables, dates, and multi-line strings are not supported;
- a `[[market]]` whose `source` fails to read becomes a warning instead of blocking startup.

---

## 5. Command line

Options of the standalone `flowy-agent-store-node`; see the [command line page](/en-US/docs/cli):

| Option | Default | Description |
| --- | --- | --- |
| `--host` | config file or `127.0.0.1` | Bind address |
| `--port` | config file or `8787` | Listening port |
| `--data-dir` | config file or `.agent-store` | Data directory |
| `--auth-token` | none | Enables auth; prefer `FLOWY_AGENT_STORE_AUTH_TOKEN` so the token stays out of the process list |
| `--config` | `config.toml` beside the data directory, else the one in the config directory | Config file path |
| `--mcp-servers` | `[mcp] file`, or `mcp.json` beside `config.toml` | Connector declaration file |

---

## 6. Directory layout

The config directory holds user configuration; the data directory holds state and cache:

```text
<configDir>/                  # Windows: %APPDATA%\flowy-agent-store
├── config.toml               # Host configuration
└── mcp.json                  # Connector declarations

<data-dir>/                   # deletable and rebuildable
├── runtime-state.json        # Snapshots, install records, connector registrations
├── store/snapshots/<id>/     # Immutable asset snapshots
├── markets/<id>/             # Marketplace cache and unpacked entries
├── secrets.json              # Ciphertext, AES-256-GCM
└── secret.key                # 32-byte key, mode 0600
```

---

## 7. Environment variables and boundaries

The host reads two variables, `FLOWY_AGENT_STORE_CONFIG_DIR` for the config directory and `FLOWY_AGENT_STORE_AUTH_TOKEN` as the CLI's auth token. stdio connectors inherit the parent environment with credential values layered on top. Model providers, memory distillation, tool-domain trimming, and connector proxy policy belong to the application; tables for them are reported as warnings.

---

## 8. Complete example

This configuration is ready to use: keep `config.toml` and `mcp.json` in the same config directory, and let `[host] data_dir` name the data directory.

```toml
# <configDir>/config.toml
[host]
data_dir = "C:/data/flowy-agent-store"   # relative paths resolve against this file
transport = "ws"
host = "127.0.0.1"
port = 8787

[mcp]
file = "mcp.json"

# Local development directory; entries are read from disk
[[market]]
name = "local-dev"
source_kind = "directory"
source = "./market"

# Remote index; a refresh downloads index.json only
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

Credentials stay out of the file: `DOCS_TOKEN` is written to the encrypted store through `connector/credential/set`, and the `credential_headers` template fills the request header at call time. stdio connectors receive credentials as environment variables, overriding an `env` literal of the same name.
