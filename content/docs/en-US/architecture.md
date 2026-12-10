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

### 2.2 App Server Protocol Layer

The presentation tier (Web UI, TypeScript SDK, CLI) communicates with the host runtime over the App Server Protocol:

- Transport: WebSocket carries session lifecycles, real-time token streams, and tool calls; an HTTP route table carries health checks, asset reads, and read-only queries;
- JSON-RPC 2.0: control commands (such as `conversation/create`, `conversation/send`, `run/cancel`) follow JSON-RPC 2.0, with one response per request and stable error codes;
- Opaque identifiers: identifiers exposed to clients (`conv_...`, `run_...`, `snap_...`) are opaque strings and never reveal storage keys or filesystem paths;
- Protocol version fingerprint handshake: once ready, the host prints a single JSON line to stdout; clients verify `protocol_version` before proceeding:

```json
{"agent_store":"listening","host":"127.0.0.1","port":8787,"url":"http://127.0.0.1:8787/","protocol_version":"fp-23","version":"0.1.0-beta.16","auth":"disabled-local"}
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

## 3. Agent Runtime & Orchestration Model

### 3.1 Single Agent Execution Lifecycle

Individual Agent execution within a session is governed by a deterministic state machine spanning context assembly, model inference, tool execution, and event dispatch:

```text
[ User Submits Prompt ]
         │
         ▼
┌─────────────────┐
│ ContextAssembly │ ◄── Assembles: System Prompt + Agent Preset + Bound Skills/Connectors + History
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ ModelInference  │ ◄── Streams LLM output, parsing thoughts and Tool Calls
└────────┬────────┘
         │
    ┌────┴───────────────────────────┐
    ▼                                ▼
[ Output Text Token ]          [ Trigger Tool Call ]
    │                                │
    │                                ▼
    │                     ┌────────────────────┐
    │                     │ PermissionBarrier  │ ◄── Validates tool permissions & sandbox path
    │                     └──────────┬─────────┘
    │                                │ (Pass)
    │                                ▼
    │                     ┌────────────────────┐
    │                     │ ToolExecutionHost  │ ◄── Local async execution / MCP dispatch
    │                     └──────────┬─────────┘
    │                                │
    │                                ▼
    │                     [ Append Tool Result ] ───────┐
    │                                                   │
    └───────────────────────────────────────────────────┘
         │
         ▼ (No further tool calls)
┌─────────────────┐
│ RunCompleted    │ ──► Writes terminal event, persists Artifacts, notifies client
└─────────────────┘
```

### 3.2 Agent Team (V1) Planned DAG Orchestration

For complex, multi-step objectives, Flowy Agent Store provides a **Planned DAG** orchestration engine driven by fixed member rosters and dynamic Leader planning contexts:

```text
[ Complex User Objective ]
         │
         ▼
┌────────────────────────────────────────┐
│ Leader Planning Phase (Planning Context)│ ◄── Dynamically derived context; no standalone chat
└──────────────────┬─────────────────────┘
                   │
                   ▼ Generates Planned DAG
      ┌─────────────────────────┐
      │  Step 1: Ingest Data    │ ─── (Agent A: Scraper Expert)
      └────────────┬────────────┘
                   │
         ┌─────────┴─────────┐
         ▼                   ▼ (Parallel Concurrency)
┌─────────────────┐ ┌─────────────────┐
│ Step 2: Analysis│ │ Step 3: Modeling│ ─── (Agent B: Analyst / Agent C: Financial Expert)
└────────┬────────┘ └────────┬────────┘
         └─────────┬─────────┘
                   ▼ (Dependency Aggregation)
┌────────────────────────────────────────┐
│ Leader Evaluation & Replan Node        │ ◄── Assesses artifact quality & branch viability
└──────────────────┬─────────────────────┘
                   ├───────────────────────┐ (Outputs fail criteria)
                   ▼ (Evaluation passed)    ▼
┌──────────────────────────────────┐ ┌──────────────────────────────────┐
│ Step 4: Final Synthesis (Agent D)│ │ Dynamic Re-planning Protocol     │
└──────────────────┬───────────────┘ └─────────────────┬────────────────┘
                   │                                   │ Mutates remaining DAG branches
                   ▼                                   └───────────────► Reschedules
[ Terminal State: Succeeded ]
```

- **Leader Planning Role Isolation**: The Leader focuses solely on goal decomposition and graph topology management. It maintains no independent chat history, and its planning prompt is synthesized dynamically, partitioned from member private instructions;
- **Granular Concurrency & Step Retries**: Independent topological steps (such as Step 2 and Step 3 above) execute in parallel; isolated step failures invoke localized retry policies rather than failing the entire graph;
- **Dynamic Re-planning**: If intermediate steps reveal missing data or conflicting assumptions, evaluation nodes trigger the Replan protocol, allowing the Leader to adjust downstream branches while preserving completed artifacts;
- **Human-in-the-Loop Interventions**: Critical decision gates pause graph progression and transition to an awaiting-decision state, accepting external resolutions via [`client.runs.answerDecision`](/en-US/docs/typescript-sdk) (wire protocol `run/answer`).

| Architectural Dimension | Single Agent Session | Agent Team (V1) DAG Orchestration | Core Design Constraints |
| --- | --- | --- | --- |
| Planning Pattern | Single-turn or multi-turn reactive Prompt response | Plan-first (Planned DAG), execute, dynamic re-planning | Unplanned out-of-order execution is prohibited; nodes must be defined before execution |
| Context Isolation | Entire conversation window stacked within one Session | Step contexts isolated in slices; members exchange explicit artifacts | Member private instructions are hermetically partitioned to avoid prompt contamination |
| Concurrency Model | Serial execution (single model reasoning stream) | Native parallel scheduling of topologically independent nodes | State synchronization enforced by DAG dependency barriers to eliminate race conditions |
| Intervention Mechanism | User submits plain text prompt in the next turn | Structured question answering (`run/answer`) with pause & resume | External answers are recorded as deterministic immutable inputs in the event log |

---

## 4. Event-Driven Architecture & State Projections

### 4.1 Append-Only Event Log (Single Source of Truth)

The architecture is built fundamentally around **CQRS (Command Query Responsibility Segregation)** and **Event Sourcing**:

- **Event Log as Single Source of Truth**: Every action during execution (state transitions, streaming tokens, tool dispatch, tool responses, file mutations, errors) is recorded as an immutable event appended to the local SQLite log;
- **State Views as Derived Projections**: Session lists, Run progress, DAG node status, and generated file catalogs are read-only projections derived from the underlying event log;
- **Deterministic Historical Replay**: Any historical Run can be reproduced identically by replaying its event stream from sequence zero, recreating the exact reasoning process.

| Event Category | Representative Event Type | Core Payload Fields | Derived Projection Target |
| --- | --- | --- | --- |
| Lifecycle Events | `run/created`, `run/completed`, `run/failed` | `run_id`, `status`, `timestamp`, `error_code` | Run terminal state, duration metrics, quota accounting |
| Orchestration Events | `team/dag_planned`, `team/step_started`, `team/replan` | `nodes`, `dependencies`, `step_id`, `diff` | DAG topology canvas, step progress percentage, active node highlights |
| Inference Events | `message/delta`, `reasoning/delta` | `message_id`, `role`, `content`, `delta` | Frontend typewriter stream, collapsible chain-of-thought panel |
| Tool Events | `tool/called`, `tool/completed`, `tool/failed` | `call_id`, `tool_name`, `arguments`, `output` | Tool inspection drawer, external system sync status, audit logs |

### 4.2 Streaming & Resilient Catch-Up Mechanism

To maintain resilience across network drops, page refreshes, or client restarts, the event stream utilizes monotonic sequences and cursor resume:

```json
{
  "sequence": 1042,
  "run_id": "run_01j7x8a9bcdef0123456789abc",
  "event_type": "team/step_completed",
  "timestamp": 1774780800000,
  "payload": {
    "step_id": "step_extract_data",
    "status": "succeeded",
    "artifact_id": "art_01j7x8b0123456789abcdef012"
  }
}
```

- **Monotonically Increasing `sequence`**: All events within a Run receive a continuous, sequential index, enabling clients to immediately detect dropped packets;
- **Cursor Replay**: When reconnecting, clients send a parameterized subscription request (e.g. `run/events?after=1041`); the server streams only missed events, avoiding heavy full-database re-queries;
- **Full State Backfill**: If a client has been disconnected beyond the memory buffer window, the protocol gracefully falls back to full state projection retrieval, ensuring frontend-backend synchronization.

---

## 5. Core Design Principles & Engineering Constraints

Every system extension and feature iteration must satisfy these five foundational principles:

1. **Local-First & Data Sovereignty**  
   User business contexts, codebases, conversation histories, and private model credentials remain strictly within the local workspace. Unauthorized cloud telemetry or background data transmission is strictly forbidden.
2. **Contract Verification Before Orchestration**  
   Before any Agent or tool participates in multi-agent team workflows, it must first pass isolated input/output contract verification and sandbox checks in single-agent mode. Capabilities failing local environment probes are never marked runnable.
3. **Fail-Fast & Deterministic Replay**  
   Underlying exceptions and tool errors must surface explicitly with typed error codes and contextual parameters; silent catch-alls and speculative guessing are prohibited. System state must always be 100% reproducible from the event log.
4. **Least Privilege & Zero-Visibility Secrets**  
   Tool invocations and MCP operations receive only the minimum file and network permissions necessary for the current task. Sensitive credentials are sanitized before traversing the protocol or rendering layers, eliminating plaintext leakage.
5. **Immutable Snapshots & Hermetic Environments**  
   Marketplace assets and dependencies are version-pinned using SHA-256 digests. Running tasks are hermetically locked to snapshot directories, insulating executions from upstream or local package changes. System upgrades follow standardized migration procedures detailed in [Upgrade & Migration Guide](/en-US/docs/upgrade).
