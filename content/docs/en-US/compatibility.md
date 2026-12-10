# Compatibility matrix

This page covers supported runtimes, asset import rules, and the compatibility status model.

## Platforms

**As of 2026-12-05 no prebuilt binaries are distributed.** The SDK is a pure JavaScript package published on npm; any system running **Node.js 22 or newer** works, with no platform build differences and no native extensions.

| Operating system | Architecture | Status |
| --- | --- | --- |
| Windows | x86_64 | Supported |
| macOS | Apple silicon (aarch64) | Supported |
| macOS | Intel (x86_64) | Supported |
| Linux | x86_64 | Supported |
| Linux | aarch64 | Supported |

> The only requirement is Node.js 22 or newer. Filesystem capability comes from Node.js, so there is no platform-specific build output.

## Source formats

| Source | Import path | Possible compatibility status |
| --- | --- | --- |
| CodeBuddy Plugin | Importer → PluginSnapshot | `compatible` / `compatible-with-adapter` / `manual-review` |
| WorkBuddy Skill | Importer → PluginSnapshot | `compatible` (attached scripts are stored, never executed automatically) |
| WorkBuddy Connector | Importer → PluginSnapshot | `compatible-with-adapter` (MCP); `manual-review` (CLI connectors) |
| Unverified licensing | Marked `pending-legal-review` | Excluded from public distribution |

### What the statuses mean

A compatibility status describes how usable an asset is in this product and where the adapter boundary sits, not what the asset does in its original host:

| Status | Meaning |
| --- | --- |
| `compatible` | Structure and semantics are natively supported |
| `compatible-with-adapter` | Usable through protocol translation (for example, an MCP connector injected through the tool namespace) |
| `manual-review` | Requires human security review before it can be enabled (for example, CLI connectors, hooks, LSP services) |
| `unsupported` | Explicitly unsupported in this environment |
| `pending-legal-review` | Copyright or redistribution rights are unresolved; excluded from public marketplaces and default installs |

### Three orthogonal dimensions

The status shown in a UI is a composite. The import report evaluates three independent dimensions, so that "semantically convertible" is never mistaken for "able to run":

| Dimension | Values | Question it answers |
| --- | --- | --- |
| `semantic_status` | The status enum above | Whether the asset's semantics survive import intact |
| `runtime_status` | `not-verified` → `adapter-verified` → `runtime-verified` → `release-eligible` | Whether the adapter and runtime have been verified |
| `distribution_status` | `local-only` | Whether install and redistribution are allowed |

> A component is marked runnable only when it reaches `runtime-verified` and passes the release gate; `pending-legal-review` takes precedence over every distribution state. Catalog APIs use hyphenated names (such as `compatibility_status`) while import reports use underscored fields; both map to the same enum.

## Connectors

A connector (MCP server) is managed by the host, which owns the connection and the credentials and executes tools on the caller's behalf. Methods split into two faces:

| Face | Methods | Notes |
| --- | --- | --- |
| Read face (catalog / status / probe) | `connector/list`, `connector/get`, `connector/status`, `connector/test` | Served directly by the host, with no policy layer |
| Call face (executes a tool) | `connector/call` | Proxied straight to the registered connector with no policy interception; whether a caller may invoke it is the application's decision |

- **Transports**: stdio, Streamable HTTP, and SSE. The shape is fixed at registration time (`command` for stdio, `url` plus `type` for remote).
- **Credential boundary**: stdio connectors receive credentials as environment variables; remote connectors build request headers from the `credential_headers` templates declared at registration, with `MCP_AUTHORIZATION` as the default `Authorization` header. Values are stored with AES-256-GCM in a separate file, and read APIs return key names and configuration state only.
- **Addressing**: callers address a registered connector id only. URLs, commands, and headers cannot be supplied at call time; they are declared at registration.

### Runtime status

`connector/status` reports the pool's actual state:

| Order | Condition | Status |
| --- | --- | --- |
| 1 | A live connection exists in the pool | `connected` |
| 2 | Otherwise | `disconnected` |

> Connections are established on first use. `connector/test` drops any cached connection and dials again, which makes it a usable health probe; its result carries `ok`, `tool_count`, and a `code` on failure.

## Error codes

Failures always arrive as the same error object: `code`, `message`, `details`, `retryable`, `request_id`. The full set of 11 codes, their required `details` keys, and HTTP statuses live in [Error codes](/en-US/docs/errors); this page only states the stability promise:

| Promise | Detail |
| --- | --- |
| New codes | Additive: they ship in the next prerelease, and callers keep working with a default branch |
| Removing or renaming a code | Breaking: upgrade in the same batch under the rules in the [upgrade and migration guide](/en-US/docs/upgrade) |
| `retryable` | Derived by the host from the code table; read the value, never infer it |
| `details` required keys | Only ever narrowed in a breaking change; adding optional keys is not a change |

## Non-goals (V1)

Hosted execution, multi-tenancy, high-availability orchestration, a marketplace review console, and signed hot updates are outside this SDK. Connector call policy, tool-domain trimming, conversation orchestration, and model calls belong to the application as well.
