# Changelog

This document chronologically records release notes for `@flowy-agent-store/*` packages and serves as the **authoritative public surface for breaking changes**.

For release metadata, distribution tags, and step-by-step migration procedures, refer to the [Upgrade and migration guide](/en-US/docs/upgrade).

## 1. Scope of this page

- **Coverage**: Covers packages published to npm, including `@flowy-agent-store/protocol`, `client`, `sdk`, and platform runtime packages `@flowy-agent-store/runtime-*`.
- **Unreleased Changes**: Features in development within the repository are cataloged in §4 below and §8 of the [Upgrade and migration guide](/en-US/docs/upgrade).
- **Factual Releases**: Documents released updates only; unreleased delivery roadmaps are excluded.
- **Compatibility Principles**: Breaking changes within the beta line ship under incremented prerelease numbers; see §1 of the [Upgrade and migration guide](/en-US/docs/upgrade).

## 2. Published releases (facts)

Retrieve registry metadata:

```bash
npm view @flowy-agent-store/sdk versions dist-tags time --json
```

```json
{
  "versions": ["0.1.0-beta.2", "0.1.0-beta.3", "0.1.0-beta.4", "0.1.0-beta.5", "0.1.0-beta.6", "0.1.0-beta.7", "0.1.0-beta.8", "0.1.0-beta.9", "0.1.0-beta.10", "0.1.0-beta.11", "0.1.0-beta.12", "0.1.0-beta.14", "0.1.0-beta.15", "0.1.0-beta.16", "0.1.0-beta.17", "0.1.0-beta.18", "0.1.0-beta.19", "0.1.0-beta.20", "0.1.0-beta.21", "0.1.0-beta.22", "0.1.0"],
  "dist-tags": { "beta": "0.1.0-beta.22", "latest": "0.1.0-beta.22" },
  "time": {
    "0.1.0": "2026-09-09T09:09:04.795Z",
    "0.1.0-beta.2": "2026-09-09T09:27:36.122Z",
    "0.1.0-beta.3": "2026-09-10T04:44:34.609Z",
    "0.1.0-beta.4": "2026-09-16T10:24:02.588Z",
    "0.1.0-beta.5": "2026-09-17T11:41:10.171Z",
    "0.1.0-beta.6": "2026-09-18T11:08:21.813Z",
    "0.1.0-beta.7": "2026-09-20T10:33:48.685Z",
    "0.1.0-beta.8": "2026-09-28T10:23:47.656Z",
    "0.1.0-beta.9": "2026-10-10T04:34:35.842Z",
    "0.1.0-beta.10": "2026-10-12T07:31:25.974Z",
    "0.1.0-beta.11": "2026-10-14T11:18:29.844Z",
    "0.1.0-beta.12": "2026-10-22T08:27:59.013Z",
    "0.1.0-beta.14": "2026-11-09T10:41:06.510Z",
    "0.1.0-beta.15": "2026-11-11T16:29:42.189Z",
    "0.1.0-beta.16": "2026-12-10T03:41:15.595Z",
    "0.1.0-beta.17": "2026-12-10T08:00:43.134Z",
    "0.1.0-beta.18": "2026-12-10T09:54:10.216Z",
    "0.1.0-beta.19": "2026-12-10T10:08:52.976Z",
    "0.1.0-beta.20": "2026-12-15T04:28:15.058Z",
    "0.1.0-beta.21": "2026-12-17T10:14:13.487Z",
    "0.1.0-beta.22": "2026-12-18T04:27:44.200Z"
  }
}
```

> **Correction (2026-10-14)**: the previous release rounded `0.1.0-beta.10`'s publish time to the whole minute `2026-10-12T07:30:00.000Z`; the registry's actual output is `2026-10-12T07:31:25.974Z`. This block, the matching row in the [Upgrade and migration guide](/en-US/docs/upgrade) §2, and heading §2.12 above are corrected against the registry: the publish date `2026-10-12` is unchanged and every other version's `time` matches the registry verbatim. The `versions` array is ordered oldest-first for readability; its members are the registry's.

| Version | Published (UTC) | Change type | Current dist-tag |
| --- | --- | --- | --- |
| `0.1.0-beta.22` | 2026-12-18 | Additive/Fix (export/import and HTTP route shapes aligned with the protocol; protocol fingerprint stays `fp-24`) | `beta`, `latest` |
| `0.1.0-beta.21` | 2026-12-17 | Refactor/Additive (protocol fingerprint stays `fp-24`) | — |
| `0.1.0-beta.20` | 2026-12-15 | Additive/Fix (protocol fingerprint stays `fp-24`) | — |
| `0.1.0-beta.19` | 2026-12-10 | Fix (protocol fingerprint stays `fp-24`) | — |
| `0.1.0-beta.18` | 2026-12-10 | Breaking (protocol fingerprint `fp-23` → `fp-24`, upgrade in lockstep) | — |
| `0.1.0-beta.17` | 2026-12-10 | Additive (protocol fingerprint stays `fp-23`) | — |
| `0.1.0-beta.16` | 2026-12-10 | Breaking (strict protocol equality: `fp-21` → `fp-23`, upgrade in lockstep) | — |
| `0.1.0-beta.15` | 2026-11-11 | Additive (wire fingerprint stays `fp-21`) | — |
| `0.1.0-beta.14` | 2026-11-09 | Breaking (strict protocol fingerprint `fp-18` → `fp-21`; upgrade mandatory) | — |
| `0.1.0-beta.12` | 2026-10-22 | Breaking (strict protocol fingerprint `fp-16` → `fp-18`; upgrade mandatory) | — |
| `0.1.0-beta.11` | 2026-10-14 | Breaking (strict protocol fingerprint `fp-14` → `fp-16`; upgrade mandatory) | — |
| `0.1.0-beta.10` | 2026-10-12 | Breaking (strict protocol fingerprint `fp-13` → `fp-14`) | — |
| `0.1.0-beta.9` | 2026-10-10 | Breaking (strict protocol fingerprint `fp-12` → `fp-13`) | — |
| `0.1.0-beta.8` | 2026-09-28 | Breaking (strict protocol fingerprint `fp-8` → `fp-12`) | — |
| `0.1.0-beta.7` | 2026-09-20 | Breaking (strict protocol fingerprint `fp-7` → `fp-8`) | — |
| `0.1.0-beta.6` | 2026-09-18 | Breaking (SDK entry rename + flattened return shape) | — |
| `0.1.0-beta.5` | 2026-09-17 | Breaking (strict protocol fingerprint `fp-1` → `fp-7`) | — |
| `0.1.0-beta.4` | 2026-09-16 | Breaking (strict protocol fingerprint + type narrowing) | — |
| `0.1.0-beta.3` | 2026-09-10 | Additive (non-breaking) | — |
| `0.1.0-beta.2` | 2026-09-09 | Additive (non-breaking) | — |
| `0.1.0` | 2026-09-09 | Initial release | none |

### 2.1 `0.1.0-beta.22` — 2026-12-18T04:27:44Z

> The protocol fingerprint stays `fp-24` and the wire method table is unchanged; this release fills in export, read-face, market and install state, and `beta` and `latest` both point at this version.

#### Added

- **Complete display and configuration fields on exported packs**: `agent/export` / `team/export` merge `display_name`, `display_description`, `description`, `profession`, `tags` and `category_id` from persona frontmatter and the market manifest; `model` reads `model` / `effort` / `max_turns`, `tool_policy` reads `tools` / `disallowed_tools`, `skills` filters by the persona frontmatter declaration, and `avatar` resolves the asset named by the member or plugin manifest. The team pack carries snapshot display fields and the team avatar at top level.
- **Export by team on `team/export`**: the WebSocket method and HTTP route accept `team_id` / `team_version` / `snapshot_id` and locate an installed team by id or name; a `team_version` mismatch returns `invalid_params`.
- **Partial uninstall**: `install/uninstall` accepts `component_ids`, removing only the requested components and keeping the remaining install row; it returns remaining component status and per-component outcomes, and deletes the install record only after the last component is gone.
- **Market removal keeps installs**: `market/remove` accepts `cascade: false`, removing only the market registration and returning a warning about kept installs; cascade removal no longer deletes skills still referenced by other installs.
- **Read faces completed**: `skill/get` returns `mode`, `invocation_policy` and `instructions_summary` (deriving manual/model from `disable-model-invocation`) and reports the real snapshot version; `skill/list` / `store/list` take skill and entry versions from the snapshot; `connector/register` accepts `description` and folds plain transport values into `credential_fields`.
- **Market entry fields**: manifests read `published_at` / `publishedAt` / `published_date` (`YYYY-MM-DD`); `store/list` items add `icon_url` and `published_at`, and compute `update_available` from the market version versus the installed snapshot version (previously always `false`).
- **Install/import state**: `import/run` supports `source_path` and `source_kind` and returns a full `ImportSummary` (with `components`, `component_count`, `content_digest`); `import/get` / `import/list` count components from the snapshot tree, including teams and connectors; `install/status` components carry `state: "not-installed"`.

#### Fixed

- **Disabled state reaches read faces**: `enabled` on `agent/list`, `connector/list` / `connector/get` / `connector/register` and `store/resources` now reflects the install row's disabled set instead of always being `true`.
- **Disable/enable outcome codes**: `install/disable` / `install/enable` return `disabled` / `enabled`; disabling a skill returns `action: "marked"`, `code: "skill_disable_flag_only"` rather than a uniform `marked`.
- **`store/categories` prefers declared dictionaries**: market-declared category dictionaries are registered before store-item placeholders, so a placeholder can no longer shadow a real category name.
- **`models/list` returns `{items: []}`**: matches the protocol `ModelList` shape instead of returning a bare array.
- **Skill and entry versions**: when an installed market entry's snapshot version is `0.0.0`, the version advertised by the market index is backfilled so `installed_version` and `update_available` are correct.

#### Breaking

- **`team/export` HTTP route moves**: from `GET /installs/:snapshot_id/team-export` to `GET /teams/:team_id/export` (query parameters `team_version` / `snapshot_id`). HTTP callers using the old path must update; the WebSocket `team/export` method still accepts the old `snapshot_id` parameter.
- **`import/run` response shape**: now returns a full `ImportSummary` with `components`, `component_count`, `content_digest` and the other summary fields; parameters add `source_path` / `source_kind` (the old `path` still works).
- **`models/list` response shape**: changes from `[]` to `{"items": []}`, matching the protocol `ModelList`.

### 2.2 `0.1.0-beta.21` — 2026-12-17T10:14:13Z

> The protocol fingerprint stays `fp-24`; this is an internal refactor and additive release with no wire-breaking changes, and `beta` and `latest` both point at this version.

#### Added

- **Completed `OAuthStartResult` fields**: `connector/auth/start` may return `authorization_url`, `redirect_uri`, `client_id`, and `resource`; `state` widens to `string`. When a host does not open a browser itself, callers hand `authorization_url` to the user to complete authorization.
- **Per-call timeout on `connector.call`**: `ConnectorClient.call(connectorId, tool, args, { timeoutMs })` forwards `timeout_ms`, overriding the connector registration's `request_timeout_ms`.
- **Readiness checks tolerate hosts that do not serve `agent/get` / `team/get`**: when a host answers `unsupported_operation`, `StoreClient` falls back to `agent/list` / `team/list` to check whether the component is in the catalog.

#### Improved

- **`runtime-node` migrated to TypeScript sources**: the host builds `src/*.ts` through `tsdown` into ESM, CJS, and type declarations under `dist/`; `bin` and `exports` point at `dist/`, and `prepack` rebuilds. The npm package no longer ships the `src/` directory; the package entry points (`.` and `./cli`) are unchanged, while deep imports must move to package entry exports.
- **End-to-end tests unified on vitest**: the former Node smoke scripts and `parity` scripts are now `packages/runtime-node/test/*.test.ts` and run with `bun run test`.

### 2.3 `0.1.0-beta.20` — 2026-12-15T04:28:15Z

> The protocol fingerprint stays `fp-24`; this is a fix release with no breaking changes, and `beta` and `latest` both point at this version.

#### Fixed

- **Agent paths in a market `plugin.json`**: when an entry's `.codebuddy-plugin/plugin.json` declares an agent as `./agents/x.md`, the host used to join it into `agents/agents/x.md`, so `agent/export` failed with `ENOENT` after installation. The `./` prefix, bare file names, and `experts/` paths are now normalized into snapshot-relative paths alike, and a path that escapes the snapshot is rejected outright.
- **Persona ids under `experts/`**: an agent entry declared inside the `experts/` directory now carries the `wb-experts-` id prefix; every other entry keeps `wb-agents-`.

### 2.4 `0.1.0-beta.19` — 2026-12-10T10:08:52Z

> The protocol fingerprint stays `fp-24`; this is a fix release on top of `0.1.0-beta.18`, and §2 holds the actual `beta` and `latest` pointers.

#### Fixed

- **The error envelope on the in-process transport**: `MemoryTransport` (the default transport of `launchHarness()`) used to hard-code `retryable: false` and stamp `request_id` as `<method>#memory`, contradicting the code-table contract in §2 — `timeout` and `connector_unreachable` were never retried by `withRetry` on the default transport. The host now attaches `retryable` and `request_id` to the error as it leaves `dispatch()`, so in-process and socket-backed calls get the same envelope; `request_id` is uniformly `req_xxxxxxxx`, and the host log line and the response share one id.

### 2.5 `0.1.0-beta.18` — 2026-12-10T09:54:10Z

> **This release contains breaking changes**: the protocol fingerprint moves from `fp-23` to **`fp-24`**, and the handshake still requires strict equality, so clients and the runtime must upgrade together. The public protocol surface narrows at the same time: the method / HTTP-route counts move from **57 / 84** to **51 / 64**.

#### Breaking

- **The session, run, and workspace faces are gone**: the `client.runs`, `client.conversations`, and `client.workspaces` sub-clients and 19 routes are removed, and the host no longer pretends to support those methods with `unsupported_operation`. Session orchestration and run state belong to the application above, so the host keeps no same-named stubs.
- **Protocol fingerprint** `fp-23` → `fp-24`: an old client against a new host, or a new client against an old host, is refused at `initialize`.

#### Added

- **Configuration files**: the host reads `config.toml` (`[host]`, `[mcp]`, `[[market]]`) and a sibling `mcp.json` (both the wrapped and the flat `mcpServers` shape are accepted), resolved as "explicit arguments > configuration file > defaults", with a `sources` marker on every effective value.
- **Configuration and data separated**: configuration lives in `%APPDATA%\flowy-agent-store` by default (`~/Library/Application Support/flowy-agent-store` on macOS, `$XDG_CONFIG_HOME/flowy-agent-store` on Linux) and `FLOWY_AGENT_STORE_CONFIG_DIR` overrides it; the data directory keeps only state, snapshots, and market caches.
- **HTTP routes backfilled**: `import/assets`, `import/asset`, `agent/export`, `team/export`, `skill/file`, `connector/remove`, `mcp/tools`, `mcp/resources`, `mcp/resource-read`, `mcp/prompts`, and `mcp/prompt-get` now have REST routes, and `check:route-coverage` verifies the route table against the host method table in both directions.
- **Typed connector wrappers**: `ConnectorClient` gains `tools`, `resources`, `readResource`, `prompts`, `getPrompt`, and `remove`, so callers stop writing `transport.request("mcp/...")` by hand.
- **Host authentication**: with `HostOptions.authToken` (or `[host] auth_token`, or `--auth-token`) set, the WebSocket handshake rejects a mismatched token before `initialize` and every HTTP route answers 401; unset means no check, and loopback behaviour is unchanged.
- **Connector observability fields**: `connector/status` and `connector/get` gain `tool_count`, `last_error`, and `last_checked_at`, refreshed by `connector/test`.

#### Error objects (breaking)

- **One five-field envelope**: `code`, `message`, `details`, `retryable`, `request_id`. `request_id` is now a host-generated correlation id (`req_xxxxxxxx`) rather than the JSON-RPC `id`, and the host writes a stderr line carrying the same id, so searching for it lands on that failure.
- **`retryable` is derived from the code table**: only `timeout` and `connector_unreachable` are `true`. Every failure used to be hard-coded `false`, so `withRetry` gave up on exactly the two failures that are retryable by nature.
- **`details` fills in its contract**: `not_found` carries `entity`/`id`/`method`, `invalid_params` carries `field`/`method`, and the connector codes carry `connector_id`, `cause_kind`, `tool`, and `rpc_code`. The code table and its required keys are in the [Error codes reference](/en-US/docs/errors).
- **The table settles at 11 codes**: `created`, `removed`, `io_error`, and `no_preset` are not error codes — they are per-component outcome codes in `install/run` results.

#### Fixed

- A missing `path` argument on `import/asset` and `skill/file` used to surface as `internal_error` (`asset undefined not found` and `EISDIR` respectively); both are now `invalid_params` naming the `field`.
- The market write wrappers no longer relabel an already-classified internal `RpcError` (`not_found`, `internal_error`) as `invalid_params`.

### 2.6 `0.1.0-beta.17` — 2026-12-10T08:00:43Z

> The protocol fingerprint stays at `fp-23` with strict equality at the handshake; this is an additive release, so client and host can move to it independently.

#### Added

- **Remote connectors**: `connector/register` accepts `url` and `type`; the pool supports stdio, Streamable HTTP, and SSE. `connector/remove` drops the registration and its credentials.
- **MCP resources and prompts**: `mcp/resources`, `mcp/resource-read`, `mcp/prompts`, and `mcp/prompt-get`; a server that implements none answers `unsupported_operation`.
- **OAuth token persistence**: the grant (access token, refresh token, expiry, token endpoint, client_id) is written to the encrypted store and refreshed within 60 seconds of expiry; dynamic registration is saved with the connector.
- **Credentials for remote connectors**: `credential_headers` templates declared at registration, with `MCP_AUTHORIZATION` as the default `Authorization` header.
- **Connector categories**: `ConnectorSummary` carries `category_id` and `tags`; the marketplace publishes `categories.json` and `store/categories` returns the dictionary.

#### Fixed

- Connector registrations are persisted and restored after a restart; before this, `connector/list` was empty after a restart.
- A failed call discards the cached connection, and the next call dials again.
- Registration-level `request_timeout_ms` and per-call `timeout_ms`; a timeout returns `timeout`, and an unreachable server returns `connector_unreachable`.

### 2.7 `0.1.0-beta.16` — 2026-12-10T03:41:15Z

> **This release contains breaking changes**: the protocol fingerprint moves from `fp-21` to **`fp-23`** (skipping `fp-22`). The handshake still requires strict equality, so clients and the runtime must upgrade together. Method count and HTTP route count stay at **57 / 84**.

#### Breaking

- **Distribution form**: native binaries are no longer published. The runtime is the npm package `@flowy-agent-store/runtime-node`, executed by Node.js 22 or newer. `resolveAppServerBin`, `spawnAppServer`, and `parseReadinessLine` are retired with the binary; use `startHost` and `launchHarness`.
- **Connector categories (`fp-22`, `fp-23`, `pack_format 5`)**: `ConnectorSummary` gains `category_id` and `tags`, sourced from the installed component's declaration. `StoreItem` gains `category_id` and `category`, the latter joined against the `store/categories` dictionary.

#### Added

- **Remote connectors**: `connector/register` accepts `url` and `transport`; the pool supports stdio, Streamable HTTP, and SSE. `connector/remove` drops the registration and its credentials.
- **Connector lifecycle**: registrations are persisted and restored after a restart; a dropped connection is discarded and re-established on the next call; failures carry stable codes (`authorization_required`, `timeout`, `connector_unreachable`, `unsupported_operation`, `connector_error`).
- **MCP resources and prompts**: `mcp/resources`, `mcp/resource-read`, `mcp/prompts`, and `mcp/prompt-get`.
- **OAuth token persistence**: the grant (access token, refresh token, expiry, token endpoint, client_id) is written to the encrypted credential store and refreshed before expiry. Dynamic registration is saved with the connector so a second authorisation reuses the same client.
- **Credentials for remote connectors**: `credential_headers` templates declared at registration pull stored keys into request headers.

#### Security

- Environment values supplied inline at registration are stored in the encrypted credential store; the state file keeps only key names.

### 2.8 `0.1.0-beta.15` — 2026-11-11T16:29:42Z

> **Additive release**: the protocol fingerprint stays **`fp-21`** and the method/HTTP-route totals stay **83 / 56**; hosts and clients do not need lockstep updates.

#### Added

- **In-place export (`replaceExisting`)**: `exportAgent` / `exportTeam` write a complete sibling staging directory and swap it into the target. Files the previous version had but the new pack no longer has are removed; a failed write leaves the previous export untouched. Only an empty directory or a previous export root (top-level `expert-pack.json`) may be replaced; other non-empty directories are refused.
- **Market version sync before export (`syncToMarketVersion`)**: `exportAgent` / `exportTeam` resolve the installed entry by `marketplaceId + entryName`; when `installed && update_available`, they run `store.update()` first (the new snapshot installs before the old one is released) and then fetch the pack. A missing entry is never installed; a same-version content change still requires a market-side `version` bump.
- **Market publish version guard**: the collector computes a per-entry content digest and compares it with the previous published state before upload; the publish is refused when content changed but `version` did not, avoiding immutable-snapshot digest conflicts.

#### Known boundaries

- Export reads the installed snapshot; switching the `config.toml` market source alone does not upgrade installed entries.
- Same identity + same version with different content cannot be bypassed by uninstall/reinstall (digest conflict); the publisher must bump `version` or use a new entry name.

### 2.9 `0.1.0-beta.14` — 2026-11-09T10:41:06Z

> **This release contains breaking changes**: the protocol fingerprint moves from `fp-18` to **`fp-21`** (skipping `fp-19` / `fp-20`). The handshake still checks strict equality, so the client and runtime must be upgraded together (migration steps in the [Upgrade and migration guide](/en-US/docs/upgrade) §6.12).

#### Breaking

- **Protocol fingerprint update**: `fp-18` → **`fp-21`**. `fp-19` adds icons to the export face (`ExpertPack.avatar` / `pack_format 4`, plus `icon` references on skill/connector entries); `fp-20` adds the `index` market source and `StoreItem`'s `icon_url` / `download_size` / `sha256` / `available` / `unavailable_reason` / `default_init_prompt`; `fp-21` adds `StoreItem.required_connectors`. None of the three adds or removes a method, so the protocol method count and HTTP mapped-route count stay **83 / 56**.

#### Added

- **Export-face icons (`fp-19`, `pack_format 4`)**: `agent/export` / `team/export` packs carry `avatar` and `assets[]` (`kind: avatar`), with bytes over `import/assets` / `import/asset`; skill/connector entries carry an `icon` reference.
- **Index market source (`fp-20`)**: `source_kind: "index"` fetches only `index.json`; entries download on demand, and `StoreItem` carries the optional fields above.
- **Skill-to-connector dependencies (`fp-21`)**: `StoreItem.required_connectors?: string[]`, and the SDK adds `dependencies()`; when the dependency is missing the entry is visible but not installable alone, with `blocked_reason` pointing at its connector.

#### Fixed

- **Shared-payload index markets**: when a recommend-built skill index (1,889 entries) omits the top-level `payload` and entries carry no `sha256`, the host recognizes "one shared `download` + `member`" and installs it.
- **Connector `auth_mode`**: the index row's `auth_mode` now reaches import, fixing 112 token / 20 oauth connectors collapsing to `none` with no credential entry point.
- **Icon limit**: remote `icon_url` download moves from 64 KiB to 512 KiB (doc 51).

### 2.10 `0.1.0-beta.12` — 2026-10-22T08:27:59Z

> **This release contains breaking changes**: the protocol fingerprint moves from `fp-16` to `fp-18` (one release skips a level), so the client and the runtime must be upgraded together (migration steps in the [Upgrade and migration guide](/en-US/docs/upgrade) §6.11).

#### Breaking

- **Protocol fingerprint update**: `fp-16` $\to$ **`fp-18`**. `fp-17` renames `ConnectorSummary.auth_mode` to `auth_transport` (still `none` / `oauth`; the old field is **gone with no transition period**) and moves the "show the authorize affordance" decision onto `credential.mode` + `credential.status` instead of deriving it from the transport's shape; `fp-18` adds localized display fields to all four entity kinds. Neither step adds or removes a method, so the protocol method count and HTTP mapped-route count stay **83 / 56**. The handshake still checks strict equality: the SDK and the host must be upgraded together.
- **`AgentDetail`'s two fields move up**: `display_description` and `quick_prompts` move from the expert detail face to the expert list row (same shape as last release's `tags` / `category_id`). `AgentDetail` extends `AgentSummary`, so `detail.display_description` still works; code that hand-writes an `AgentDetail` literal for mocks must move those two keys up one level.

#### Added

- **Localized display fields on all four entity kinds (`fp-18`)**: `AgentSummary` / `TeamSummary` / `SkillSummary` / `ConnectorSummary` each carry `display_name` / `display_description` / `tags` / `quick_prompts`, all **optional**, and `list` and `get` return identical values. The data merges per locale at import time (author declaration → market index row → absent) and is frozen into the snapshot, so reads issue no extra request; connectors gain these four fields for the first time, and their `name` remains the runtime identity with the display name carried separately in `display_name`.
- **Sibling-key parsing for team packages**: `description_zh` / `description_en` in `plugin.json` are now read (18 of the 30 packages in the teams market use that shape); a team entry's `tags` / `category_id` and display fields were never written into the payload before and are now filled in.
- **Catalogue search and prompt hints** (no fingerprint change): `store.search` moves to multi-term AND with three relevance buckets, plus `store.searchWithHits` / `store.searchInstalled` / `store.listStatus`; the index row's `examples_*` for skill and connector entries reaches `StoreItem.quick_prompts`.

#### Known boundaries (recorded as they are)

- **Old snapshots never grow the new fields**: entries installed before `fp-18` need `store.update()` or a reinstall to produce a snapshot that carries them, so the four fields must be read as optional.
- **A single-language `description` is not per-locale copy**: the connector index row's top-level `description` has an unreliable language (210 of 283 rows are English); bilingual copy comes only from `display_description`.
- **`market/get` still returns bare `_zh` / `_en` variants**: this release does not reshape it into structured objects, so `pickVariantText` / `pickEntryText` on the protocol side remain the way to read it.
### 2.11 `0.1.0-beta.11` — 2026-10-14T11:18:29Z

> **Breaking change**: The protocol fingerprint incremented from `fp-14` to `fp-16` (one release spanning two steps); clients and runtimes must align versions (see [Upgrade and migration guide](/en-US/docs/upgrade) §6.10).

#### Breaking

- **Protocol Fingerprint Increment**: `fp-14` $\to$ **`fp-16`**. `fp-15` adds `store/categories` for reading a market's category dictionary and tag vocabulary (HTTP `GET /api/app-server/store/categories`), growing wire methods from 82 to **83** and HTTP mapped routes from 55 to **56**; `fp-16` adds and removes no methods — the counts stay 83 / 56 — and only fills fields into existing responses (so no method signature breaks). The handshake still enforces strict equality: SDK and host must be upgraded together.
- **Two `AgentDetail` fields move up to `AgentSummary`**: `tags` and `category_id` move from the expert detail face to the expert list row. Flattened JSON cannot carry the same key in both summary and detail, so the read surface is unified on the summary; `AgentDetail` extends `AgentSummary`, so callers that read `detail.tags` are unaffected.

#### Added

- **Market categories and tags exposed (`fp-15`)**: adds the `store/categories` wire method and the client's `store.categories()` (`AppServerClient` exposes `listStoreCategories()`), returning every **enabled** market's category dictionary (`items: StoreCategory[]`, with `id` / localized `name` / optional `description`) and the market-level tag vocabulary `marketplace_tags` (a position-paired localized array); `StoreItem` gains `category_id` (the raw reference from the source `plugin.json`, e.g. `04-DataAI`) and `category` (the localized name the host resolved through the dictionary — **absent when the id misses the dictionary, the host performs no inference**); `AgentSummary` carries the localized `tags` and `category_id`. The dictionary resolves as "the market's own declared `categories[]` wins; when none declares one, the host's built-in 15-category table answers"; a cold start (no prior `store/list`) also returns the complete market tag vocabulary, and the market root set is replaced wholesale from the **currently enabled** markets.
- **Remaining display faces filled in (`fp-16`)**: `TeamSummary` gains `tags` / `category_id` and `SkillSummary` gains `tags`; `ExpertPack` moves to `pack_format 3` and carries `tags` / `category_id` — the top-level pack takes its own package declaration while **every member pack takes that member's own values** (the opposite scope from the snapshot-level `assets`).
- **Skill tags are fixed to the market index row**: a skill ships no `plugin.json`, so its tags are taken from the market index row at import time and frozen into the snapshot, then read back through the same provenance chain as the icon; a later market edit to those tags only takes effect through an upgrade of that entry — the same rule as the skill's own content.

#### Known boundaries (recorded as-is)

- **The exported pack carries only the bare `category_id`**: resolving it to a name needs an equivalent dictionary. The host provides that dictionary through `store.categories()`, but it does **not travel across hosts**.
- **Skills have no category**: the skill market declares flat tags only, so `SkillSummary` has `tags` but no `category_id`.
- **Connectors have no tag source**: the current market data contains no connector tag field, so a connector entry's tags are always absent.

### 2.12 `0.1.0-beta.10` — 2026-10-12T07:31:25Z

> **Breaking change**: The protocol fingerprint incremented from `fp-13` to `fp-14`; clients and runtimes must align versions (see [Upgrade and migration guide](/en-US/docs/upgrade) §6.9).

#### Breaking

- **Protocol Fingerprint Increment**: `fp-13` $\to$ **`fp-14`**. Adds two **WebSocket-only** methods: `import/assets` (lists a snapshot's plugin-level asset inventory) and `import/asset` (gets single file base64 bytes, same envelope as `skill/file`). Wire methods grow from 80 to **82**; HTTP mapped routes stay at **55** (neither new method has an HTTP binding). The handshake enforces strict equality: old clients connecting to new hosts (or the reverse) are refused outright, requiring coordinated SDK and host upgrades. The handshake capability set gains `snapshot_assets`.

#### Added

- **Expert export carries plugin-level assets**: `ExpertPack` moves to `pack_format 2` with `assets` (a by-reference list of package-level `avatars/`, `bin/`, `scripts/` files: `path` / `kind: "avatar" | "script"` / `size` / sha256 `digest`, sorted by `path`) and `avatar` (package avatar as a snapshot-relative path, present only when listed in `assets`). `materializePack` writes assets to snapshot-relative paths and `ExportResult` gains `writtenAssets` — the exported directory is now a **complete plugin root**: team scripts resolving `PLUGIN_ROOT/bin/init_task.py` and `../../../avatars` locate their targets correctly. Assets are snapshot-scoped: a member pack's `assets` is always empty, reading the top-level pack instead.
- **Operator subtraction**: `[expert_export]` gains a `scripts` key (default `true`, fail-open doctrine unchanged); `false` drops `kind: "script"` entries from the pack's `assets` (avatars unaffected). This setting governs the **package contract**: `import/asset` reads with the same authority as `import/get`, and `skill/files` remains unconstrained by this table.
- **Dangling skills recorded as accepted status (specification note)**: A member's frontmatter `skills:` declaration lacked fulfillment mechanisms in the source runtime (WorkBuddy / CodeBuddy); this project aligns with that behavior and records unresolvable declarations into `danglingSkills` without silent failures or aborting execution. Package-level skills of an official team remain fully bound.

#### Fixed

- **Connector OAuth authorization callback feedback**: Previously, the callback returned "Authorization successful!" immediately upon receiving the authorization code while token exchange executed asynchronously afterwards, causing gateway rate limiting (`slow_down`) to prematurely look completed. The browser now receives the page only after token exchange resolves (a success page, or a "not completed" page with sanitized failure reasons); rejected callbacks (CSRF failure, path mismatch, missing parameters, no pending login) each receive a distinct status page.
- **`connector/auth/status` reports `authorization_pending`**: While browser authorization is actively in progress, the status reports `authorization_pending` (previously indistinguishable from uninitiated flows). This status takes precedence over stored credentials and clears upon flow completion. No wire fields or methods changed, avoiding fingerprint increments.
- **Installing store entries from Web UI aligns with `store.install()`**: Installation previously used the bare `store/install-entry` verb, bypassing the readiness check that enables the disabled connector before probing. Both installation entry points (store page, marketplace management) now route through the state machine.
- **`store.findByConnector(connectorId)` lookup**: Finds the `StoreItem` that installed a given connector by its `id` or runtime `name` (e.g. entry `fenbi-baokao-decision` installs a server named `fenbi_mcp`, which `search()` could not resolve); `StoreOperationOutcome` gains `installedCount`.
- **`MCP_OAUTH_CLIENT_NAME` dynamic branding**: Dynamic client registration announces the host's configured name (environment variable takes precedence, default `Nomifun MCP Client`, empty value treated as unset), allowing private deployments to display custom branding on provider consent screens without binary modifications. Applies to clients registered by this host; existing registrations retain their original names.

### 2.13 `0.1.0-beta.9` — 2026-10-10T04:34:35Z

> **Breaking change**: The protocol fingerprint incremented from `fp-12` to `fp-13`; clients and runtimes must align versions (see [Upgrade and migration guide](/en-US/docs/upgrade) §6.8).

#### Breaking

- **Protocol Fingerprint Increment**: `fp-12` $\to$ **`fp-13`**. Adds two methods on the same face: `market/settings` (read market source policy) and `market/settings-set` (persist changes to `config.toml`). Wire methods grow from 78 to **80**; HTTP mapped routes from 53 to **55**. There is no TypeScript method signature change in this release; caller code remains fully compatible.

#### Added

- **Configurable market source download policy**: Each `[default_marketplaces.<id>]` entry accepts `download_on_start` (defaults to `true`, retaining startup download semantics; `false` registers the record while leaving archive downloads to explicit refresh). `AGENT_STORE_MARKET_DOWNLOAD=eager|lazy|none` overrides process-wide behavior (`none` skips registration entirely), and `AGENT_STORE_CONFIG=<path>` points the host to a custom configuration file.
- **Market policy runtime read/write**: Adds `market/settings` and `market/settings-set` (`GET` / `POST /api/app-server/market-settings`) targeting `~/.agent-store/config.toml` as single truth source. The write interface updates only specified keys and responds by rereading the file, taking effect without restarts. Unknown entry kinds, out-of-range cadences, empty patches, and non-whitelisted fields are rejected without file modifications. The TS client adds `getMarketSettings()` / `setMarketSettings()`, and SDK `SpawnOptions` gains `marketDownload` / `configPath`.
- **Bounded auto-upgrade**: Marketplace `auto_update` expands from "refresh index only" to "refresh index and upgrade entries installed from that market", defaulting to `["agent","team","skill"]`. **Connectors are never implicitly included** (upgrades execute `upsert_server`, disabling servers with altered configurations). Manually disabled entries, blocked entries, and uninstalled imports are excluded; setting `entry_auto_update_kinds = []` restores index-only refreshing. The scheduler evaluates due checks every 60 seconds to support hot configuration reloads; `market/settings` returns the in-memory `last_sweep { at, refreshed, upgraded, failed[] }` state.
- **Market policy card in Settings**: Web UI Settings $\to$ Market Sources gains a host-level policy card (sweep cadence, upgradable entry kinds, connector exclusion warning, and last sweep readings with failure details).

#### Fixed

- **`exportTeam()` exports package-level skills**: Resolves an issue where `ExpertPack` top-level `skills` was hardcoded to an empty array (reading only member frontmatter declarations and omitting package-level skills for teams without member declarations). It now reads installed skill components from the team's own snapshot, deduplicating them with member declarations into `skills/<name>/...`. Protocol and type signatures remain unchanged (see [TypeScript SDK reference](/en-US/docs/typescript-sdk) §4.4).

### 2.14 `0.1.0-beta.8` — 2026-09-28T10:23:47Z

> **Breaking change**: The protocol fingerprint incremented from `fp-8` to `fp-12`; clients and runtimes must align versions (see [Upgrade and migration guide](/en-US/docs/upgrade) §6.7).

#### Breaking

- **Protocol Fingerprint Increment**: `fp-8` $\to$ **`fp-12`**, spanning four fingerprints (`fp-9` through `fp-12`): connector credential read interface, credential form localization, `connector/register`, and `store/update-entry`. Wire methods grow from 73 to **78**; HTTP mapped routes from 48 to **53**.
- **TypeScript Client Signature Change**: `StoreClient.updateHint()` now returns `"update"` instead of `"uninstall_reinstall"`; callers branching on that value must update. `StoreOperationOutcome` gains `errors` and `warnings` fields (backward-compatible additions).

#### Added

- **Connector User Credential System**: Connector metadata gains `credential` configuration and `token-schema.json` declaration support; adds `connector/credential/{get,set,clear}` credential endpoints (values are write-only, responses contain key names and missing entries only) and `connector/register` private MCP server registration; credentials are keyed per principal, with legacy host-level keys attributed to the installation owner.
- **In-Place Safe Store Updates**: Adds `store/update-entry` wire verb with atomic upgrade semantics — the new version installs first and releases the old version only upon success; failures roll back the snapshot while retaining the active version. Expert presets upgrade in place preserving preset IDs, connectors reuse the existing `mcp_servers` row, and skills reside in per-snapshot directories resolving to newest versions. Client provides `store.update()`.
- **SDK Pack Materialization**: `@flowy-agent-store/sdk` adds `exportAgent`, `exportTeam`, and `materializePack`, writing definitions and referenced skills to structured directories (`members/<id>/persona.md` and deduplicated `skills/<name>/...`).

#### Fixed

- **Skill and connector entry version pinning**: Resolved an issue where entry versions were pinned to placeholder `1.0.0` due to unparsed marketplace indices, causing perpetual update indications and immutable snapshot digest collisions. Entry versions now persist with import requests.
- **Install-state writes scoped to snapshots**: Prevents shared component IDs across snapshots from clearing newer installation records upon old version release, narrowing write operations to `(snapshot_id, component_id)`.
- **Filtering empty `values` in connector configurations**: Prevents empty configuration maps from being interpreted as configuration changes that trigger server deactivation.

### 2.15 `0.1.0-beta.7` — 2026-09-20T10:33:48Z

> **Breaking change**: The protocol fingerprint incremented to `fp-8`; clients and runtimes must align versions (see [Upgrade and migration guide](/en-US/docs/upgrade) §6.6).

#### Breaking

- **Protocol Fingerprint Increment**: `fp-7` $\to$ **`fp-8`**. Adds two WebSocket-only methods, `agent/export` and `team/export`, bringing wire methods to **73** while HTTP routes remain 48.

#### Added

- **Asset Serialization**: Wire methods `agent/export` and `team/export` return standardized `ExpertPack` payloads; client adds `agents.export()` and `teams.export()`.
- **Host Memory Switch**: `~/.agent-store/config.toml` adds `enabled` boolean flag under `[memory]` (enabled by default) to disable local memory systems globally.

#### Fixed

- **Model Output Limit Wiring**: Resolves issue where `max_output_size` and `protocol` in `[models.*]` were unpopulated during registration, using non-destructive writes to backfill missing limits.

### 2.16 `0.1.0-beta.6` — 2026-09-18T11:08:21Z

> **Breaking change**: SDK entry point renamed and interface shape flattened (see [Upgrade and migration guide](/en-US/docs/upgrade) §6.5).

#### Breaking

- `launchClient` renamed to **`launchHarness`**; types updated to `Harness` and `HarnessOptions`.
- Removes `.client` nesting, exposing domain clients directly on the harness instance.
- `initializeResult` renamed to **`handshake`**.
- `close()` teardown expanded to manage unsubscription, socket closure, process termination, and temporary data directory deletion.

### 2.17 `0.1.0-beta.5` — 2026-09-17T11:41:10Z

> **Breaking change**: Protocol fingerprint incremented to `fp-7`, breaking compatibility with older runtimes.

#### Breaking

- Protocol fingerprint advances to `fp-7` under strict equality checks.
- `[connector_proxy]` policy update: `allow` becomes an optional whitelist, allowing all active connectors by default when omitted.

#### Added

- **Connector Parameter Schemas**: Exposes `input_schema` and `tools_truncated` in connector models.
- **Dynamic Skill Mounting**: `conversation/send` mounts skills per-turn via `mentions`.
- **Targeted Sessions**: `conversation/create` accepts `agent_id` and `team_id`.
- **Invocation-Level Overrides**: Supports dynamic `model` and `reasoning_effort` overrides.
- **Zip Marketplace Protocol**: Supports single Zip archives for marketplace distribution.

#### Improvements

- Supplying non-skill items in `mentions` returns `invalid_request` rather than being ignored.

#### Fixed

- Resolves issue where `source_kind = "zip"` entries were filtered during configuration parsing.

### 2.18 `0.1.0-beta.4` — 2026-09-16T10:24:02Z

> **Breaking change**: Fingerprint updated to `fp-1`; `event_type` narrowed.

#### Breaking

- Introduces monotonic `fp-<n>` counter fingerprints (starting at `fp-1`).
- `ConversationEvent.event_type` narrows to closed union `ConversationEventType`.

#### Added

- Adds wire methods `run/plan`, `config/get`, `config/set`, `config/get-mcp`, `config/set-mcp`, and `run/answer-decision`.
- Adds skill filesystem read APIs `skill/files` and `skill/file`.
- Adds connector tool invocation proxy `connector/call`.
- Adds `conversation/list-changed` notification.
- Introduces `decodeConversationEvent` utility helper.

#### Improvements

- HTTP route table mapping coverage expanded to 48.

### 2.19 `0.1.0-beta.3` — 2026-09-10T04:44:34Z

#### Added

- Exports `TransportLifecycle`, `onLifecycle`, and `rearm()` subscription methods.
- SDK adds child process exit observation and environment overrides.

#### Improvements

- Adds `engines.node >= 22` and repository metadata in `package.json`.

### 2.20 `0.1.0-beta.2` — 2026-09-09T09:27:36Z

#### Added

- Bundles platform runtime packages as optional dependencies across darwin, linux, and win32.

#### Fixed

- Resolves missing runtime dependencies in `0.1.0`.

### 2.21 `0.1.0` — 2026-09-09T09:09:04Z

#### Added

- Initial release of core package suite.

## 3. Change categories and breaking change rules (D10=A)

| Change type | Version format | Documentation action |
| --- | --- | --- |
| Initial release | Base version | Add entry with "Added" group |
| Additive changes | Prerelease or patch | Categorize into "Added / Improvements / Fixed" |
| Breaking changes | Next prerelease identifier | Add entry with "Breaking" notice and migration guide |

## 4. Unpublished changes and release cadence

**Landed but unpublished**: none.

The `beta` and `latest` dist-tags both point at `0.1.0-beta.22` (wire protocol `fp-24`) — `latest` now tracks `beta` on the same version — and nothing is landed but unpublished. Features not listed on this page should not be considered active.

## 5. See also

- [Upgrade and migration guide](/en-US/docs/upgrade): Version metadata, tag rules, and migration steps.
- [TypeScript SDK reference](/en-US/docs/typescript-sdk): Complete API specifications and error models.
- [TypeScript SDK cookbook](/en-US/docs/examples-sdk): Practical code patterns and usage examples.
- [Quick start](/en-US/docs/quick-start): Binary runtime launch guide.
