# Configuration reference

The host is configured in three places: `config.toml` and `mcp.json` in the data directory, plus explicit arguments at startup. Precedence is explicit argument over `config.toml`, and `config.toml` over defaults. Both files are optional; without them the host starts on defaults.

---

## 1. `config.toml`

The default path is `<data-dir>/config.toml`; `--config <file>` or `HostOptions.configPath` points elsewhere. The file carries the three tables the host acts on: `[host]`, `[mcp]`, and `[[market]]`.

```toml
[host]
data_dir = ".agent-store"   # relative to this file
transport = "ws"            # memory | ws
host = "127.0.0.1"
port = 8787

[mcp]
file = "mcp.json"           # relative to the data directory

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

### `[mcp]`

| Key | Type | Default | Description |
| --- | --- | --- | --- |
| `file` | string | `mcp.json` | Connector declaration file; relative paths resolve against the data directory |

### `[[market]]`

There may be several; each is registered by `name` at startup, and an existing entry is skipped.

| Key | Type | Required | Description |
| --- | --- | --- | --- |
| `name` | string | yes | Marketplace id, also used for the `markets/<id>/` directory |
| `source_kind` | string | no | `directory`, `index`, `zip`, `url`, `github`, or `git`; defaults to `directory` |
| `source` | string | yes | Path or URL |
| `digest` | string | no | Declared content digest |

---

## 2. `mcp.json`

The default path is `<data-dir>/mcp.json`; `[mcp] file` or `--mcp-servers` can point elsewhere. The file is read at startup and registered as connectors; `connector/register` still adds more later.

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

A file named by `--config` or `HostOptions.configPath` must exist; a missing one is an error. A missing `config.toml` at the default path is not.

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
| `--config` | `<data-dir>/config.toml` | Config file path |
| `--mcp-servers` | `[mcp] file` or `<data-dir>/mcp.json` | Connector declaration file |

---

## 6. Data directory

```text
<data-dir>/
├── config.toml               # Host configuration
├── mcp.json                  # Connector declarations
├── runtime-state.json        # Snapshots, install records, connector registrations
├── store/snapshots/<id>/     # Immutable asset snapshots
├── markets/<id>/             # Marketplace cache and unpacked entries
├── secrets.json              # Ciphertext, AES-256-GCM
└── secret.key                # 32-byte key, mode 0600
```

---

## 7. Environment variables and boundaries

The host reads no environment switches of its own. stdio connectors inherit the parent environment with credential values layered on top. Model providers, memory distillation, tool-domain trimming, and connector proxy policy belong to the application; tables for them are reported as warnings.

---

## 8. Complete example

This configuration is ready to use: put config.toml and mcp.json in the data directory, then start the host.

``toml
# <data-dir>/config.toml
[host]
data_dir = "."            # relative to this file
transport = "ws"
host = "127.0.0.1"
port = 8787

[mcp]
file = "mcp.json"

# Local development directory; entries are read from disk
[[market]]
name = "local-dev"
source_kind = "directory"
source = "../market"

# Remote index; a refresh downloads index.json only
[[market]]
name = "flowy-market"
source_kind = "url"
source = "https://www.modelscope.cn/models/me9rez/flowy-marketplace/resolve/master/wb-market/connectors/index.json"
``

``json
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
``

``bash
flowy-agent-store-node --data-dir ./data
``

Credentials stay out of the file: DOCS_TOKEN is written to the encrypted store through connector/credential/set, and the credential_headers template fills the request header at call time. stdio connectors receive credentials as environment variables, overriding an nv literal of the same name.