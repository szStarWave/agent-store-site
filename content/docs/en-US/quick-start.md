# Quick start

> In one line: `npm i @flowy-agent-store/sdk`, start the store host inside your own process, browse and install assets, then call MCP tools directly.
>
> **As of 2026-12-05** the SDK neither ships nor downloads an executable. The host ships as an npm package loaded by the current process; the default `memory` transport binds no port, and only `ws` binds a loopback address.

---

## 1. Requirements

- **Node.js ≥ 22** (or Bun 1.1+)
- Any OS: the SDK is JavaScript only, with no native addon

---

## 2. Install

```bash
npm i @flowy-agent-store/sdk
```

One install brings four packages: `protocol` (type contracts and codecs), `client` (transports and subclients), `runtime-node` (the host), `sdk` (launch helpers and export utilities).

---

## 3. Start the host and browse the catalogue

```ts
import { launchHarness } from "@flowy-agent-store/sdk";

const harness = await launchHarness({
  client: { name: "my-app", version: "1.0.0" },
});

// Catalogue: every entry in the enabled marketplaces, with install state
const items = await harness.store.list();

// One kind only
const experts = await harness.store.search("", { kind: "agent" });
```

`launchHarness()` uses the **in-memory transport** by default: the SDK calls the host's method table directly and binds no port. The handshake follows the `fp-24` fingerprint, so `harness` is a connected `AppServerClient`.

---

## 4. Install an entry and read it in place

```ts
const outcome = await harness.store.install(items[0]);
if (!outcome.ok) throw new Error(outcome.errors.join("; "));

// Manifest: one absolute path, everything else POSIX-relative to root
const manifest = await harness.store.resources(outcome.snapshotId!);
// manifest.root / skills[] / personas[] / assets[] / connectors[]

// Need a portable directory? Hard links, zero extra bytes.
const materialized = await materializeInstalled(harness, outcome.snapshotId!, "./expert");
```

Skill bytes land as **hard links**: installing produces no second copy, and the immutable snapshot behind `root` stays the only source of bytes.

---

## 5. Connect an MCP server

```ts
// Register at start-up
const harness = await launchHarness({
  client: { name: "my-app", version: "1.0.0" },
  mcpServers: {
    github: { command: ["npx", "-y", "@modelcontextprotocol/server-github"] },
  },
});

// Or at runtime (stdio)
await harness.connectors.register({
  name: "filesystem",
  transport: { type: "stdio", command: "npx", args: ["-y", "@modelcontextprotocol/server-filesystem", "/data"] },
});

// Probe, then call
await harness.connectors.test("filesystem");
const result = await harness.connectors.call("filesystem", "read_file", { path: "/data/README.md" });
```

For servers that need auth: `connectors.setCredentials()` stores values encrypted with AES-256-GCM (reads return key names only), or `connectors.authStart()` runs the browser OAuth flow. Credentials are injected into the child process environment on every launch.

---

## 6. Lifecycle and the data directory

```ts
await harness.close(); // stop the host, remove a temp data dir; idempotent
```

- No `dataDir` → a temp directory, deleted on `close()`
- `dataDir` given → yours, never deleted (`harness.host.ownsDataDir` says whose it is)
- Need an endpoint another process can reach → `transport: "ws"` (loopback only)

---

## 7. FAQ

| Symptom | Answer |
| --- | --- |
| I want a GUI workbench / chat window | That is the **Flowy desktop app**, not the SDK. The SDK is a resource host for callers that bring their own agent |
| `EADDRINUSE` / firewall prompt | The default memory transport binds no port; only `transport: "ws"` listens on loopback |
| Model calls return 401 | The SDK runs no agent and calls no model; keys and inference live in your app |
| Data directory already in use | One host instance per `dataDir` |

---

## 8. Next

- [TypeScript SDK](/en-US/docs/typescript-sdk) — the full client surface and `store.resources`
- [SDK examples](/en-US/docs/examples-sdk) — end-to-end patterns
- [Plugins & marketplace](/en-US/docs/plugins-market) — market sources, teams, private connectors
- [Compatibility](/en-US/docs/compatibility) — platforms and pack formats
- [Upgrade & migration](/en-US/docs/upgrade) — moving off the binary-era releases
