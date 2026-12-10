# Architecture & System Specification

Flowy Agent Store adopts a local-first architecture with event-sourced state. The cloud only distributes resource definitions and serves search indexes; the host runtime on the local machine handles asset ingestion, marketplace synchronisation, connector access, session state persistence, and credential custody.

The runtime is distributed as npm packages and executed by Node.js. It contains no compiled native components and requires no preinstalled external binary.

---

## 1. System Layered Topology

The system is structured from top to bottom into the distribution layer, ingestion and catalog layer, runtime adaptation layer, host runtime, wire protocol layer, and presentation layer:

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                    Cloud & Distribution Layer                           │
│   ModelScope ZIP Archives │ Git / GitHub Repos │ Local Manifest Dirs   │
└────────────────────────────────────┬────────────────────────────────────┘
                                     │ SHA-256 Digest Verification / Lint
┌────────────────────────────────────▼────────────────────────────────────┐
│                    Ingestion & Catalog Layer                            │
│  Importer Engine ───► PluginSnapshot (Immutable) ───► Local Catalog DB │
└────────────────────────────────────┬────────────────────────────────────┘
                                     │ Domain Model Decoupling
┌────────────────────────────────────▼────────────────────────────────────┐
│                 Runtime Adaptation & Orchestration Layer                │
│  Agent / Skill / Connector Adapters ───► Agent Team (Planned DAG Engine)│
└────────────────────────────────────┬────────────────────────────────────┘
                                     │ Execution Instruction Mapping
┌────────────────────────────────────▼────────────────────────────────────┐
│                    Host Runtime (Node.js)                              │
│  State Store │ MCP Pool │ OAuth & Secrets │ Market Sync │ Asset Routes  │
└────────────────────────────────────┬────────────────────────────────────┘
                                     │ App Server Protocol (JSON-RPC 2.0)
┌────────────────────────────────────▼────────────────────────────────────┐
│                    Wire Protocol & Transport Layer                      │
│  WebSocket Bidirectional Stream (Events/Control) │ HTTP Endpoints │ Lock│
└────────────────────────────────────┬────────────────────────────────────┘
                                     │ Cross-Platform Client Abstraction
┌────────────────────────────────────▼────────────────────────────────────┐
│                    Presentation Layer                                   │
│      Flowy Embedded Web UI │ TypeScript SDK │ Flowy CLI Initializer     │
└─────────────────────────────────────────────────────────────────────────┘
```

Each tier adheres to strict boundaries and unidirectional dependencies:

| Architecture Layer | Core Components | Boundary of Responsibility | State & Lifecycle Semantics |
| --- | --- | --- | --- |
| Distribution Layer | ModelScope CDN, Git remotes, manifest indexes | Maintains metadata packages and versioned archives for experts, skills, and connectors | Stateless, remote read-only, content addressed by SHA-256 digest |
| Ingestion & Catalog Layer | Importer engine, PluginSnapshot store, Catalog index | Path verification, escape mitigation, metadata parsing, immutable snapshot generation, and local registration | Write-once read-only snapshots; version bumps generate distinct snapshot instances |
| Orchestration & Adaptation Layer | Runtime Adapter, Agent Team orchestrator, DAG scheduler | Domain object mapping, dynamic planning context derivation, step dependency resolution, and concurrency control | Dynamically evaluated at runtime, session isolation, member system prompts hermetically partitioned |
| Host Runtime | `@flowy-agent-store/runtime-node` (Node.js ≥ 22, pure ESM), MCP pool, credential store | Asset ingestion, marketplace sync, connector registration and tool proxying, OAuth authorisation, event logging | Long-lived process; state lives in the state file and immutable snapshot directories |
| Wire Protocol Layer | App Server protocol engine, WebSocket server, HTTP route table | JSON-RPC 2.0 serialization, protocol version handshake, connection authentication, opaque ID translation | Stateful persistent connection supporting resume with cursor replay and backfill |
| Presentation Layer | Embedded React workbench (Web UI), TypeScript SDK, CLI init tool | User interface rendering, stream handling, command invocation, and local credential setup assistance | Client process lifecycle, fully decoupled from execution core via standard protocols |

---

## 2. Core Subsystem Architecture

### 2.1 Node Host Runtime (runtime-node)

The host runtime is composed of four npm packages, with dependencies flowing in one direction:

| Package | Responsibility |
| --- | --- |
| `@flowy-agent-store/protocol` | Type contracts, error codes, and JSON-RPC codecs; no runtime-specific dependency |
| `@flowy-agent-store/client` | `AppServerClient` and two transports (WebSocket, HTTP), decoupled from application logic |
| `@flowy-agent-store/runtime-node` | Host implementation: store and snapshots, marketplace sync, connector registration, OAuth, credential custody |
| `@flowy-agent-store/sdk` | `launchHarness()` and other launch helpers for integration and tests |

The runtime follows these engineering constraints:

- Source is pure ESM with no build step, executed by Node.js 22 or newer;
- The single runtime dependency is `@modelcontextprotocol/sdk`, so protocol negotiation and transport behaviour follow the reference implementation;
- State is written with deterministic serialisation, and asset content is addressed by snapshot version and SHA-256 digest;
- Credentials are encrypted with AES-256-GCM and stored apart from the key file; reading them requires a host method.

MCP connectors are managed by a pool that supports stdio, Streamable HTTP, and SSE. Registrations persist with the state file and are restored on restart. A dropped connection is discarded and re-established on the next call. Tools, resources, and prompts are proxied over the same connection.

Authorising a remote connector reads the protected resource metadata (RFC 9728) to locate the authorisation server, reads that server's metadata, registers a public client when no `client_id` exists (RFC 7591), runs the authorisation code flow with PKCE (S256), and sends the `resource` parameter (RFC 8707). The token, refresh token, and expiry are written to the credential store and refreshed before expiry; when refreshing fails the call returns `authorization_required` and the caller starts the flow again.

Startup configuration comes from `config.toml` and `mcp.json` in the user config directory; the data directory holds state and cache only. The first declares host settings, the connector declaration path, and marketplace sources; the second declares each connector transport and credential fields by id. Explicit arguments outrank the files, and the files outrank defaults, with every effective value carrying a source marker.

### 2.2 App Server Protocol Layer

The presentation tier (Web UI, TypeScript SDK, CLI) communicates with the host runtime over the App Server Protocol:

- Transport: WebSocket carries session lifecycles, real-time token streams, and tool calls; an HTTP route table carries health checks, asset reads, and read-only queries;
- JSON-RPC 2.0: control commands (such as `conversation/create`, `conversation/send`, `run/cancel`) follow JSON-RPC 2.0, with one response per request and stable error codes;
- Opaque identifiers: identifiers exposed to clients (`conv_...`, `run_...`, `snap_...`) are opaque strings and never reveal storage keys or filesystem paths;
- Protocol version fingerprint handshake: once ready, the host prints a single JSON line to stdout; clients verify `protocol_version` before proceeding:

```json
{"agent_store":"listening","host":"127.0.0.1","port":8787,"url":"http://127.0.0.1:8787/","protocol_version":"fp-24","version":"0.1.0-beta.19","auth":"disabled-local"}
```

### 2.3 Asset Ingestion & Immutable Snapshot Engine

External plugins and marketplace packages pass through an Importer Pipeline before entering the local runtime, which blocks path escapes and dependency drift:

```text
[ External Marketplaces / Plugin Dirs / Local Folders ]
                         │
                         ▼
1. Source Resolution & Manifest Parsing (plugin.json / marketplace.json / connectors.json)
                         │
                         ▼
2. Static Security Audit (Directory traversal ../ detection, symlink escape checks, permission lint)
                         │
                         ▼
3. Full Tree SHA-256 Digest Computation (content_digest)
                         │
                         ▼
4. Copy to Versioned Snapshot Directory (store/snapshots/<snapshot_id>/)
                         │
                         ▼
5. Generate PluginSnapshot (Records version manifest, dependencies, compatibility matrix)
                         │
                         ▼
[ Register in runtime-state.json; the snapshot directory stays read-only ]
```

- Snapshot immutability: a snapshot is never modified after it reaches the filesystem; source edits or upstream updates produce a new directory and a new registration;
- Version pinning: running sessions and Runs bind to the `PluginSnapshot` they started with, unaffected by later installs or marketplace refreshes;
- For plugin specifications and marketplace protocols, refer to [Plugins & Marketplace](/en-US/docs/plugins-market).

### 2.4 Local Storage & Concurrency Isolation

All operational state, asset snapshots, and credentials are persisted within a local data directory (`--data-dir`):

```text
<data-dir>/
├── runtime-state.json        # Snapshots, install records, and connector registrations
├── store/snapshots/<id>/     # Immutable asset snapshots (scripts / prompts / assets)
├── markets/<id>/             # Marketplace source cache and unpacked entries
├── secrets.json              # Ciphertext, AES-256-GCM
└── secret.key                # 32-byte key, mode 0600
```

- State writes: registrations are written back as a whole with deterministic serialisation; snapshot directories are never modified, and a version change produces a new directory and registration;
- Instance boundary: one data directory belongs to one host instance, which uses its bound port as the instance boundary; concurrent writers on the same directory are not supported;
- Credential separation: ciphertext and key live in separate files, so copying the state file yields no decryptable credential.

### 2.5 Security Enclave & Credential Boundaries

Credentials follow the principle of least privilege, and plaintext only exists inside the host process:

- Storage: credentials are stored per connector and per key, encrypted with AES-256-GCM; the IV and authentication tag travel with the ciphertext, and the key lives in a separate file;
- Injection: a remote connector builds request headers from its `credential_headers` templates, with `MCP_AUTHORIZATION` as the default `Authorization` header; stdio connectors receive credentials through the child process environment;
- Interface masking: `connector/credential/get` returns only field descriptions, `configured` state, and `missing` key names; credential values never traverse a WebSocket or HTTP response;
- Persistence boundary: environment values supplied inline at registration are written to the credential store, and the state file keeps only key names;
- Network boundary: the runtime binds to `127.0.0.1` by default; exposing it on a public interface requires authentication, otherwise the credential routes are reachable from the local network;
- For detailed configuration parameters and CLI options, see [Configuration](/en-US/docs/configuration) and [Command-Line Interface](/en-US/docs/cli).

---

## 3. Scope and Asset Export

### 3.1 Scope

This SDK covers the asset layer and the connector layer. It does not include model inference, conversation orchestration, or Run scheduling:

| Capability | Provided by this SDK |
| --- | --- |
| Asset ingestion, snapshot registration, installation | Yes |
| Local-directory and remote-index marketplace sources | Yes |
| Connector registration, OAuth, tool and resource proxying | Yes |
| Credential custody and encrypted storage | Yes |
| Expert and team export | Yes |
| Model calls, conversation history, token streaming | No, implemented by the application above |

Applications reach host capabilities through the same App Server methods. The protocol constrains methods and data shapes; it does not prescribe how a caller organises conversations or execution flow.

### 3.2 Expert and team export

Export produces an `ExpertPack` in `pack_format 5`, carrying the expert or team metadata, member personas, and the skills and connector entries it references:

- `exportAgent` and `exportTeam` export from an installed snapshot into a target directory;
- `materializePack` writes an in-memory `ExpertPack` to a directory tree;
- `replaceExisting` writes a complete staging directory next to the target and swaps it in; the target must be empty or a previous export directory;
- `syncToMarketVersion` resolves an installed entry by `marketplaceId` and `entryName` and updates it first when it is behind.

Skill files are fetched on demand: `pack.skills` holds metadata references only, and the bytes are read through `skill/files` and `skill/file`.
---

## 4. State and Consistency

### 4.1 State file and snapshots

Host state falls into three classes with disjoint write boundaries:

- Registration: `runtime-state.json` holds snapshots, install records, and connector entries, rewritten as a whole;
- Content: `store/snapshots/<snapshot_id>/` holds asset bytes, read-only after writing, matching the registered version;
- Credentials: `secrets.json` holds ciphertext and `secret.key` holds the key, in separate files.

One data directory is written by one host instance. The host uses its bound port as the instance boundary and provides no cross-process write lock.

### 4.2 Atomicity of install and update

- A downloaded package is verified against `sha256` before it is unpacked into the marketplace cache and swapped into place;
- Shared payloads are read on demand: the zip directory is parsed first, then only the requested member is extracted;
- Updates carry version guard fields; a mismatch returns `conflict` instead of overwriting silently;
- A failed install writes no registration and leaves no partial snapshot directory.
---

## 5. Core Design Principles and Engineering Constraints

1. Local-first: state, assets, and credentials live in the local data directory; the host sends no telemetry.
2. Content addressing: assets are located by SHA-256 and snapshot version; a version change produces a new snapshot rather than an in-place edit.
3. Explicit failure: errors carry stable codes the caller can branch on; nothing is swallowed or guessed.
4. Least privilege: credentials are decrypted only at the point of use, and interfaces return key names and configuration state only.
5. Clear boundaries: the SDK provides asset and connector capabilities; conversations and model calls belong to the application above, and the two sides meet over the protocol.
