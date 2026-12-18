# Upgrade and migration guide

> **As of 2026-12-05** the SDK ships no native binary; the npm packages are `protocol` / `client` / `runtime-node` / `sdk`.
> Passages about `runtime-<platform>` packages, `AGENT_STORE_BIN` and the single-file CLI are **historical version notes**;
> new projects should start from [Quick start](/en-US/docs/quick-start).

This document provides migration procedures, versioning policies, and compatibility guarantees for `@flowy-agent-store/{protocol,client,sdk}` and associated platform runtime dependencies.

## 1. Compatibility promise (current stance)

**Backward compatibility is not guaranteed during the beta phase.** The packages currently publish under `0.1.0-beta.*` prerelease semantics with unfrozen APIs: type narrowing, method signature changes, and event stream adjustments may occur across beta iterations.

Release management principles:

- Within the beta line, **breaking changes increment the prerelease identifier** (such as `0.1.0-beta.3` $\to$ `0.1.0-beta.4`) and are explicitly cataloged with migration steps in the [Changelog](/en-US/docs/changelog). Minor version increments (such as `0.2.0`) are reserved for breaking releases following graduation from beta.
- Detailed classification of modifications is documented in the [Changelog](/en-US/docs/changelog).

Integration guidelines:

- Production environments must **pin exact package revisions** (see §5) and avoid relying on loose version ranges (see §4);
- Review the target version's [Changelog entry](/en-US/docs/changelog) prior to executing the migration steps in §6.

## 2. Published release sequence (facts)

The following table documents published releases, distribution tags, and breaking characteristics:

| Version | Published (UTC) | Current dist-tag | Substantive changes from prior release |
| --- | --- | --- | --- |
| `0.1.0-beta.22` | 2026-12-18T04:27:44.200Z | `beta`, `latest` | **Additive/Fix (with shape changes)**: exported packs fill in display/model/tool-policy fields, `team/export` accepts `team_id`/`team_version` and its HTTP route moves to `/teams/:team_id/export`; partial uninstall, `market/remove` with `cascade: false`, market `published_at`/`icon_url`/`update_available`, disabled state on read faces, and `models/list` → `{items: []}`; the protocol fingerprint stays `fp-24` |
| `0.1.0-beta.21` | 2026-12-17T10:14:13.487Z | — | **Refactor/Additive**: `runtime-node` moves to TypeScript sources built with `tsdown`, and the npm package ships only `dist/`; `OAuthStartResult` gains `authorization_url` / `redirect_uri` / `client_id` / `resource`, `connector.call` accepts a per-call `timeoutMs`, and `StoreClient` falls back to `agent/list` / `team/list` for readiness when a host does not serve `agent/get` / `team/get`; the protocol fingerprint stays `fp-24` |
| `0.1.0-beta.20` | 2026-12-15T04:28:15Z | — | **Fix**: agent paths in a market `plugin.json` no longer double up the `agents/` segment, and persona ids under `experts/` take the `wb-experts-` prefix; the protocol fingerprint stays `fp-24` |
| `0.1.0-beta.19` | 2026-12-10T10:08:52Z | — | **Fix**: the protocol fingerprint stays `fp-24`; the error envelope of the in-process default transport (`MemoryTransport`, the default of `launchHarness()`) now matches the socket side — `retryable` is derived from the code table and `request_id` is uniformly `req_xxxxxxxx`, where the hard-coded `false` / `<method>#memory` had kept `timeout` and `connector_unreachable` from being retried by `withRetry` on the default transport |
| `0.1.0-beta.18` | 2026-12-10T09:54:10Z | — | **Breaking**: the protocol fingerprint moves from `fp-23` to `fp-24` (strict equality at the handshake, so upgrade in lockstep); the protocol surface narrows to what the host implements — the `runs` / `conversations` / `workspaces` sub-clients and 19 routes are gone, and the method / HTTP-route counts move from 57 / 84 to 51 / 64; failures collapse into a five-field envelope with a host-generated `request_id` and a table-derived `retryable`; adds `config.toml` / `mcp.json` loading, separate configuration and data directories, 11 backfilled HTTP routes, host token auth, and connector observability fields |
| `0.1.0-beta.17` | 2026-12-10T08:00:43Z | — | **Additive**: the protocol fingerprint stays `fp-23` (method and HTTP-route totals stay 57 / 84); remote connectors accept `url` and `type` (stdio / Streamable HTTP / SSE), `mcp/resources` / `mcp/resource-read` / `mcp/prompts` / `mcp/prompt-get` are new, OAuth tokens persist and refresh before expiry, and connector categories carry `category_id` / `tags`; fixes registrations lost across restarts and failed connections being reused |
| `0.1.0-beta.16` | 2026-12-10T03:41:15Z | — | **Breaking**: the protocol fingerprint moves from `fp-21` to `fp-23` (skipping `fp-22`; the handshake stays strict and the method / HTTP-route totals stay 57 / 84); native binaries are no longer published and the runtime becomes the npm package `@flowy-agent-store/runtime-node` (Node.js 22 or newer), retiring `resolveAppServerBin` / `spawnAppServer` / `parseReadinessLine` with the binary; connector categories reach `ConnectorSummary` and `StoreItem` (`pack_format 5`) |
| `0.1.0-beta.15` | 2026-11-11T16:29:42Z | — | **Additive**: the protocol fingerprint stays `fp-21` (method totals stay 83 / 56); the SDK adds in-place export `replaceExisting` and market version sync `syncToMarketVersion`, plus a market publish version guard (upgrade steps in §4.13) |
| `0.1.0-beta.14` | 2026-11-09T10:41:06Z | — | **Breaking**: the protocol fingerprint moves from `fp-18` to `fp-21` (skipping `fp-19` / `fp-20`; the handshake stays strict, method totals stay 83 / 56). `fp-19` adds export-face icons (`pack_format 4`), `fp-20` adds the index market source and optional `StoreItem` fields, and `fp-21` adds `StoreItem.required_connectors` for skill→connector dependencies; the host also fixes shared-payload index installs and connector `auth_mode` (upgrade steps in §4.12) |
| `0.1.0-beta.12` | 2026-10-22T08:27:59Z | — | **Breaking**: the protocol fingerprint moves from `fp-16` to `fp-18` (skipping `fp-17`; the handshake still checks strict equality, and the protocol method count and HTTP mapped-route count stay 83 / 56). `fp-17` renames `ConnectorSummary.auth_mode` to `auth_transport` (the old field is gone) and moves the "show the authorize affordance" decision onto `credential.mode` + `credential.status`; `fp-18` adds the four **optional** display fields `display_name` / `display_description` / `tags` / `quick_prompts` to expert / team / skill / connector entities (merged per locale at import from the author declaration and the market index row, then frozen, so reads issue no extra request), and the two matching `AgentDetail` fields move up to `AgentSummary`. Also ships a fingerprint-neutral catalogue search rework (`store.search` multi-term AND with three relevance buckets, `searchWithHits` / `searchInstalled` / `listStatus`) and per-entry `quick_prompts` (taken from the `examples_*` keys of the index row) (upgrade steps in §4.11) |
| `0.1.0-beta.11` | 2026-10-14T11:18:29Z | — | **Breaking**: Protocol fingerprint incremented to `fp-16` (spanning `fp-15`; strict equality check); adds `store/categories` for a market's category dictionary and tag vocabulary (`GET /api/app-server/store/categories`), bringing total methods to 83 and HTTP mapped routes to 56; store items carry `category_id` / the host-resolved `category`, expert and team listings carry `tags` / `category_id`, skill listings carry `tags`, and `ExpertPack` moves to `pack_format 3`; `AgentDetail`'s `tags` / `category_id` move up to `AgentSummary` (steps in §4.10) |
| `0.1.0-beta.10` | 2026-10-12T07:31:25Z | — | **Breaking**: Protocol fingerprint incremented to `fp-14` (strict equality check); adds the WebSocket-only `import/assets` / `import/asset`, method count grows to 82 (HTTP mapped routes stay 55); the expert pack moves to `pack_format 2` (plugin-level `avatars/ bin/ scripts/` ride along, `materializePack` writes `writtenAssets`); the connector authorization callback answers only after the token exchange, `auth/status` reports `authorization_pending`, WebUI installs go through `store.install()`, and `store.findByConnector()` / `MCP_OAUTH_CLIENT_NAME` are new (upgrade steps in §6.9) |
| `0.1.0-beta.9` | 2026-10-10T04:34:35Z | — | **Breaking**: Protocol fingerprint incremented to `fp-13` (strict equality check); adds `market/settings` / `market/settings-set` for reading and writing the market policy, bringing total methods to 80 and HTTP mapped routes to 55; adds per-source `download_on_start`, `AGENT_STORE_MARKET_DOWNLOAD` / `AGENT_STORE_CONFIG`, and bounded auto-upgrade; `exportTeam()` now exports a team's package-level skills (steps in §6.8) |
| `0.1.0-beta.8` | 2026-09-28T10:23:47Z | — | **Breaking**: Protocol fingerprint incremented to `fp-12` (strict equality check); adds `store/update-entry` for in-place store upgrades and the connector user credential system (`connector/credential/*`, `connector/register`), bringing total methods to 78 and HTTP mapped routes to 53; `updateHint()` narrows its return value (steps in §6.7) |
| `0.1.0-beta.7` | 2026-09-20T10:33:48Z | — | **Breaking**: Protocol fingerprint incremented to `fp-8` (strict equality check); adds WebSocket APIs `agent/export` and `team/export`, bringing total methods to 73 (steps in §6.6) |
| `0.1.0-beta.6` | 2026-09-18T11:08:21Z | — | **Breaking**: SDK API reshaping (`launchClient` renamed to `launchHarness`, `.client` nesting removed, `initializeResult` renamed to `handshake`), requiring code updates; wire remains `fp-7` (steps in §6.5) |
| `0.1.0-beta.5` | 2026-09-17T11:41:10Z | — | **Breaking**: Protocol fingerprint updated to `fp-7`; adds connector `input_schema`, per-turn skill mounting, session `agent_id`/`team_id`, and `zip` marketplace protocol (steps in §6.4) |
| `0.1.0-beta.4` | 2026-09-16T10:24:02Z | — | **Breaking**: Protocol fingerprint enforces strict equality `fp-1`; `event_type` narrowed to closed union `ConversationEventType`; introduces skill file reads and tool proxying (steps in §4.3) |
| `0.1.0-beta.3` | 2026-09-10T04:44:34Z | — | Introduces client lifecycle observation APIs (`onLifecycle`, exit hooks); declares `engines.node >= 22` and repository metadata (steps in §4.1) |
| `0.1.0-beta.2` | 2026-09-09T09:27:36Z | — | Bundles platform runtime dependencies across darwin, linux, and win32 architectures |
| `0.1.0` | 2026-09-09T09:09:04Z | none | Initial untagged publish; source and type declarations match `beta.2` but lack optional platform dependencies |

## 3. What dist-tags mean

`dist-tag` pointers represent mutable registry aliases:

| dist-tag | Points at today |
| --- | --- |
| `latest` | `0.1.0-beta.22` |
| `beta` | `0.1.0-beta.22` |

```bash
npm view @flowy-agent-store/sdk versions dist-tags --json
```

```json
{
  "versions": ["0.1.0-beta.2", "0.1.0-beta.3", "0.1.0-beta.4", "0.1.0-beta.5", "0.1.0-beta.6", "0.1.0-beta.7", "0.1.0-beta.8", "0.1.0-beta.9", "0.1.0-beta.10", "0.1.0-beta.11", "0.1.0-beta.12", "0.1.0-beta.14", "0.1.0-beta.15", "0.1.0-beta.16", "0.1.0-beta.17", "0.1.0-beta.18", "0.1.0-beta.19", "0.1.0-beta.20", "0.1.0-beta.21", "0.1.0-beta.22", "0.1.0"],
  "dist-tags": { "beta": "0.1.0-beta.22", "latest": "0.1.0-beta.22" }
}
```

Key considerations:
1. `latest` and `beta` currently point at the same version, `0.1.0-beta.22`: `latest` is just npm's default tag, so an install without a tag resolves to that version too.
2. Initial release `0.1.0` carries no tag but remains matchable by permissive version range selectors.

## 4. Bare installs and range resolution

Unspecified installation targets resolve against `latest`, which today is `0.1.0-beta.22` (the same version `beta` carries); ambiguous version ranges (such as `^0.1.0-beta.2`) resolve inconsistently across package managers.

```bash
npm install @flowy-agent-store/sdk                     # → 0.1.0-beta.22 (latest)
npm install @flowy-agent-store/sdk@beta                # → 0.1.0-beta.22
npm install '@flowy-agent-store/sdk@^0.1.0-beta.2'     # → resolves 0.1.0-beta.2
npm view '@flowy-agent-store/sdk@^0.1.0-beta.2' version   # → resolves 0.1.0
```

Policy: **Production dependencies must declare exact package versions** rather than dynamic tags or semver ranges.

## 5. Pin the exact version (recommended)

```bash
# Pin exact package versions
npm install @flowy-agent-store/sdk@0.1.0-beta.7
npm install @flowy-agent-store/protocol@0.1.0-beta.7

# Using npm / pnpm
npm install @flowy-agent-store/sdk@0.1.0-beta.7
```

Ensure `package.json` entries omit `^` or `~` prefixes, and commit generated lockfiles (`pnpm-lock.yaml`, `package-lock.json`, or `yarn.lock`) to version control.

## 6. Per-version upgrade steps

### 6.1 From 0.1.0-beta.2 to 0.1.0-beta.3

Additive release requiring no code changes:

```bash
# 1) Inspect installed packages
npm ls | grep '@flowy-agent-store'
# 2) Pin target version
npm install @flowy-agent-store/sdk@0.1.0-beta.3
npm install @flowy-agent-store/protocol@0.1.0-beta.3
# 3) Verify resolved revision
node -p "require('@flowy-agent-store/sdk/package.json').version"
# 4) Run typecheck and test suite
pnpm run typecheck && pnpm run test
```

Update custom binaries referenced via `AGENT_STORE_BIN` concurrently to maintain handshake compatibility.

### 6.2 From 0.1.0 Back to the Beta Line

Migrate untagged `0.1.0` installations to the active beta branch:

```bash
npm install @flowy-agent-store/sdk@0.1.0-beta.7
npm ls | grep '@flowy-agent-store'
```

### 6.3 From 0.1.0-beta.3 to 0.1.0-beta.4

Introduces breaking changes:

```bash
npm install @flowy-agent-store/sdk@0.1.0-beta.4
npm install @flowy-agent-store/protocol@0.1.0-beta.4
pnpm run typecheck && pnpm run test
```

Migration requirements:
1. **Strict Protocol Equality**: Fingerprint updated to `fp-1`; update host runtime binaries concurrently.
2. **Event Type Narrowing**: `ConversationEvent.event_type` narrows to `ConversationEventType`; use `decodeConversationEvent` for discriminant matching.

### 6.4 From 0.1.0-beta.4 to 0.1.0-beta.5

```bash
npm install @flowy-agent-store/sdk@0.1.0-beta.5
npm install @flowy-agent-store/protocol@0.1.0-beta.5
pnpm run typecheck && pnpm run test
```

- **Protocol Fingerprint**: Incremented to `fp-7`; requires binary updates.
- **Proxy Permissions**: `allow` within `[connector_proxy]` becomes an optional whitelist, defaulting to permissive proxying for enabled connectors when omitted.

### 6.5 From 0.1.0-beta.5 to 0.1.0-beta.6

Refactors SDK interface contracts:

```bash
npm install @flowy-agent-store/sdk@0.1.0-beta.6
npm install @flowy-agent-store/protocol@0.1.0-beta.6
pnpm run typecheck
```

Code migration mapping:

```ts
// Prior usage (0.1.0-beta.5)
const session = await launchClient({ client: { name: "my-app", version: "1.0.0" } });
await session.client.conversations.create({ name: "demo" });
session.initializeResult.protocol_version;

// Updated standard (0.1.0-beta.6)
const harness = await launchHarness({ client: { name: "my-app", version: "1.0.0" } });
await harness.conversations.create({ name: "demo" });
harness.handshake.protocol_version;
```

1. Rename `launchClient` invocation to `launchHarness`;
2. Access domain clients directly on the returned harness instance;
3. Access handshake results via `handshake`.

### 6.6 From 0.1.0-beta.6 to 0.1.0-beta.7

```bash
npm install @flowy-agent-store/sdk@0.1.0-beta.7
npm install @flowy-agent-store/protocol@0.1.0-beta.7
pnpm run typecheck
```

- Protocol fingerprint advances to `fp-8`; host and client must align;
- Introduces `agents.export` and `teams.export` methods for asset serialization.

### 6.7 From 0.1.0-beta.7 to 0.1.0-beta.8

```bash
npm install @flowy-agent-store/sdk@0.1.0-beta.8
npm install @flowy-agent-store/protocol@0.1.0-beta.8
pnpm run typecheck
```

- The protocol fingerprint advances to `fp-12` (this release crosses `fp-9` through `fp-11` as well) and the handshake enforces strict equality: **host and client must be upgraded together** — one side alone cannot connect;
- **One TypeScript signature needs a code change**: `StoreClient.updateHint()` now returns `"update"` instead of `"uninstall_reinstall"`; callers branching on it must be updated. `StoreOperationOutcome` also gains `errors` and `warnings` (additive);
- Adds `store.update()`: an installed store entry can now be upgraded explicitly (wire method `store/update-entry`) instead of "uninstall, then install again";
- The connector user credential system (`credential` block, `connector/credential/{get,set,clear}`, `connector/register`) and the SDK helpers `exportAgent` / `exportTeam` / `materializePack` ship for the first time in this release.

### 6.8 From 0.1.0-beta.8 to 0.1.0-beta.9

```bash
npm install @flowy-agent-store/sdk@0.1.0-beta.9
npm install @flowy-agent-store/protocol@0.1.0-beta.9
pnpm run typecheck
```

- The protocol fingerprint advances to `fp-13` and the handshake enforces strict equality: **host and client must be upgraded together** — one side alone cannot connect;
- **No TypeScript signature breaks this time**: `getMarketSettings()` / `setMarketSettings()` and `SpawnOptions.marketDownload` / `configPath` are all additive, so `pnpm run typecheck` should pass unchanged;
- Adds two HTTP mapped methods, `market/settings` / `market/settings-set` (`GET` / `POST /api/app-server/market-settings`), bringing total methods to 80 and HTTP mapped routes to 55;
- **`exportTeam()` output changed** (no wire or type shape change): a team's `pack.skills` is no longer always empty — it now holds the skills that team declares at the package level and actually installed. If you previously walked `pack.team.members[].skills` yourself to collect a team's skills, that code can go away; read `result.writtenSkills` instead (usage in the [TypeScript SDK cookbook](/en-US/docs/examples-sdk) §3.1);
- If you want the host to stop downloading market sources at boot, use `download_on_start = false` or `AGENT_STORE_MARKET_DOWNLOAD=none`; the upgradable entry kinds and the sweep cadence can be changed while the host runs through `market/settings-set` (see the [configuration reference](/en-US/docs/configuration)).

### 6.9 From 0.1.0-beta.9 to 0.1.0-beta.10

```bash
npm install @flowy-agent-store/sdk@0.1.0-beta.10
npm install @flowy-agent-store/protocol@0.1.0-beta.10
pnpm run typecheck
```

- The protocol fingerprint advances to `fp-14` and the handshake enforces strict equality: **host and client must be upgraded together** — one side alone cannot connect;
- **No TypeScript signature breaks this time**: `ExpertPack.assets` / `ExpertPack.avatar`, `ExpertAssetRef`, `client.listImportAssets()` / `client.readImportAsset()`, `ExportResult.writtenAssets` and the `snapshot_assets` capability are all **additive**, so `pnpm run typecheck` should pass unchanged;
- Adds two **WebSocket-only** methods, `import/assets` / `import/asset`, bringing total methods to 82 and HTTP mapped routes stay at 55;
- **`exportTeam()` / `exportAgent()` write more into the target directory** (nothing is removed): the package-level `avatars/`, `bin/` and `scripts/` land at their snapshot-relative paths (`result.writtenAssets`) and the materialized directory becomes a complete plugin root — if your consumer assumed the directory holds only `expert-pack.json` / `persona.md` / `members/` / `skills/`, check that the new directories do not interfere;
- **Executable content boundary**: `kind: "script"` is a class label, not a permission — the host itself never executes plugin-level scripts and the bytes land 0644; an operator who does not want the pack to declare the class adds `[expert_export] scripts = false` to `config.toml` (avatars unaffected);
- After the host upgrade, the connector authorization page shows success/failure only once the token exchange has a verdict, `connector/auth/status` reports `authorization_pending` while a flow runs, and installing a connector from the Web UI now matches the SDK (usable immediately).

### 6.10 From 0.1.0-beta.10 to 0.1.0-beta.11

```bash
npm install @flowy-agent-store/sdk@0.1.0-beta.11
npm install @flowy-agent-store/protocol@0.1.0-beta.11
pnpm run typecheck
```

- The protocol fingerprint advances from `fp-14` to `fp-16` (one release spanning `fp-15`) and the handshake enforces strict equality: **host and client must be upgraded together** — one side alone cannot connect;
- **No TypeScript signature breaks**: every new field is an **optional** addition — `StoreItem.category_id` / `.category`, `AgentSummary.tags` / `.category_id`, `TeamSummary.tags` / `.category_id`, `SkillSummary.tags`, `ExpertPack.tags` / `.category_id`, `StoreCategories`, and `client.listStoreCategories()` / `client.store.categories()` — so `pnpm run typecheck` should pass unchanged;
- **One field relocation**: `AgentDetail`'s `tags` / `category_id` move up to `AgentSummary` (flattened JSON cannot carry the same key in both summary and detail). `AgentDetail` extends `AgentSummary`, so code reading `detail.tags` keeps working; if you hand-write `AgentDetail` object literals to feed assertions or mocks, move those two keys up into the summary level;
- Adds `store/categories` (HTTP `GET /api/app-server/store/categories`), bringing total methods to 83 and HTTP mapped routes to 56; it returns every **enabled** market's category dictionary plus the market-level tag vocabulary (`marketplace_tags`, a position-paired localized array), complete even on a cold start;
- **How to read the new fields**: `category` is the name the host resolved through the dictionary and is **absent when the id misses it** (the host never guesses); a skill's `tags` come from the market index row and are frozen at import time, so a later market edit to them requires upgrading that entry; connector entries **have no tag source**, so their tags are always absent. Write all of these as "read it when present, degrade to the raw id when not" — `item.tags ?? []` is the safe default;
- **Consumers of `pack_format 3`**: an exported pack carries only the **bare `category_id`**, so displaying a name requires your own equivalent dictionary (this host's dictionary comes from `store.categories()` and does **not travel across hosts**); the category scope is the opposite of `assets` — the top-level pack takes its own declaration and each member pack takes that member's own values (usage in [TypeScript SDK cookbook](/en-US/docs/examples-sdk) §3.1).

### 6.11 From 0.1.0-beta.11 to 0.1.0-beta.12

```bash
npm install @flowy-agent-store/sdk@0.1.0-beta.12
npm install @flowy-agent-store/protocol@0.1.0-beta.12
pnpm run typecheck
```

- **The protocol fingerprint goes from `fp-16` to `fp-18`** (one release skips `fp-17`), and the handshake still checks strict equality: **the client and the runtime must upgrade together**, upgrading only one side cannot connect;
- **One genuinely breaking rename**: `ConnectorSummary.auth_mode` → **`auth_transport`** (`fp-17`), still typed `none` / `oauth`, and the old field is **gone without a transition period**. Its meaning also narrows: it is only good for showing *how credentials travel*; **whether to show the authorize affordance must now come from `credential.mode` + `credential.status`**, no longer inferred from the transport's shape. `pnpm run typecheck` will point at every read of the old name (see [TypeScript SDK reference](/en-US/docs/typescript-sdk) §3.3);
- **The display fields are pure additions (`fp-18`)**: `AgentSummary` / `TeamSummary` / `SkillSummary` / `ConnectorSummary` each carry `display_name` / `display_description` / `tags` / `quick_prompts`, all **optional**, merged per locale at import time from the author's declaration and the market index row, so reading them issues no extra request. **Each side is independently optional and absent means absent**: `display_name?.zh ?? display_name?.en ?? name` is the contract; never assume all four are present (only 15 of the skill market's 268 entries declare a Chinese name);
- **One field move**: `AgentDetail`'s `display_description` / `quick_prompts` move up to `AgentSummary` (same shape as last release's `tags` / `category_id`). `AgentDetail` extends `AgentSummary`, so `detail.display_description` still works; code that hand-writes an `AgentDetail` literal for mocks must move those two keys up one level;
- **Old snapshots never grow the new fields**: entries installed before `fp-18` still lack the four keys after the host upgrade; `store.update()` or a reinstall is what produces a new snapshot — which is why they must be read as optional;
- **Method counts are unchanged**: 83 protocol methods, 56 HTTP mapped routes; neither `fp-17` nor `fp-18` adds or removes one. But `store.search`'s multi-term AND and three relevance buckets are a **behaviour change** (not a signature change): the same query may come back in a different order, and `search()` is no longer a single substring match;
- **A connector's `name` is still not a display name**: it is the runtime identity and a segment of the tool namespace `connector__<name>__<tool>`; use `display_name` for titles and show a placeholder rather than falling back to `name`.

### 6.13 From 0.1.0-beta.14 to 0.1.0-beta.15

```bash
npm install @flowy-agent-store/sdk@0.1.0-beta.15
npm install @flowy-agent-store/protocol@0.1.0-beta.15
pnpm run typecheck
```

- The protocol fingerprint stays `fp-21`; method totals stay 83 / 56 and there are no breaking renames or method changes.
- `ExportOptions.replaceExisting` and `syncToMarketVersion` are new additive SDK surface; existing callers are unaffected.
- Export reads the installed snapshot: after switching a market source, call `store.update()` or use `syncToMarketVersion` before exporting; a same-version content change still needs a market-side `version` bump.

### 6.12 From 0.1.0-beta.12 to 0.1.0-beta.14

```bash
npm install @flowy-agent-store/sdk@0.1.0-beta.14
npm install @flowy-agent-store/protocol@0.1.0-beta.14
pnpm run typecheck
```

- **Protocol fingerprint moves from `fp-18` to `fp-21`** (skipping `fp-19` / `fp-20`); the handshake stays strict, so client and runtime must be upgraded together.
- **Export-face icons are additive**: `ExpertPack.avatar` / `assets[]` and entry `icon` are optional; `pack_format` becomes `4`, new exports use 4 while old packs remain readable by the old logic.
- **Index markets are additive**: `StoreItem` gains `icon_url` / `download_size` / `sha256` / `available` / `unavailable_reason` / `default_init_prompt`; read them as optional (`available ?? true`).
- **The dependency field is additive**: `StoreItem.required_connectors?: string[]`; use `client.dependencies()` or check before installing, to avoid installing a connector-bundled skill alone.
- **No breaking renames**; method totals stay 83 / 56, so `pnpm run typecheck` should pass unchanged.

## 7. Verifying Installed Versions

```bash
# Verify project-level resolved versions
npm ls | grep '@flowy-agent-store'
# Read installed package manifests
node -p "require('@flowy-agent-store/protocol/package.json').version"
# Verify lockfile records
grep -o '@flowy-agent-store/sdk@[0-9][^"]*' pnpm-lock.yaml | head -1
# Check remote tag pointers
npm view @flowy-agent-store/sdk versions dist-tags --json
```

## 8. Artifact Diff Verification

As of `0.1.0-beta.22`, repository contracts align with published packages:

1. **Localized display fields on all four entity kinds — `fp-16` $\to$ `fp-18`**: the list and get faces for expert / team / skill / connector each carry `display_name` / `display_description` / `tags` / `quick_prompts` (connectors gain all four for the first time; their `name` remains the runtime identity); values merge per locale at import from `plugin.json` and the market index row, and the sibling keys `description_zh` / `description_en` of team packages are read from this release on. The `fp-17` rename of `auth_mode` to `auth_transport` ships in the same batch.
2. **Market categories and tags end-to-end — `fp-14` $\to$ `fp-16`**: adds `store/categories` (`GET /api/app-server/store/categories`), bringing wire methods to 83 and HTTP mapped routes to 56; store items carry `category_id` and the host-resolved `category`, expert / team listings carry `tags` / `category_id`, skill listings carry `tags`, and `ExpertPack` moves to `pack_format 3`; `AgentDetail`'s `tags` / `category_id` move up to `AgentSummary`.
3. **Expert export carries plugin-level assets — `fp-13` $\to$ `fp-14`**: adds `import/assets` / `import/asset` (WebSocket-only), bringing wire methods to 82 (HTTP mapped routes stay 55); the `ExpertPack` moves to `pack_format 2` (`assets` / `avatar`), `materializePack` writes `writtenAssets`, and the exported directory is a complete plugin root; the `snapshot_assets` capability and the `[expert_export] scripts` subtraction are new.
4. **Connector authorization visibility fixes**: the callback page answers only after the token exchange has a verdict; `auth/status` reports `authorization_pending`; WebUI installs go through `store.install()`; `store.findByConnector()` and `StoreOperationOutcome.installedCount` are new; `MCP_OAUTH_CLIENT_NAME`.
5. **Market source policy and bounded auto-upgrade — `fp-12` $\to$ `fp-13`**: adds `market/settings` / `market/settings-set` (`GET` / `POST /api/app-server/market-settings`), bringing wire methods to 80 and HTTP mapped routes to 55; per-source `download_on_start`, `AGENT_STORE_MARKET_DOWNLOAD`, `AGENT_STORE_CONFIG`; a market's `auto_update` grows from "refresh the index" to "refresh and auto-upgrade", with the default whitelist `["agent","team","skill"]` (connectors are never implicit).
6. **`exportTeam()` now carries a team's package-level skills**: the team's top-level `skills` is filled from the skills its own snapshot installed and deduplicated with the member declarations; no wire or type shape change.
7. **In-place store updates — `fp-11` $\to$ `fp-12`**: adds `store/update-entry` and the client's `store.update()`, bringing wire methods to 78 and HTTP mapped routes to 53.
8. **Connector user credential system — `fp-8` $\to$ `fp-11`**: the `credential` block and `token-schema.json` declarations, `connector/credential/{get,set,clear}`, and `connector/register` (the template is the declaration); credentials are keyed per caller.
9. **SDK pack materialization**: `exportAgent` / `exportTeam` / `materializePack`.
10. **Two entry-version and install-state fixes**: skill and connector entry versions are no longer pinned at the `1.0.0` placeholder, and install-state writes narrow on `(snapshot_id, component_id)`.

11. **This round — `fp-19` → `fp-21`**: export-face icons (`ExpertPack.avatar` / `assets[]`, entry `icon`, `pack_format 4`), the `index` market source and `StoreItem`'s `icon_url` / `download_size` / `sha256` / `available` / `unavailable_reason` / `default_init_prompt`, and skill→connector `required_connectors`; the host also fixes shared-payload index installs and connector `auth_mode`. Method totals stay 83 / 56.

12. **This round — `fp-23` → `fp-24`**: the protocol surface narrows to what the host implements (the `runs` / `conversations` / `workspaces` sub-clients and 19 routes are gone; the method / HTTP-route counts move from 57 / 84 to 51 / 64); failures collapse into a five-field envelope with a host-generated `request_id` and a table-derived `retryable`; the host reads `config.toml` and `mcp.json`, keeps configuration and data directories apart, and gains 11 backfilled HTTP routes, host token auth, and connector observability fields.

### 8.1 Migrating Marketplace Sources in Existing Configurations

Marketplaces have migrated to single Zip archives on ModelScope. Configurations pointing to legacy paths:

```toml
[default_marketplaces.experts]
source_kind = "url"
source = "https://agent-store.flowyaipc.cn/source/experts/.codebuddy-plugin/marketplace.json"
```

Resolution options:
- Remove `[default_marketplaces]` entirely to leverage built-in official defaults;
- Or update definitions to the official Zip archive URLs:

```toml
[default_marketplaces.experts]
source_kind = "zip"
source = "https://www.modelscope.cn/models/me9rez/flowy-marketplace/resolve/master/experts.zip"

[default_marketplaces.skills]
source_kind = "zip"
source = "https://www.modelscope.cn/models/me9rez/flowy-marketplace/resolve/master/skills.zip"

[default_marketplaces.connectors]
source_kind = "zip"
source = "https://www.modelscope.cn/models/me9rez/flowy-marketplace/resolve/master/connectors.zip"
```

Inspecting symbol changes between releases:

```bash
# Verify protocol symbol exports across releases
mkdir -p b6 b7
(cd b6 && npm pack @flowy-agent-store/protocol@0.1.0-beta.6 --silent && tar xzf *.tgz)
(cd b7 && npm pack @flowy-agent-store/protocol@0.1.0-beta.7 --silent && tar xzf *.tgz)
diff <(grep -o '^export [a-z]* [A-Za-z]*' b6/package/dist/index.d.mts) \
     <(grep -o '^export [a-z]* [A-Za-z]*' b7/package/dist/index.d.mts)
```

## 9. Changelog and Release Notes Scope

| Aspect | Current status | Basis |
| --- | --- | --- |
| Breaking change versions | Released under next prerelease identifier with explicit notices | Beta compatibility stance |
| Dedicated changelog page | [Changelog](/en-US/docs/changelog) | Standardized release documentation |
| Guide scope | Documents release facts and migration procedures | Operational focus |
| Separation of concerns | This guide details migration; the changelog logs feature modifications | Bidirectional cross-reference |

## 10. See also

- [TypeScript SDK reference](/en-US/docs/typescript-sdk): Complete API and error models.
- [TypeScript SDK cookbook](/en-US/docs/examples-sdk): Integration patterns and code recipes.
- [Quick start](/en-US/docs/quick-start): Binary runtime setup.
- [Compatibility matrix](/en-US/docs/compatibility): Supported platforms and formats.
- [Changelog](/en-US/docs/changelog): Detailed version change notes.
