# Configuration reference

This SDK is configured in three places: the `HostOptions` passed at startup, command-line flags, and state written through protocol methods at runtime. The host reads no `config.toml` or `mcp.json` file.

---

## 1. `HostOptions`

`launchHarness` and `startHost` accept the same fields:

| Field | Type | Default | Description |
| --- | --- | --- | --- |
| `dataDir` | `string` | Temporary directory | Data directory; created as a temp dir when omitted and removed by `close()` |
| `transport` | `"memory" \| "ws"` | `"memory"` | `memory` calls the method table in process; `ws` binds a loopback address |
| `host` | `string` | `"127.0.0.1"` | `ws` only; loopback addresses only |
| `port` | `number` | `0` | `ws` only; `0` lets the system assign one |
| `mcpServers` | `Record<string, HostMcpServer>` | `{}` | Connectors registered at startup |

`launchHarness` additionally accepts `client`, `capabilities`, `token`, and `requestTimeoutMs`; see the [TypeScript SDK reference](/en-US/docs/typescript-sdk) §4.1.

---

## 2. Command line

The standalone entry point `flowy-agent-store-node` takes four options; see the [command line page](/en-US/docs/cli):

| Option | Default | Description |
| --- | --- | --- |
| `--host` | `127.0.0.1` | Bind address |
| `--port` | `8787` | Listening port; `0` lets the system assign one |
| `--data-dir` | `.agent-store` | Data directory |
| `--mcp-servers` | none | Connector declaration file |

---

## 3. Connector declaration file

`--mcp-servers` reads a JSON object keyed by connector id:

```json
{
  "docs": { "url": "https://example.com/mcp", "type": "streamableHttp" },
  "local": { "command": ["node", "server.mjs"], "env": { "TOKEN": "…" } }
}
```

### 3.1 Transport shapes

- With a `command` array, the connector starts as a stdio child process;
- With a `url`, `type` selects the transport: `streamableHttp` by default, `sse` for the older transport.

Either shape can also be registered at runtime with `connector/register`, using the same fields.

### 3.2 Credentials

- stdio connectors: values from the credential store are merged into the child environment;
- remote connectors: request headers are built from the `credential_headers` templates declared at registration; without them `MCP_AUTHORIZATION` becomes the `Authorization` header;
- writing: `connector/credential/set` encrypts values at rest, and the read API returns key names and `configured` state only.

Environment values supplied inline at registration are written to the credential store as well; the state file keeps key names only.

---

## 4. Marketplace sources

Sources are added with `market/add`:

| Field | Type | Description |
| --- | --- | --- |
| `name` | `string` | Marketplace id, also used for the `markets/<id>/` directory |
| `source_kind` | `string` | `directory`, `index`, `zip`, `url`, `github`, or `git`; defaults to `directory` |
| `source` | `string` | Path or URL |
| `digest` | `string` | Optional declared content digest |

### 4.1 Local directory

`source_kind: "directory"` scans a local directory, parsing entries through `plugin.json`, `marketplace.json`, or `mcp.json`.

### 4.2 Remote index

`source_kind: "url"` points at an `index.json`. A refresh downloads the index only; entries are verified against `sha256` and unpacked during `store/install-entry`, and a shared payload is extracted one member at a time.

---

## 5. Data directory

```text
<data-dir>/
├── runtime-state.json        # Snapshots, install records, connector registrations
├── store/snapshots/<id>/     # Immutable asset snapshots
├── markets/<id>/             # Marketplace cache and unpacked entries
├── secrets.json              # Ciphertext, AES-256-GCM
└── secret.key                # 32-byte key, mode 0600
```

One data directory belongs to one host instance; there is no cross-process write lock.

---

## 6. Environment variables

The host reads no environment switches of its own. stdio connectors inherit the parent environment with credential values layered on top. `AGENT_STORE_TOOLS`, `[tools]` in `config.toml`, and `[connector_proxy]` have no effect in this SDK.

---

## 7. Boundary with the desktop configuration

Model providers, model registration, memory distillation, tool-domain trimming, and connector proxy policy belong to the application above and are outside this SDK. The host exposes methods for assets, marketplaces, connectors, and credentials only; see the [TypeScript SDK reference](/en-US/docs/typescript-sdk) §5 for the full list.
