# TypeScript SDK reference

Flowy Agent Store provides four layered official TypeScript packages supporting strongly typed access to the local host runtime across Node.js, Electron, and browser environments:

| Package | Architectural role | Runtime environment | Core dependencies |
| --- | --- | --- | --- |
| `@flowy-agent-store/protocol` | Wire protocol type definitions (requests/responses/notifications/errors) and utilities | Universal, no Node or DOM dependencies | None |
| `@flowy-agent-store/client` | `AppServerClient`, business subclients, and `Transport` abstractions | Universal, transport decoupled from I/O | `@flowy-agent-store/protocol` |
| `@flowy-agent-store/runtime-node` | Host implementation: store and snapshots, marketplace sync, connectors, OAuth, credentials | Node.js ≥ 22 | `@flowy-agent-store/protocol`, `@modelcontextprotocol/sdk` |
| `@flowy-agent-store/sdk` | Launch helpers: `launchHarness`, `startHost`, and export utilities | Node.js ≥ 22 | `@flowy-agent-store/client`, `@flowy-agent-store/runtime-node`, `@flowy-agent-store/protocol` |

The packages combine across usage patterns: consume `protocol` for type contracts alone; consume `client` to connect to an already running instance; host the runtime in the current process with `runtime-node` or `sdk`'s `launchHarness`.

> **Host capability boundary**: `@flowy-agent-store/runtime-node` provides assets, marketplaces, connectors, credentials, and export. The protocol definitions for the `conversations`, `runs`, and `workspaces` subclients stay in `client`, but the host does not implement those methods and calls return `unsupported_operation`. Conversation orchestration and model calls belong to the application above.

For comprehensive end-to-end integration examples, refer to the companion [TypeScript SDK cookbook](/en-US/docs/examples-sdk).

> **Integration Notice**: This document targets developers. End users install the npm package they need, as described in the [Quick start](/en-US/docs/quick-start).

---

## 1. Installation and package architecture

```bash
# Standard workflow: install the unified SDK package (bundles client and process management)
npm install @flowy-agent-store/sdk # or pnpm add @flowy-agent-store/sdk

# Consume protocol types standalone
npm install @flowy-agent-store/protocol
```

All packages distribute standard dual ESM and CommonJS bundles, exposing TypeScript type declarations through `package.json` `exports`.

> **Release Versioning**: Packages currently publish under `0.1.0-beta.*` prerelease semantics. Production environments should pin exact versions (such as `0.1.0-beta.7`). For upgrade procedures, refer to the [Upgrade and migration guide](/en-US/docs/upgrade).
> **Runtime Prerequisites**: Requires Node.js **≥ 22.0.0** (relying on global native `WebSocket`) or Bun ≥ 1.1.

---

## 2. @flowy-agent-store/protocol — Protocol layer

### 2.1 Role and scope

The protocol package serves as the definitive source of truth for wire interactions: declaring all JSON-RPC requests, responses, streaming notification payloads, constants, and structured error hierarchies. The package performs no network I/O, providing purely functional utilities for event decoding, state assertions, and error formatting.

### 2.2 Core exports and type contracts

| Export symbol | Contract definition and usage |
| --- | --- |
| `APP_SERVER_PROTOCOL_VERSION` | Protocol fingerprint constant (currently `"fp-23"`). Enforces strict equality during handshakes |
| `InitializeRequest` / `InitializeResult` | Protocol handshake payloads exchanging protocol versions, client identities, and host capabilities |
| `ClientInfo` / `ClientCapabilities` | Client identity declarations (name, version) and feature subscriptions (`events`, `approvals`, `team_runtime`) |
| `StoreList` / `StoreItem` / `StoreInstallResult` | Unified catalog structures and installation receipt models |
| `StoreCategory` / `StoreCategories` | Market category dictionaries and market-level tag vocabularies (the `store.categories()` shape) |
| `AgentSummary` / `AgentDetail` | Agent expert catalog summaries and detailed configuration views (both carry `tags` / `category_id`) |
| `TeamSummary` / `TeamDetail` | Expert team summaries and multi-agent topologies (package-level `tags` / `category_id`) |
| `SkillSummary` / `SkillDetail` | Atomic skill metadata and permission flags (with `tags` from the market index row) |
| `ExpertPack` / `ExpertPersona` / `ExpertAssetRef` | Expert export contract (`pack_format 5`: persona, skill and asset references, display metadata, connector classification) |
| `ConnectorSummary` / `ConnectorDetail` / `ConnectorStatusView` | Connector catalog views, runtime health statuses, and probe outcomes |
| `ConnectorRegistration` / `ConnectorCredential` | Dynamic MCP connector registration inputs and credential form state models |
| `ConversationView` / `ConversationMessage` / `ConversationEvent` | Conversation models, transcript message structures, and streaming delta events |
| `RunReceipt` / `RunView` / `RunResult` / `RunEvent` | Batch task execution lifecycle models and decision events |
| `ServerNotification` / `WireError` | Downstream server push notifications and standardized wire error payloads |
| `LocalizedText` / `LocalizedLang` | Localized display metadata contracts (`{ en?, zh? }`) and language union (`"zh"` \| `"en"`) |
| `pickLocalized` / `pickLocalizedList` | Pure resolution utilities for localized text (locale fallback chain and empty string filtering) |

### 2.3 Structured error models and inspection utilities

Callers should always branch logic based on the structured `code` property rather than parsing human-readable `message` strings:

| Error class | Trigger conditions | Key properties |
| --- | --- | --- |
| `AppServerError` | Server returned a JSON-RPC error response | `code` (standard enum), `requestId`, `retryable`, `details` |
| `TransportError` | Physical network transport failure (disconnects, send errors, socket timeouts) | `phase` (`connect`/`send`/`receive`/`close`), `retryable` |
| `ProtocolError` | Local protocol contract violations (malformed envelopes, version incompatibilities) | `kind` (`invalid_message`/`version_mismatch`/`unexpected_response`) |
| `RequestTimeoutError` | Individual RPC invocation exceeded timeout budget | `method`, `timeoutMs` |

```ts
/** Inspects whether a caught error is a server-side AppServerError */
export function isAppServerError(error: unknown): error is AppServerError;

/** Checks whether an error represents a retryable transport failure */
export function isRetryableTransportError(error: unknown): boolean;

/** Formats any caught error into a standardized diagnostics string */
export function formatError(error: unknown): string;
```

Complete fault classification and exponential backoff retry patterns are detailed in [TypeScript SDK Examples](/en-US/docs/examples-sdk) §4.3.

---

## 3. @flowy-agent-store/client — Client layer

### 3.1 Client lifecycle and Transport abstraction

`AppServerClient` encapsulates domain operations while decoupling underlying network transports via an injected `Transport` interface. The client enforces an explicit state machine: `idle → connecting → initializing → ready → closed`.

```ts
export interface Transport {
  /** Establish physical socket connection channel (idempotent) */
  connect(): Promise<void>;
  /** Bidirectional request-response RPC invocation */
  request<T>(method: string, params: unknown): Promise<T>;
  /** Unidirectional notification delivery (no response expected) */
  notify(method: string, params: unknown): void;
  /** Subscribe to downstream server notifications; returns an unsubscribe closure */
  onNotification(listener: NotificationListener): () => void;
  /** Physically close the socket and release transport resources */
  close(): void;
  /** Listen for transport lifecycle state transitions (open / closed) */
  onLifecycle?(listener: (state: "open" | "closed") => void): () => void;
}
```

The package provides a built-in `WebSocketTransport` implementation supporting browsers and Node.js 22+:

```ts
export interface WebSocketTransportOptions {
  /** Authentication access token appended as ?token=... query parameter */
  token?: string;
  /** Request timeout budget in milliseconds (defaults to 30,000) */
  requestTimeoutMs?: number;
  /** Custom underlying WebSocket constructor (defaults to global WebSocket in Node 22+) */
  WebSocket?: unknown;
}
```

Client initialization and connection lifecycle patterns are detailed in [TypeScript SDK Examples](/en-US/docs/examples-sdk) §4.1.

### 3.2 Top-level client methods

The `AppServerClient` instance exposes top-level lifecycle and catalog management methods:

| Method signature | Parameter description | Return contract | Underlying protocol method |
| --- | --- | --- | --- |
| `connect()` | None | `Promise<InitializeResult>` | `initialize` → `initialized` |
| `close()` | None | `void` | Resets client state and closes transport |
| `onNotification(listener)` | Downstream callback | Unsubscribe closure `() => void` | Listens to server broadcasts |
| `readImportAsset(snapshotId, path)` | Export snapshot ID and relative path | `Promise<Uint8Array>` | `import/assets` |
| `listStore()` | None | `Promise<StoreList>` | `store/list` |
| `installStoreEntry(marketplaceId, entryName)` | Marketplace ID and entry name | `Promise<StoreInstallResult>` | `store/install-entry` |
| `listMarketplaces()` | None | `Promise<MarketplaceSummary[]>` | `market/list` |
| `addMarketplace(input)` | Marketplace add payload | `Promise<MarketplaceSummary>` | `market/add` |
| `refreshMarketplace(marketplaceId)` | Target marketplace ID | `Promise<MarketplaceRefreshResult>` | `market/refresh` |
| `removeMarketplace(marketplaceId, cascade)` | Target marketplace ID and cascade deletion flag | `Promise<MarketplaceRemoveResult>` | `market/remove` |

### 3.3 Complete reference for business subclients

#### `agents` — Expert catalog and export

```ts
export interface AgentSummary {
  /** Unique expert identifier (component ID, shaped like wb-<package>-expert or custom ID) */
  id: string;
  /** Human-readable expert display name */
  name: string;
  /** Summary description and architectural role of the expert */
  description: string;
  /** Category ID (resolved to localized display name via store.categories()) */
  category_id?: string | null;
  /** Localized bilingual tag list ({ zh?: string; en?: string }) */
  tags?: Array<{ zh?: string; en?: string }>;
  /** List of bound skill identifiers */
  skills: string[];
  /** List of required connector dependency identifiers */
  connectors: string[];
}

export interface AgentDetail extends AgentSummary {
  /** Expert prompt persona instruction body */
  persona: string;
  /** Associated model preference identifier (e.g. gpt-4o) */
  model?: string;
  /** System preset quick prompt suggestions */
  quick_prompts?: Array<{ zh?: string; en?: string }>;
}

export interface AgentsSubclient {
  /** Query all installed and available agent expert summaries */
  list(): Promise<AgentSummary[]>;
  /** Retrieve detailed configuration view for an expert (including skill and connector bindings) */
  get(agentId: string): Promise<AgentDetail>;
  /** Export complete expert definition pack (including persona instructions and manifests) */
  export(agentId: string): Promise<ExpertPack>;
}
```

#### `teams` — Expert team catalog and orchestration

```ts
export interface TeamMemberSummary {
  /** Unique member expert identifier */
  id: string;
  /** Member expert display name */
  name: string;
  /** Assigned role and responsibility description within the team */
  role: string;
  /** Member-declared skill dependencies */
  skills: string[];
  /** Member-level category identifier */
  category_id?: string | null;
  /** Member-declared bilingual tags */
  tags?: Array<{ zh?: string; en?: string }>;
}

export interface TeamSummary {
  /** Unique team identifier (component ID, shaped like wb-<package>-team) */
  id: string;
  /** Team display name */
  name: string;
  /** Functional description of team capabilities */
  description: string;
  /** Team package-level category identifier */
  category_id?: string | null;
  /** Team package-level bilingual tags */
  tags?: Array<{ zh?: string; en?: string }>;
  /** Team package-level globally shared skill dependencies */
  skills: string[];
  /** Summary list of participating member experts */
  members: TeamMemberSummary[];
}

export interface TeamDetail extends TeamSummary {
  /** Multi-agent collaboration topology pattern (e.g. sequential / hierarchical / broadcast) */
  topology: string;
  /** Coordinating leader agent identifier */
  leader_id: string;
}

export interface TeamsSubclient {
  /** Query configured expert teams */
  list(): Promise<TeamSummary[]>;
  /** Retrieve topology configuration for a team (member roles and delegation rules) */
  get(teamId: string): Promise<TeamDetail>;
  /** Export complete team definition package (supports optional semver validation) */
  export(teamId: string, teamVersion?: string): Promise<ExpertPack>;
}
```

#### `skills` — Skill discovery and file inspection

```ts
export interface SkillSummary {
  /** Unique atomic skill identifier */
  id: string;
  /** Unique skill name */
  name: string;
  /** Functional capability description */
  description: string;
  /** Skill tags sourced from marketplace index row */
  tags?: Array<{ zh?: string; en?: string }>;
}

export interface SkillDetail extends SkillSummary {
  /** Primary entrypoint file or metadata definition */
  entrypoint?: string;
  /** Declared runtime permissions and external dependencies */
  permissions?: string[];
}

export interface SkillFileEntry {
  /** POSIX-relative file path inside skill package (traversal-checked by server) */
  path: string;
  /** File size in bytes */
  size: number;
  /** SHA-256 content verification digest */
  digest: string;
}

export interface SkillFileList {
  /** Metadata inventory of all static files contained in skill package */
  files: SkillFileEntry[];
}

export interface SkillsSubclient {
  /** List local atomic skill summaries */
  list(): Promise<SkillSummary[]>;
  /** Retrieve detailed skill definition */
  get(skillId: string): Promise<SkillDetail>;
  /** List static file inventory within a skill directory (requires skill_files capability) */
  files(skillId: string): Promise<SkillFileList>;
  /** Read binary file bytes from skill package (requires skill_files capability) */
  readFile(skillId: string, path: string): Promise<Uint8Array>;
}
```

#### `connectors` — Connector management, registration, and tool proxying

```ts
export interface ConnectorSummary {
  /** Unique connector instance identifier (UUID) */
  id: string;
  /** Connector name identifier (e.g. github-token) */
  name: string;
  /** Human-readable connector title */
  title: string;
  /** Runtime operational status (ready / disabled / authorization_required etc.) */
  status: string;
  /** Underlying transport topology type (fp-17 rename: none | oauth) */
  auth_transport: "none" | "oauth";
  /** Whether connector is currently activated */
  enabled: boolean;
  /**
   * Localized display tags (`fp-23`). One of two sources: the market index row,
   * or the installed component's declaration. Absent when neither declares any
   * — an empty array means "declared, and empty", not "no tags".
   */
  tags?: LocalizedText[] | null;
  /**
   * The **raw** category reference (e.g. `finance-tax`). The resolved category
   * is deliberately not on the entity face: call `store.categories()` once and
   * join locally (doc `44` D4). An id the dictionary does not know stays as it
   * is — the host never guesses a name from an id.
   */
  category_id?: string | null;
}

export interface ConnectorDetail extends ConnectorSummary {
  /** MCP tool declarations exposed by the connector */
  tools: Array<{ name: string; description?: string; input_schema?: unknown }>;
  /** MCP resource definitions exposed by the connector */
  resources?: Array<{ uri: string; name: string; mimeType?: string }>;
}

export interface ConnectorStatusView {
  /** Current execution status */
  status: "ready" | "disabled" | "authorization_required" | "error" | "stopped";
  /** Status commentary or diagnostic message */
  message?: string;
}

export interface ConnectorCredential {
  /** Authentication mode (marketplace declaration: token | oauth | none) */
  mode: "token" | "oauth" | "none";
  /** List of required credential keys that remain unconfigured (secrets not echoed) */
  missing: string[];
  /** List of credential keys that have been configured */
  configured: string[];
}

export interface ConnectorRegistration {
  /** Custom connector name */
  name: string;
  /** Communication transport type (stdio | sse | streamable) */
  transport: "stdio" | "sse" | "streamable";
  /** Remote service URL (required for sse / streamable) */
  url?: string;
  /** Local executable command (required for stdio mode) */
  command?: string;
  /** Command line arguments array */
  args?: string[];
  /** Environment variable key-value overrides */
  env?: Record<string, string>;
}

export interface ConnectorsSubclient {
  // 1. Discovery and status inspection
  /** Query summary list of all registered connectors */
  list(): Promise<ConnectorSummary[]>;
  /** Retrieve detailed configuration and tool inventory for a connector */
  get(connectorId: string): Promise<ConnectorDetail>;
  /** Query live execution status (running, pending auth, stopped, etc.) */
  status(connectorId: string): Promise<ConnectorStatusView>;
  /** Execute connectivity probe and ping test against connector */
  test(connectorId: string): Promise<ConnectorProbeResult>;

  // 2. OAuth authorization workflow
  /** Check OAuth authorization status for a connector */
  authStatus(connectorId: string): Promise<OAuthStatusView>;
  /** Initiate OAuth authorization flow, returning redirect URL and session ID */
  authStart(connectorId: string): Promise<OAuthStartResult>;
  /** Await completion of OAuth authorization flow with optional timeout */
  waitForAuth(connectorId: string, options?: { timeoutMs?: number }): Promise<WaitForAuthOutcome>;
  /** Clear OAuth credentials and revoke authorization state */
  logout(connectorId: string): Promise<void>;

  // 3. Tool dynamic proxy invocation
  /** Dynamically invoke an MCP tool exposed by the specified connector */
  call(connectorId: string, tool: string, args?: unknown): Promise<ConnectorCallResult>;

  // 4. Dynamic connector registration and credential management
  /** Dynamically register a custom connector definition */
  register(registration: ConnectorRegistration): Promise<ConnectorDetail>;
  /** Inspect required credential schema and current configuration status */
  credentials(connectorId: string): Promise<ConnectorCredential>;
  /** Submit or update secret credentials (such as API keys or tokens) */
  setCredentials(connectorId: string, values: Record<string, string>): Promise<ConnectorCredential>;
  /** Clear saved credentials (clears all when keys parameter is omitted) */
  clearCredentials(connectorId: string, keys?: string[]): Promise<ConnectorCredential>;
}
```

##### Field rename: `auth_mode` → `auth_transport` (since `fp-17`)

Since `fp-17` the connector summary's `auth_mode` is renamed **`auth_transport`**, with the same `none` / `oauth` values. The old field is **gone**, with no transitional dual write: the fingerprint is compared for strict equality at handshake, so a client or host left on `fp-16` fails to connect — both sides must upgrade together.

The rename resolves semantic ambiguity in the legacy field: it was derived strictly from transport topology — every URL-based connector reported `oauth` regardless of whether it actually required an API key or platform-brokered credentials. **Caller workflows are governed by two distinct fields instead**:

- `credential.mode`: the authentication the connector actually needs (the marketplace declaration: `token` / `oauth` / `none`);
- `status`: whether an authorization is genuinely outstanding (`authorization_required` is the actionable signal).

```ts
export interface ConnectorAuthState {
  /** Underlying transport topology type (fp-17 rename: none | oauth) */
  auth_transport: "none" | "oauth";
  /** Runtime operational status (authorization_required is the actionable signal) */
  status: "ready" | "disabled" | "authorization_required" | "error" | "stopped";
  /** Required credential mode declared by the marketplace (token | oauth | none) */
  credential: { mode: "token" | "oauth" | "none" };
}
```

Upgrading from `fp-16`: change `summary.auth_mode` to `summary.auth_transport` (display only), and decide whether to offer an authorization entry point from `status` instead. Complete connector credential forms and OAuth workflows are documented in [TypeScript SDK Examples](/en-US/docs/examples-sdk) §2.5 and §2.7.

#### `store` — Marketplace comprehensive lifecycle

```ts
export type StoreItemKind = "agent" | "team" | "skill" | "connector";

export interface StoreItem {
  /** Global unique marketplace entry identifier */
  entry_name: string;
  /** Resource kind (agent / team / skill / connector) */
  kind: StoreItemKind;
  /** Display title */
  name: string;
  /** Detailed capability description */
  description: string;
  /** Unique origin marketplace ID */
  marketplace_id: string;
  /** Installed semantic version string (null when not installed) */
  installed_version: string | null;
  /** Remote latest available semantic version */
  latest_version: string;
  /** Whether the item is installed locally */
  installed: boolean;
  /** Whether an upgrade version is available */
  update_available: boolean;
  /** Quick prompt suggestions (from quickPrompts for experts/teams, examples for skills/connectors) */
  quick_prompts?: Array<{ zh?: string; en?: string }>;
}

export interface StoreOperationOutcome {
  /** Whether the operation completed successfully */
  ok: boolean;
  /** Number of modified entries affected by operation */
  installedCount?: number;
  /** Diagnostic warnings emitted during installation or removal */
  warnings: string[];
}

export interface StoreSubclient {
  // 1. Unified catalog discovery
  /** Retrieve all marketplace items (executes full projection per call) */
  list(): Promise<StoreItem[]>;
  /** Fetch all marketplace items along with background market readiness flag */
  listStatus(): Promise<{ items: StoreItem[]; marketsPending: boolean }>;
  /** Search marketplace entries with multi-term AND matching and kind filtering */
  search(query: string, filter?: { kind?: StoreItemKind }): Promise<StoreItem[]>;
  /** Search entries returning field matches, language, and highlight ranges (pass items for zero-I/O) */
  searchWithHits(
    query: string,
    options?: { kind?: StoreItemKind; items?: StoreItem[]; installedOnly?: boolean; lang?: "zh" | "en" },
  ): Promise<StoreMatch[]>;
  /** Search restricted strictly to installed marketplace entries */
  searchInstalled(
    query: string,
    options?: { kind?: StoreItemKind; items?: StoreItem[]; lang?: "zh" | "en" },
  ): Promise<StoreItem[]>;
  /** Query list of all currently installed marketplace entries */
  installed(): Promise<StoreItem[]>;

  // 2. State-machine installation and update tracking
  /** Install specified marketplace entry with optional readiness timeout */
  install(item: StoreItem, options?: { waitForReady?: boolean; timeoutMs?: number }): Promise<StoreOperationOutcome>;
  /** Update installed entry to targeted version */
  update(item: StoreItem, options?: { waitForReady?: boolean; timeoutMs?: number }): Promise<StoreOperationOutcome>;
  /** Check if remote updates are available for any installed entries */
  checkUpdates(): Promise<StoreItem[]>;
  /** Get update status hint for an entry ("none" | "update" | "unknown") */
  updateHint(item: StoreItem): "none" | "update" | "unknown";

  // 3. Toggle activation and complete uninstallation
  /** Toggle enabled/disabled status of an installed entry */
  setEnabled(item: StoreItem, enabled: boolean): Promise<StoreOperationOutcome>;
  /** Completely uninstall specified entry and purge local data */
  uninstall(item: StoreItem): Promise<StoreOperationOutcome>;
}
```

```ts
export type StoreSearchField = "name" | "tags" | "category" | "profession" | "description";

export interface StoreFieldHit {
  /** Target matched field identifier */
  field: StoreSearchField;
  /** Language of matched token ("zh" or "en") */
  lang?: "zh" | "en";
  /** Half-open character offset ranges [start, end) on source string (pre-sorted and merged) */
  ranges: Array<[number, number]>;
}

export interface StoreMatch {
  /** Matched marketplace entry */
  item: StoreItem;
  /** Hit ranges grouped by searchable field */
  hits: StoreFieldHit[];
  /** When true, match occurred in alternate language field and is absent from current display text */
  offLanguage: boolean;
}
```

Search semantics and fetching contract (`store` sub-client):

| Dimension | Contract guarantees and constraints |
| --- | --- |
| **Matching** | **Multi-term AND matching**: The query is split on whitespace; every term must appear in some searchable field (AND, not necessarily the same field), case-insensitively, with no tokenizer. Results are ordered in three relevance tiers: `name` > `tags/category/profession` > `description`, keeping original catalogue order within each tier. `examples_*` and `quick_prompts` do not participate in matching. |
| **Highlight ranges** | `searchWithHits` returns `ranges` as half-open `[start, end)` offsets on the original string, pre-sorted and merged; offsets directly index the un-folded source text. If `offLanguage: true`, the term was matched in the other language's field and does not exist in the current rendered text — do not slice or highlight. |
| **Readiness** | `listStatus().marketsPending: true` indicates builtin markets are still registering asynchronously in the background and the catalogue may be incomplete. Searches issued immediately after startup must check this flag (an empty result does not imply no match exists); `list()` does not return this status flag. |
| **Fetching cost** | Passing `options.items` (from `listStatus()` or a prior search result) skips IPC `store/list` calls, performing local in-memory filtering (**zero I/O**). When omitted, every invocation triggers a full catalogue projection (reading manifests from disk plus two database queries). Results are not statically cached by the client (`installed` and `update_available` reflect live installation state). |
| **Prompt hints** | `quick_prompts` for skill and connector entries originates from the marketplace index row (`examples_zh` / `examples_en`, as these entries lack `plugin.json`); for experts and teams it comes from `quickPrompts` in `plugin.json`. When undeclared, it defaults to an empty array `[]`, and the caller should skip rendering hint lines. |
| **Anti-patterns** | ❌ **Do not invoke `search()` without passing `items` inside high-frequency events (e.g. `input`)**: Each keystroke triggers full disk reads and DB queries; pass a pre-fetched array to degrade matching to pure in-memory filtering.<br>❌ **Do not infer an empty catalogue solely from `search()` returning empty arrays**: Always verify the `marketsPending` flag during startup.<br>❌ **Do not apply `ranges` across different fields**: Offset ranges strictly bind to the string identified by `field`; applying them to other strings causes slice misalignment or corruption. |

#### `conversations` — Conversation creation, model options, and interaction

```ts
export interface ConversationCreateInput {
  /** Initial conversation name or title */
  name: string;
  /** Bound expert or team identifier (optional) */
  expertId?: string;
  /** Explicit model override preference (optional) */
  model?: string;
}

export interface ConversationView {
  /** Unique conversation identifier (UUID) */
  conversation_id: string;
  /** Display title */
  name: string;
  /** Whether the conversation is currently generating or executing turns */
  is_processing: boolean;
  /** Unix timestamp in milliseconds when conversation was created */
  created_at: number;
  /** Unix timestamp in milliseconds of most recent turn activity */
  updated_at: number;
}

export interface ConversationUpdateInput {
  /** Updated title (optional) */
  name?: string;
  /** Updated model configuration parameters (optional) */
  model?: string;
}

export interface ConversationSendOptions {
  /** Dynamic skill or agent mentions injected into the current turn */
  mentions?: Array<{ kind: "skill" | "agent"; id: string }>;
  /** Absolute workspace filesystem file paths attached to turn */
  attachments?: string[];
}

export interface ConversationSendReceipt {
  /** Whether message turn was committed to persistent queue */
  accepted: boolean;
  /** Monotonic sequence number allocated by server */
  sequence: number;
}

export interface ConversationsSubclient {
  // 1. Conversation lifecycle
  /** Create a new interactive conversation and initialize its context */
  create(input: ConversationCreateInput): Promise<ConversationView>;
  /** Retrieve current view snapshot for a conversation (model options and state) */
  get(conversationId: string): Promise<ConversationView>;
  /** List recent conversations (supports optional pagination limit) */
  list(limit?: number): Promise<ConversationView[]>;
  /** Update conversation metadata (e.g. title or associated model options) */
  update(conversationId: string, input: ConversationUpdateInput): Promise<ConversationView>;
  /** Soft-delete a specified conversation */
  delete(conversationId: string): Promise<{ conversation_id: string; deleted: boolean }>;

  // 2. Turn execution and messaging
  /** Fetch paginated historical message turns for a conversation */
  messages(query: ConversationMessagesQuery): Promise<ConversationMessagesPage>;
  /** Send user message turn and trigger model inference with idempotency protection */
  send(
    conversationId: string,
    content: string,
    idempotencyKey: string,
    options?: ConversationSendOptions,
  ): Promise<ConversationSendReceipt>;
  /** Abort and cancel ongoing streaming inference generation for a conversation */
  cancel(conversationId: string): Promise<ConversationView>;

  // 3. Streaming subscriptions and model metadata
  /** Open async iterator subscription over conversation event stream */
  follow(conversationId: string): Promise<ConversationSubscription>;
  /** Subscribe to event notifications via callback, returning unsubscribe closure */
  subscribe(conversationId: string, onEvent: (event: ConversationEvent) => void): () => void;
  /** Query available model parameter options and defaults for current conversation */
  modelOptions(): Promise<ConversationModelOptions>;
}
```

#### `runs` — Standalone task execution, plans, and approvals

```ts
export interface AgentRunInput {
  /** Target expert identifier */
  agentId: string;
  /** Directive goal describing the desired deliverable */
  goal: string;
  /** Bound secure workspace IDs (optional) */
  workspaces?: string[];
}

export interface TeamRunInput {
  /** Target collaborative team identifier */
  teamId: string;
  /** Directive goal describing collaborative team objective */
  goal: string;
  /** Bound secure workspace IDs (optional) */
  workspaces?: string[];
}

export interface RunReceipt {
  /** Unique task run execution identifier (UUID) */
  run_id: string;
  /** Initial task state (queued or running) */
  status: "queued" | "running";
}

export interface RunView {
  /** Unique task run execution identifier (UUID) */
  run_id: string;
  /** Current execution state */
  status: "queued" | "running" | "waiting_input" | "succeeded" | "failed" | "cancelled";
  /** Diagnostic error explanation on failure */
  error?: string;
}

export interface RunResult {
  /** Terminal execution state */
  status: "succeeded" | "failed" | "cancelled";
  /** Output outcome and deliverable payload */
  output?: unknown;
}

export interface RunsSubclient {
  // 1. Trigger batch tasks
  /** Initiate standalone batch task execution with single agent expert */
  agent(input: AgentRunInput): Promise<RunReceipt>;
  /** Initiate collaborative multi-agent execution with expert team */
  team(input: TeamRunInput): Promise<TeamRunReceipt>;

  // 2. Execution monitoring and plans
  /** Query current state snapshot and status metadata for a run */
  get(runId: string): Promise<RunView>;
  /** Retrieve decomposed execution plan and dependency topology for a run */
  plan(runId: string): Promise<RunPlan>;
  /** Retrieve final deliverables and output outcome for completed run */
  result(runId: string): Promise<RunResult>;
  /** Query timeline sequence of execution events emitted during run */
  events(query: RunEventsQuery): Promise<RunEvent[]>;

  // 3. Task intervention, approvals, and streaming
  /** Cancel and terminate ongoing task execution run */
  cancel(input: CancelRunInput): Promise<RunView>;
  /** Dynamically steer ongoing execution (inject context or redirect workflow) */
  steer(input: SteerRunInput): Promise<RunView>;
  /** Submit operator decision for pending approvals (tool call or sensitive action) */
  answerDecision(input: AnswerDecisionInput): Promise<RunView>;
  /** Open real-time streaming subscription to run execution events */
  follow(runId: string): Promise<EventSubscription>;
}
```

#### `workspaces` — Local workspace registration and management

```ts
export interface WorkspaceView {
  /** Assigned workspace identifier (UUID) */
  workspace_id: string;
  /** Canonicalized absolute local filesystem path */
  path: string;
  /** Unix timestamp in milliseconds when workspace was registered */
  created_at: number;
}

export interface WorkspaceRevokeResult {
  /** Revoked workspace identifier */
  workspace_id: string;
  /** Whether revocation completed successfully */
  revoked: boolean;
}

export interface WorkspacesSubclient {
  // 1. Query registered workspaces
  /** Query all registered secure workspace views on the host */
  list(): Promise<WorkspaceView[]>;

  // 2. Register and canonicalize path as a secure workspace
  /** Register and canonicalize a local filesystem path as a managed workspace */
  create(path: string): Promise<WorkspaceView>;

  // 3. Revoke workspace (soft delete reference without wiping disk content)
  /** Revoke workspace registration (soft delete reference without removing files) */
  revoke(workspaceId: string): Promise<WorkspaceRevokeResult>;
}
```

#### `models` — Available model metadata discovery

```ts
export interface ModelSummary {
  /** Global model identifier string (e.g. gpt-4o, claude-3-5-sonnet) */
  id: string;
  /** Display title */
  name: string;
  /** Underlying provider name */
  provider: string;
  /** Maximum context window token budget */
  context_window?: number;
}

export interface ModelsSubclient {
  /** Query all configured models available for invocation along with token pricing parameters */
  list(): Promise<ModelSummary[]>;
}
```

---

#### Display fields on application entities (`fp-18`)

Starting in `fp-18`, entity summaries returned by the `agents`, `teams`, `skills`, and `connectors` catalog endpoints uniformly include the **same four optional localized display fields**. The host merges these fields at import time from `plugin.json` and market index rows per locale and persists them into snapshots, enabling callers to render bilingual cards without reading market source files.

```ts
export interface LocalizedText {
  /** English copy (null or undefined when undeclared) */
  en?: string | null;
  /** Chinese copy (null or undefined when undeclared) */
  zh?: string | null;
}

export type LocalizedLang = "zh" | "en";

/** Optional localized display fields extended across all four entity summaries */
export interface LocalizedDisplayFields {
  /** Entity display name (falls back to name when absent; connector name must not render directly) */
  display_name?: LocalizedText | null;
  /** Full descriptive long text */
  display_description?: LocalizedText | null;
  /** Bilingual tags paired by array index */
  tags?: LocalizedText[] | null;
  /** Prompt examples for end-user interaction */
  quick_prompts?: LocalizedText[];
}
```

| Field | Type | Semantic contract |
| --- | --- | --- |
| `display_name?` | `LocalizedText` | Display name. Fall back to `name` when absent; a connector's `name` is an internal runtime identifier (e.g. `fenbi_mcp`) and must not be rendered directly as a UI title |
| `display_description?` | `LocalizedText` | Display description (full descriptive text) |
| `tags[]` | `LocalizedText[]` | Display tags (zh/en paired by array index) |
| `quick_prompts[]` | `LocalizedText[]` | Prompt examples (recommended user query samples) |

Field consumption contract and boundaries:

1. **Optional fields with no implicit defaults**: `display_*` fields can be `null` or omitted, and array fields may be empty. Callers must handle fallbacks explicitly to the single-language field. The protocol package exports utility functions for this purpose:

   ```ts
   import { pickLocalized, pickLocalizedList } from "@flowy-agent-store/protocol";

   // Single-field resolution (active locale -> alternate locale -> ""), falling back to name
   const title = pickLocalized(item.display_name, "en") || item.name;

   // List field batch resolution, dropping empty results
   const prompts = pickLocalizedList(item.quick_prompts, "en");
   ```

2. **Independent locale resolution**: `display_name.zh` and `display_name.en` resolve independently. The presence of one language does not imply the presence of the other (e.g. only 15 of the skill market's 268 entries declare a Chinese name). UI rendering must traverse a language priority fallback chain.
3. **Existing snapshots omit new fields**: Entries installed prior to `fp-18` do not automatically receive display fields upon host upgrade. Callers must run `store.updateEntry` or reinstall the entry to populate updated snapshots. Always handle these fields as optional in business logic.
4. **Display metadata only**: Display fields are not indexed for catalogue search and do not alter runtime identities such as `connector__<name>__<tool>`. `get` and `list` methods across all subclients return identical display metadata.

---

#### Skill-to-connector dependencies (`fp-21`)

Starting in `fp-21`, `StoreItem` gains the optional `required_connectors?: string[]`: the values are connector **`entry_name`s** (not MCP server names — they can differ; the entry `fenbi-baokao-decision` installs a server called `fenbi_mcp`). The field appears only on skills bundled inside a connector package: they stay visible and searchable but are **not installable on their own**. The host sets `blocked_reason` pointing at the owning connector; installing that connector ships the skill, while installing the skill alone would duplicate its name. An absent field means no dependency.

```ts
/** Resolve the connector entries an item declares (exact entry_name match, cross-market). */
dependencies(item: StoreItem, items?: StoreItem[]): Promise<StoreItem[]>
```

- Pass `items` to reuse one `store.list()` result instead of issuing a request per item. Declarations the catalogue cannot resolve (connector market not synced yet) are skipped rather than thrown.
- `store.install()` throws `StoreError("item_blocked", reason)` for an item with `blocked_reason` and **sends no request**; route the user to install the connector returned by `dependencies()`.

#### Market index sources and entry download fields (`fp-20`)

Starting in `fp-20`, the `index` marketplace source kind is supported: the market manifest is an `index.json` (`schema_version: 2`), `store.list()` reads only the index, and an entry's archive is downloaded from its absolute `download` URL only when it is actually installed or updated. `StoreItem` gains the optional fields `icon_url` (absolute market icon; `avatar_url` prefers it), `download_size`, `sha256`, `available`, `unavailable_reason`, and `default_init_prompt`. Older hosts omit them; clients must treat `available ?? true`.

#### Per-entity icon references inside an export pack (`fp-19`)

Starting in `fp-19` (`pack_format 4`), the `ExpertPack` returned by `agents.export()` / `teams.export()` names an **icon relative path** for each referenced skill and connector. The pack payload carries **path strings only**; raw binary bytes remain accessible through the two existing offline read interfaces, adhering to the same resource resolution contract as `pack.avatar` and `assets`.

```ts
export interface ExpertSkillRef {
  name: string;
  id: string;
  /** Skill-directory-relative path (e.g. "assets/icon.png"); key is absent when no icon is declared */
  icon?: string | null;
}

export interface ExpertConnectorRef {
  id: string;
  name: string;
  enabled: boolean;
  /** Snapshot-relative path (e.g. "avatars/connectors/github.svg"); must be listed in pack assets */
  icon?: string | null;
  /**
   * Localized display tags (since `pack_format 5`). Same shape as the pack's
   * top-level `tags`; the value comes from the connector component's own
   * declaration, and is `null` when there is none.
   */
  tags?: LocalizedText[] | null;
  /** Raw category reference (since `pack_format 5`); resolve via `store.categories()`, never guessed here */
  category_id?: string | null;
}
```

| Field | Coordinate system | Binary read interface |
| --- | --- | --- |
| `skills[].icon` | **Skill-directory relative** (the same addressing frame as `SKILL.md`) | `harness.skills.readFile(skillId, icon)` |
| `connectors[].icon` | **Immutable snapshot root relative** | `harness.readImportAsset(pack.provenance.snapshot_id, icon)` |
| `avatar?` / `assets[]` (since `fp-14`) | Immutable snapshot root relative | same as above |

Consumption contract and boundary guarantees:

1. **Immutable snapshot install-time persistence (Immutability Invariant)**: In static market sources, `icons/<entry>.<ext>` files reside as sibling paths outside the entry directory, preventing direct transfer into snapshots during subtree copies. The host persists the market icon into the immutable snapshot during installation and stamps the normalized path into component metadata; exports subsequently read directly from the snapshot, ensuring byte-identical hashes across multiple exports. **The author's explicit `plugin.json.avatar` declaration always takes precedence; market icons only fill missing entries and never overwrite existing declarations.**
2. **Zero-overhead SDK materialization**: The `materializePack` method transparently handles both addressing frames — skill icons are written to `<dir>/skills/<name>/assets/icon.*`, while connector icons are written to `<dir>/avatars/connectors/…` (and automatically registered in `ExportResult.writtenAssets`). Callers require no custom asset-writing logic.
3. **Reachability scope boundary for `connectors[].icon`**: This field is present only when the connector itself declares an independent icon (under current market schemas, single-connector entries). Connectors declared within a team package via `mcpServers` lack an independent icon physical source, and their `icon` field is **permanently absent**. The host does not broadcast team-level package icons to internal connectors to prevent ambiguous visual asset ownership; consumers must handle absence as expected behavior and fall back to default placeholders.
4. **Distinction between field absence and null values (Field Absence vs null)**: An absent key indicates "no icon configured for this entry", maintaining clear distinction from format-level feature omission; export packages with `pack_format < 4` never contain these keys. Historical installed snapshots are not retroactively populated; callers must execute `store.updateEntry` or reinstall the entry to generate updated snapshots containing icon references.


These methods are available as well, outside the subclients above:

| Method | Purpose |
| --- | --- |
| `store.avatarUrl(item)` | Resolves an entry's icon fields into a renderable URL; `null` when there is none |
| `skills.readFileWithType(skillId, path)` | Reads a file inside a skill and returns its MIME type and encoding |
| `marketplaces.setAutoUpdate(id, enabled)` | Toggles automatic refresh for a marketplace |
| `marketplaces.importEntry(id, entryName)` | Imports a marketplace entry into a local snapshot without installing it |
| `runImport(input)` | Runs one import from a directory or archive and returns the report |
| `models.list()` | Always empty in this host: model registration belongs to the application |
| `listImports()` / `getImport(snapshotId)` | List imported snapshots, or read one import's detail |
| `getInstallStatus(...)` | Read the progress and result of one install |
### 3.4 Reading installed resources in place (`store.resources`)

`exportAgent` / `exportTeam` exist to **move assets elsewhere** (they re-fetch bytes and write them into a target directory). A caller that runs its own agent and consumes assets on the same machine can read them in place instead, with no second copy:

```ts
const manifest = await harness.store.resources(snapshotId);
// manifest.root — the one absolute path: the immutable snapshot directory
// manifest.skills[] / personas[] / assets[] / connectors[] — every other path is POSIX-relative to root
```

- Check `handshake.capabilities.resources` first; `install()` / `update()` replies also carry `resources` (best effort — an unreadable manifest never fails the install).
- The manifest describes the **installed** view only: after uninstall the call answers `not_found`; `content_digest` tells you whether a cached manifest is stale; `assets_truncated` is `true` when the asset inventory hit its ceiling.
- Paths are **locators**, not a new file read face: `skill/files` / `import/asset` remain the path-checked readers, and `root` is not writable.
- Call connectors through `connectors[].id` (the id `connector/call` takes); `mcp_server_id` is only the host's MCP row id and is never used for calls.

When you want a **usable local directory** without duplicating bytes, use the SDK's `materializeInstalled`: it mirrors the manifest's skills / personas / assets into a target directory with hard links (copying per file when linking fails) and reports `linked` / `copied`. Pass `{ link: false }` to force copies. Hard links do not hurt later portability — `cp -r`, zip and container builds all materialize the bytes; only an in-place edit writes back into the snapshot.

```ts
const result = await materializeInstalled(harness, snapshotId, "./expert");
// result.dir / result.linked / result.copied / result.assets_truncated
```

---
## 4. @flowy-agent-store/sdk — Node host orchestration

### 4.1 launchHarness integration entrypoint

`launchHarness` starts a host and completes the protocol handshake. It uses the `memory` transport by default, calling host methods in process without binding a port; with `transport: "ws"` it binds a loopback address and serves a WebSocket connection:

```ts
export interface HarnessOptions extends HostOptions {
  /** Client identity declaration (name, version) */
  client: ClientInfo;
  /** Capability set declarations (events, approvals, team_runtime) */
  capabilities?: ClientCapabilities;
  /** Authentication credentials passed to the underlying WebSocket transport */
  token?: string;
  /** Default RPC request timeout budget in milliseconds (defaults to 30,000) */
  requestTimeoutMs?: number;
}

export interface Harness extends AppServerClient {
  /** Host state, address, and lifecycle */
  readonly host: HostHandle;
  /** Base URL for asset routes, used to resolve relative paths */
  readonly serverRootUrl: string;
  /** Handshake receipt captured at connect time, including the protocol fingerprint */
  readonly handshake: InitializeResult;
  /** Closes the connection, stops the host, and removes an auto-created data dir */
  close(): Promise<void>;
}
```

Configuration field contract:

| Option | Default | Behavior |
| --- | --- | --- |
| `client` | Required | Client name and version, reported during the handshake |
| `capabilities` | `{}` | Client capability declarations |
| `token` | Omitted | Authentication token, used by the `ws` transport only |
| `requestTimeoutMs` | `30000` | Per-request RPC timeout budget in milliseconds |
| `transport` | `"memory"` | `memory` calls host methods in process; `ws` binds a loopback port |
| `host`, `port` | `127.0.0.1`, `0` | `ws` only: bind address and port; 0 lets the system assign one |
| `dataDir` | Temporary directory | Data directory; created when omitted and removed by `close()` |
| `mcpServers` | `{}` | Connectors registered at startup, either `command` or `url` shaped |
| `configPath` | `<dataDir>/config.toml` | Config file path; values there rank below explicit options |

`Harness` instance members:

| Member property | Type contract | Core purpose |
| --- | --- | --- |
| Domain subclients | `AppServerClient` subclients | Dispatch typed operations via `harness.<subclient>` |
| `host` | `HostHandle` | Host `url`, `port`, `dataDir`, and `closed` |
| `serverRootUrl` | `string` | Base URL for asset routes |
| `handshake` | `InitializeResult` | Verified protocol fingerprint and server capabilities |
| `close()` | `() => Promise<void>` | Closes the connection, stops the host, removes an auto-created directory |

### 4.2 Launch primitives and options

| Exported primitive | Signature and operational role |
| --- | --- |
| `startHost(options)` | Starts the host and returns a `HostHandle` without a client connection |
| `launchHarness(options)` | Starts the host and returns a connected `AppServerClient` |
| `assertProtocolCompatible(version)` | Verifies protocol fingerprint equality and throws on mismatch |

```ts
export interface HostOptions {
  /** Data directory owned by the host; created as a temp dir when omitted */
  dataDir?: string;
  /** memory: call host methods in process; ws: bind a loopback port */
  transport?: "memory" | "ws";
  /** Bind address, `ws` only; loopback addresses only */
  host?: string;
  /** Bind port, `ws` only; 0 lets the system assign one */
  port?: number;
  /** MCP connectors registered at startup */
  mcpServers?: Record<string, HostMcpServer>;
  /** Config file path; defaults to `<dataDir>/config.toml` */
  configPath?: string;
}

export interface HostHandle {
  readonly transport: "memory" | "ws";
  readonly url?: string;
  readonly host?: string;
  readonly port?: number;
  readonly dataDir: string;
  readonly ownsDataDir: boolean;
  readonly protocolVersion: string;
  readonly closed: Promise<void>;
  close(): Promise<void>;
}
```


`@flowy-agent-store/sdk` also exports `MemoryTransport`, which lets a caller take over method dispatch in process; it shares the same pass-through semantics as `startHost({ transport: "memory" })`. Three transports are available: `WebSocketTransport`, `HttpTransport`, and `MemoryTransport`.
### 4.3 Data directories and transport choice

The host offers two transports, chosen by use case:

1. `memory` (default): calls the host method table in process, binds no port, suited to tests and in-process integration;
2. `ws`: binds a loopback address and serves a WebSocket connection, suited to external consumers and wire-level tests.

The `ws` transport accepts loopback addresses only and refuses any other host. When `dataDir` is omitted a temporary directory is created and removed by `close()`; an explicit directory persists and can be shared across processes.

```ts
/** Starts the host and returns a handle without a client connection */
export function startHost(options?: HostOptions): Promise<HostHandle>;

/** Starts the host and returns a connected client */
export function launchHarness(options: HarnessOptions): Promise<Harness>;
```

Lifecycle patterns for starting and releasing a host are documented in [TypeScript SDK Examples](/en-US/docs/examples-sdk) §1 and §4.2.1.

### 4.4 Export helper utilities

The SDK provides higher-level utilities to materialize expert and team configurations directly to local disk:

```ts
/** Deconstructs and materializes specified expert and bound skills to local disk */
export function exportAgent(
  client: AppServerClient,
  agentId: string,
  destDir: string,
  options?: ExportOptions,
): Promise<ExportResult>;

/** Materializes team topology, member personas, and all skills to local disk */
export function exportTeam(
  client: AppServerClient,
  teamId: string,
  destDir: string,
  teamVersion?: string,
  options?: ExportOptions,
): Promise<ExportResult>;

/** Materializes an in-memory ExpertPack contract object into a standard directory tree */
export function materializePack(
  client: AppServerClient,
  pack: ExpertPack,
  destDir: string,
  options?: MaterializeOptions,
): Promise<ExportResult>;

export interface MaterializeOptions {
  /**
   * In-place update: write the whole pack into a sibling staging directory,
   * then swap it into the target. Files the new pack no longer has are
   * removed, and a failed write leaves the previous export untouched.
   * Only an empty directory or a previous export root (top-level
   * expert-pack.json) may be replaced.
   */
  replaceExisting?: boolean;
}

export interface ExportOptions extends MaterializeOptions {
  /**
   * Align the installed entry with the version its market advertises before
   * exporting: find the installed item by marketplaceId + entryName; when
   * update_available, run store.update() (the new snapshot installs before
   * the old one is released), then fetch and export the pack.
   * Never installs a missing entry; never overrides a same-version content
   * change (the market must bump version).
   */
  syncToMarketVersion?: {
    marketplaceId: string;
    entryName: string;
  };
}

export interface ExportResult {
  /** Absolute target filesystem path where assets were materialized */
  dir: string;
  /** List of skill names successfully written to disk */
  writtenSkills: string[];
  /** Declared skill dependencies unresolvable in the current host environment */
  danglingSkills: Array<{ id: string; error?: string }>;
  /** Relative file paths of plugin-level assets successfully written to disk */
  writtenAssets: string[];
  /** Serialized standard ExpertPack specification object */
  pack: ExpertPack;
}
```

Complete export and materialization patterns are documented in [TypeScript SDK Examples](/en-US/docs/examples-sdk) §3.1.

Materialized assets adhere to the following standard directory tree layout:
- `expert-pack.json`: Complete serialized `ExpertPack` specification (including `pack_format`, metadata, and dependency lists);
- `persona.md`: Individual agent Prompt instructions (generated only when `kind === "agent"`);
- `members/<member.id>/persona.md`: Member-specific Persona instructions (generated only when `kind === "team"`);
- `skills/<name>/...`: Skill file trees, deduplicated by skill id at the top level.

#### Two sources of a team's skills

An expert team (`kind === "team"`) has **two distinct definition sources** for skills. The server maintains them separately, and the client unions and deduplicates them by ID (`id === name`) during `materializePack`:

| Source | Pack field | Materialized destination | Typical scenario |
| --- | --- | --- | --- |
| Package-level skills | `pack.skills` | Skills declared in the package manifest `plugin.json`, materialized into the host managed skills root at install time | **Most official teams declare skills exclusively here** |
| Member-level declarations | `pack.team.members[].skills` | Skill dependency lists in member Markdown frontmatter | Typically an empty array |

Traversing member declarations alone will result in missing skills: the official market package `stock-partner-team` declares three skills at the package level while none of its seven members declare explicit skills. Call `exportTeam` or `materializePack` to materialize the combined set rather than manually iterating members; the server does not implicitly propagate package-level skills to members to ensure runtime bindings remain authentic.

#### Exporting a team's skills in one call

```ts
export interface DanglingSkillRef {
  /** Identifier of missing skill dependency */
  id: string;
  /** Diagnostic error explanation (uninstalled or missing host capability) */
  error?: string;
}
```

`teamVersion` is the optional 4th argument of `exportTeam` (a version pin). `replaceExisting`
and `syncToMarketVersion` live on `ExportOptions` — see §4.4.

#### Switched the market source, but the export is still the old version?

**Yes — export reads the locally installed snapshot; the market source only changes the catalogue.**
Pointing the marketplace at the new `index.json` and refreshing does not replace
the installed expert/team. To export the new resources, update the installed entry first:

```ts
// Recommended: align the installed entry with the market's advertised version before exporting
const result = await exportTeam(client, "wb-stock-partner-team-team", "./exported-team", undefined, {
  replaceExisting: true,
  syncToMarketVersion: { marketplaceId: "experts", entryName: "stock-partner-team" },
});
```

`syncToMarketVersion` boundaries:

- entry **not installed** → refuses; it never installs;
- installed and already current → exports directly;
- installed with `update_available` → runs `store.update()` (new snapshot installs before the old one is released), then exports;
- the market changed content **without bumping `version`** → `update_available` is false and this option does nothing; the publisher must bump `version`, otherwise the immutable-snapshot digest conflict rejects the import (uninstall/reinstall does not help).

Team export and materialization workflows are documented in [TypeScript SDK Examples](/en-US/docs/examples-sdk) §3.1.

```text
./dist/stock-partner-team/
├── expert-pack.json                  # the live pack, byte for byte (with pack_format and provenance)
├── members/<member id>/persona.md     # member personas; a team has no top-level persona.md
├── skills/                           # the union of both sources, deduplicated
│   ├── westock-data/{SKILL.md, package.json, references/...}
│   ├── westock-tool/{SKILL.md, package.json, references/...}
│   └── md-to-html/{SKILL.md, shell.html, scripts/...}
├── avatars/team.png                  # plugin-level asset (exported since fp-14 / pack_format 2)
└── bin/init_task.py                  # package script; the host itself never executes it, bytes land 0644
```

#### Plugin-level assets (exported since `fp-14` / `pack_format 2`)

The directories beside `skills/` — `avatars/`, `bin/`, `scripts/` — are part of what a package ships, and many teams' own scripts assume the plugin root holds them (`md-to-html`'s `render.py` resolves `PLUGIN_ROOT/bin/init_task.py`). Since `fp-14` the `ExpertPack` carries:

- `pack.assets`: an asset list **by reference** (`path` / `kind: "avatar" | "script"` / `size` / sha256 `digest`), sorted by `path`. The bytes are not in the pack — fetch one with `client.readImportAsset(pack.provenance.snapshot_id, path)`; `materializePack` already does all of the writing for you.
- `pack.avatar`: the package avatar as a snapshot-relative path (e.g. `avatars/team.png`), present **only when that exact file is listed in `assets`**.
- `ExportResult.writtenAssets`: the snapshot-relative paths actually written.

Two architectural scope constraints: assets are **snapshot-scoped** — a member pack's `assets` is always empty; read the top-level pack. And `kind: "script"` is a **classification label rather than an execution permission** — the host does not directly execute plugin-level scripts; execution is mediated by the consumer, and operators can omit this class from exported packs via `[expert_export] scripts = false` in `config.toml`. When the host's `snapshot_assets` capability bit is false, `assets` remains an empty table (distinguishing unintegrated capability from absence of assets).

#### Categories and tags (exported since `fp-16` / `pack_format 3`)

Since `fp-16` an `ExpertPack` carries the market's display metadata, so a third-party runtime can restore the market's organization:

- `pack.tags`: localized tags (`{zh, en}` optional pairs, position-paired).
- `pack.category_id`: the raw category reference (e.g. `04-DataAI`). The pack carries **only the id**; resolving it to a display name requires an equivalent dictionary on the consumer's side (this host's dictionary comes from `store.categories()` and is not portable across hosts).

The scope is the **opposite of `assets`**: a category is a per-package declaration, so the top-level pack carries the team row's values and **every member pack carries its own** (`pack.team.members[].tags` / `.category_id`). An undeclared value is an absent field; no empty string or `null` placeholder is substituted. The catalog face and the export face read the same facts:

```ts
export interface ExpertAssetRef {
  /** Relative path of asset within package (e.g. avatars/team.png, bin/init_task.py) */
  path: string;
  /** Asset kind classification (avatar for UI rendering, script for execution) */
  kind: "avatar" | "script";
  /** File size in bytes */
  size: number;
  /** SHA-256 content verification digest */
  digest: string;
}

export interface ExpertPack {
  /** Package specification format version (currently 5) */
  pack_format: number;
  /** Exported entity type (agent | team) */
  kind: "agent" | "team";
  /** Localized bilingual tags */
  tags?: Array<{ zh?: string; en?: string }>;
  /** Category identifier (e.g. "04-DataAI", resolved via store.categories()) */
  category_id?: string | null;
  /** Static plugin-level asset manifests (requires snapshot_assets capability) */
  assets?: ExpertAssetRef[];
  /** Relative path to package avatar image */
  avatar?: string;
}
```

Category and tag inspection patterns are documented in [TypeScript SDK Examples](/en-US/docs/examples-sdk) §3.1.2.

#### Skill bytes only, without writing a directory

Beyond `exportTeam`, the public primitives are `skills.files(id)` and `skills.readFile(id, path)`. Both sit behind the host's `skill_files` capability bit:

```ts
/**
 * Streams raw binary bytes of a file inside a skill package (requires skill_files capability)
 * @param client Client instance
 * @param skillId Unique skill identifier
 * @param path POSIX-relative path within skill package (traversal-checked by server)
 * @returns Raw binary bytes of the file (Uint8Array)
 */
export function readSkillFile(
  client: AppServerClient,
  skillId: string,
  path: string,
): Promise<Uint8Array>;
```

In-memory skill byte retrieval patterns are documented in [TypeScript SDK Examples](/en-US/docs/examples-sdk) §3.2.

#### Prerequisites and pitfalls

1. **Identifier format**: `teamId` must be the component ID returned by `teams.list()` (such as `wb-<package>-team`), not the package name. For single expert agents, use `exportAgent`; the two entities use distinct interfaces.
2. **Complete prerequisites**: `exportTeam` requires all members to be installed and enabled; missing or disabled members return `agent_not_installed` or `agent_disabled` specifying the exact member to prevent incomplete exports.
3. **Dangling reference causes**: `danglingSkills` occurs when a skill is not installed locally or the host lacks the `skill_files` capability bit. An empty list confirms full offline readiness.
4. **Incremental write behavior**: Materialization writes incrementally without deleting existing files in the target directory. When upgrading versions, export to a new directory or clean the target folder first.
5. **Decoupled binary transfer**: `pack.skills` contains metadata references only; binaries are retrieved on demand via `skill/files` and `skill/file`. To relocate to another host, copy the entire materialized `skills/` directory.

#### Connector classification (since `fp-23` / `pack_format 5`)

From `pack_format 5`, each entry of `pack.connectors[]` also carries the classification the market declares, in the same shape as the pack's top-level `tags` / `category_id`:

- `connectors[].tags`: localized tags of that connector component; `null` when none were declared.
- `connectors[].category_id`: the raw category reference (e.g. `finance-tax`); resolving it likewise requires the consumer to hold an equivalent dictionary.

The scope is the **opposite of `pack.assets` and the same as the top-level `tags`**: a connector's classification is declared **per component**, not per snapshot — different connectors in one pack have their own categories. In packs older than `pack_format 5` these two keys are **absent** (not `null`, not an empty array); a consumer must not read that as "declared and empty".

The same classification is available on the catalog face: `ConnectorSummary` from `harness.connectors.list()` / `get()` carries `tags` and `category_id`, and `StoreItem` from `harness.store.list()` additionally carries a joined `category` object. Entity faces only ever expose `category_id`: to get a human-readable name, call `store.categories()` once and join locally. That endpoint returns the **market-declared dictionary** — including categories with zero entries — and an id the dictionary does not know stays as it is; the host never invents a name from an id.

---

## 5. Protocol communication and HTTP route binding

### 5.1 HTTP route mapping table (httpRouteTable)

Read-only queries and stateless writes can be invoked directly over HTTP without establishing a persistent socket. The route table is exported directly by the client:

```ts
export interface HttpRouteInfo {
  /** HTTP request verb (GET / POST / DELETE / PUT) */
  verb: "GET" | "POST" | "DELETE" | "PUT";
  /** Mapped relative HTTP URL path (e.g. /api/app-server/markets) */
  path: string;
  /** Corresponding protocol RPC method identifier */
  protocolMethod: string;
}

/** Exports the full mapping dictionary of methods available over HTTP */
export function httpRouteTable(): Record<string, HttpRouteInfo>;
```

HTTP modes, transport selection criteria, and direct HTTP invocation patterns are documented in [TypeScript SDK Examples](/en-US/docs/examples-sdk) §4.1.

- Public HTTP endpoints map **57 / 84** protocol methods;
- Stateful real-time streaming methods (such as `follow`) and privileged local administrative operations are excluded from HTTP bindings.

### 5.2 Approval decision CAS optimistic concurrency control

When an execution pauses awaiting user approval (`waiting_input`), callers submit decisions via `runs.answerDecision`:

```ts
export interface AnswerDecisionInput {
  /** Unique task run identifier (UUID) */
  runId: string;
  /** Step identifier that requested operator decision */
  stepId: string;
  /** Execution attempt identifier that requested decision */
  attemptId: string;
  /** Human or policy decision answer payload */
  answer: string;
  /** Run execution version token for CAS optimistic concurrency check */
  expectedExecutionVersion: number;
  /** Step version token for CAS validation */
  expectedStepVersion: number;
  /** Attempt version token for CAS validation */
  expectedAttemptVersion: number;
}
```

All three `expected*Version` tokens are strictly enforced. Version mismatches reject immediately with a `conflict` status. Decision approval belongs to the application above; the protocol only defines the three `expected*Version` guard fields.

---

## 6. Event streaming model and catch-up mechanism

### 6.1 Conversation event discriminated union (ConversationEventType)

Live conversation event streams deliver 9 discriminated union types:

| Event type | Operational trigger | Standard decoded kind |
| --- | --- | --- |
| `message.created` | New message committed to persistent database | `message.created` |
| `message.delta` | Streaming token delta emitted by model | `message.delta` |
| `message.thinking` | Streaming reasoning thought delta | `message.thinking` |
| `message.tips` | Runtime tips and warning advisories | `message.tips` |
| `message.tool` | Tool invocation lifecycle transitions | `message.tool` |
| `message.error` | Terminal turn error payload | `message.error` |
| `message.activity` | Interactive turn actions and completion marks | `message.activity` |
| `turn.status` | Execution turn state transition | `turn.status` |
| `context.usage` | Context token usage and billing statistics | `context.usage` |

### 6.2 sequence number semantics

- Every downstream event carries a connection-local strictly increasing integer `sequence`;
- When the client detects `currentSequence > lastSeenSequence + 1`, a network gap is identified, triggering catch-up logic;
- Client subscription instances automatically discard duplicated sequence numbers locally.

### 6.3 Disconnection detection and incremental catch-up strategies

| Subscription domain | Server signal | Catch-up mechanism | Client entrypoint |
| --- | --- | --- | --- |
| Conversation streams | `conversation/resync-required` | Refetches transcript messages to rebuild state | Subscribe via `follow()`, listen via `onBackfill` |
| Task runs | `run/resync-required` | Replays events from last contiguous cursor sequence | Handled automatically by `follow()`; manual replay via `client.runs.events({ afterSequence })` |

```ts
export interface ConversationSubscription {
  /** Register callback for real-time incremental turn events (text delta, thinking, tool calls) */
  onEvent(listener: (event: ConversationEvent) => void): () => void;
  /** Register callback invoked when reconnect backfill snapshot is fetched after gap detection */
  onBackfill(listener: (snapshot: ConversationMessagesPage) => void): () => void;
  /** Register callback for transport and streaming channel errors */
  onError(listener: (error: unknown) => void): () => void;
  /** Close subscription channel and release underlying listeners */
  close(): void;
}
```

Streaming subscriptions belong to the application above; this reference only defines protocol types such as `ConversationEventType` for reuse.

---

## 7. Production retry strategies and fault recovery

### 7.1 Exponential backoff retry (withRetry)

`@flowy-agent-store/client` includes a production-grade exponential backoff execution utility:

| Configuration option | Default value | Description |
| --- | --- | --- |
| `maxAttempts` | `3` | Maximum attempts including initial request |
| `baseDelayMs` | `500` | Initial backoff wait duration (milliseconds) |
| `maxDelayMs` | `8000` | Maximum cap for delay intervals (milliseconds) |
| `jitter` | `0.25` | Random jitter ratio to mitigate thundering herds |
| `onRetry` | Omitted | Interception callback before retries `({ attempt, delayMs, error })` |

```ts
export interface RetryOptions {
  /** Maximum attempt count including initial execution (defaults to 3) */
  maxAttempts?: number;
  /** Initial backoff delay duration in milliseconds (defaults to 500) */
  baseDelayMs?: number;
  /** Maximum cap for retry delay intervals in milliseconds (defaults to 8,000) */
  maxDelayMs?: number;
  /** Random jitter ratio between 0 and 1 (defaults to 0.25) */
  jitter?: number;
  /** Monitoring callback invoked prior to dispatching each retry attempt */
  onRetry?: (info: { attempt: number; delayMs: number; error: unknown }) => void;
}

/** Executes an async operation with exponential backoff and jittered retries */
export function withRetry<T>(fn: () => Promise<T>, options?: RetryOptions): Promise<T>;
```

Production error classification and retry workflows are documented in [TypeScript SDK Examples](/en-US/docs/examples-sdk) §4.3.

### 7.2 Idempotency guarantees and retry safety boundaries

- **Non-idempotent write boundaries**: Sending conversation prompts (`conversations.send`) requires an explicit UUID `idempotencyKey`; identical keys deduplicate safely without duplicate inference.
- **Mutex lock contention**: Distinct processes sharing a `dataDir` trigger immediate fast-fail lock rejections; do not blindly retry without directory isolation.
- **Permanent failure termination**: Non-retryable errors (`retryable: false`), such as policy rejections, version mismatches (`conflict`), and validation failures terminate immediately without burning retry budgets.

---

## 8. MCP connector declaration specification

Physical file locations for MCP connector definitions:

| Scenario | Physical configuration location |
| --- | --- |
| Marketplace connectors | `.codebuddy-connector/connectors.json` entry manifest |
| Plugin bundled MCP servers | `mcpServers` field within plugin manifest |

Sensitive parameters are mapped to `secret:<KEY>` references during ingestion, populated at runtime exclusively from secure storage. For full syntax, refer to [Plugins & Marketplace](/en-US/docs/plugins-market).

---

## 9. References and related documentation

- Integration recipes and practical code: [TypeScript SDK cookbook](/en-US/docs/examples-sdk).
- Host runtime configuration schema: [Configuration](/en-US/docs/configuration).
- Operating system and Node.js support: [Compatibility matrix](/en-US/docs/compatibility).
- Release notes and migration instructions: [Upgrade and migration guide](/en-US/docs/upgrade).
