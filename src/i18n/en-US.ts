const enUS = {
  nav: {
    market: "Market",
    docs: "Docs",
    download: "Install",
    github: "GitHub",
    themeLight: "Light",
    themeDark: "Dark",
    lang: "Language",
  },
  footer: {
    tagline: "A local-first agent runtime, delivered as an SDK.",
    docs: "Docs",
    resources: "Resources",
    releases: "npm packages",
    github: "GitHub",
    copyright:
      "© Flowy Agent Store contributors. Designed and built with a local-first architecture.",
  },
  landing: {
    eyebrow: "Local-first · In-process runtime",
    heroBadge: "Open source on GitHub · Permissive license",
    heroTitle: "Drop the agent runtime into the app you already have",
    heroSubtitle:
      "One npm install. The host runs inside your own process — no child process, no port, no native binary. Experts, skills, and connectors install into a local directory as immutable snapshots, and credentials and session state never leave the machine.",
    heroCtaStart: "Get Started Now",
    heroCtaDocs: "System Documentation",
    heroCtaMarket: "Explore Marketplace",
    heroShotsLabel: "Workbench screenshot carousel",
    heroShotZoom: "Click to enlarge",
    heroShotClose: "Close preview",
    heroShots: {
      chat: "Chat workbench: unified timeline streaming chain-of-thought, tool calls, and structured responses",
      experts: "Expert center: scenario-based expert discovery with one-click installation and snapshot pinning",
      skills: "Atomic skill library: ready-to-use tool capabilities mounted dynamically on demand",
      connectors: "System connectors: seamless MCP integrations with physical credential isolation",
      settings: "Global settings: multi-model routing, theme preferences, and App Server runtime flags",
    },
    metrics: [
      { value: "403", label: "Curated Expert Agents", desc: "Covering coding, data analysis, copywriting, and DevOps" },
      { value: "1,889", label: "Atomic Tool Skills", desc: "Out-of-the-box tool capabilities mounted dynamically by agents" },
      { value: "476", label: "MCP Connectors", desc: "Seamless bridge to external tools, repositories, and enterprise databases" },
      { value: "100%", label: "Local Data Sovereignty", desc: "Session history, runtime state, and secrets physically stay on your machine" },
      { value: "0", label: "Native Binaries", desc: "The host is TypeScript running in your Node process; nothing to download per platform" },
    ],
    workflow: {
      tag: "Getting Started",
      title: "Three Steps to Wire the Host Into Your App",
      subtitle: "From install to a real call usually takes a few minutes.",
      step1: {
        badge: "01 · Install",
        title: "Install the SDK and start the in-process host",
        desc: "After npm i @flowy-agent-store/sdk, call launchHarness(): the host starts inside the current process, claims a loopback port, and completes the protocol handshake.",
      },
      step2: {
        badge: "02 · Assemble",
        title: "Materialize market assets as local snapshots",
        desc: "store.install() imports experts, skills, and connectors into the local directory. Before writing it rejects path traversal and symlink escapes, then pins the result by content digest.",
      },
      step3: {
        badge: "03 · Execute",
        title: "Planned DAG orchestration and event replay",
        desc: "Multiple agents schedule through a deterministic DAG, streaming reasoning, tool calls, and structured artifacts; every step lands in an event log that replays with 100% determinism.",
      },
    },
    features: {
      tag: "Architecture",
      title: "Engineered for Reliability, Security & High Concurrency",
      subtitle: "Dropping cloud dependencies and brittle prompt chains for a production-grade local-first foundation.",
      items: [
        {
          tag: "Security",
          title: "Local-First & Absolute Data Sovereignty",
          desc: "All reasoning scheduling, private codebase audits, and filesystem I/O execute strictly within your local machine. No session telemetry is uploaded.",
        },
        {
          tag: "Runtime",
          title: "In-process host, zero native dependencies",
          desc: "The host is TypeScript running in your Node process at roughly 220 KB, replacing a 142 MiB executable per platform; no child process, no cross-process IPC, no per-platform packaging.",
        },
        {
          tag: "Orchestration",
          title: "Fixed Rosters & Planned DAG Engine",
          desc: "Leader planning generates deterministic DAGs with fine-grained concurrency, localized retries, and dynamic re-planning, avoiding chaotic conversational loops.",
        },
        {
          tag: "Hermetic Sandbox",
          title: "Immutable Asset Snapshots (PluginSnapshot)",
          desc: "Marketplace packages undergo strict path-traversal and symlink defense before being pinned by SHA-256 digest, insulating executions from upstream drift.",
        },
        {
          tag: "Secret Vault",
          title: "Isolated Credential Enclave & Masking",
          desc: "Connectors use secret:<KEY> references backed by the local secure store. Protocols and callers only ever see status and masked values, never plaintext.",
        },
        {
          tag: "Determinism",
          title: "Event Sourcing (CQRS) & Full Replayability",
          desc: "An append-only event stream serves as the single source of truth. All sessions, DAG transitions, and artifacts are derived projections with 100% deterministic replay.",
        },
      ],
    },
    ecosystem: {
      tag: "Open Ecosystem",
      title: "Broad Support for Leading LLMs & Open Protocols",
      subtitle: "Integrate top-tier cloud models, private local inference backends, and standard tool protocols with zero vendor lock-in.",
      modelsTag: "Supported LLMs & Local Inference Engines",
      standardsTag: "Standards & Component Formats",
      devsTag: "Developer Tools & Automation Integration",
    },
    install: {
      title: "Install & get started",
      subtitle:
        "One npm package is all it takes: the store host runs inside your process — no child process, no port, no native binary.",
      npmHint: "Install the SDK (dependencies resolve automatically; no build toolchain, nothing to download):",
      npmNote:
        "launchHarness() starts the in-process host and returns a connected client; close() shuts the host down and removes the temp data directory.",
      version: "Current version {{version}}, matching what is published on npm.",
      docs: "Read the TypeScript SDK docs",
      copy: "Copy command",
    },
    faq: {
      title: "Frequently asked questions",
      items: {
        q1: {
          q: "What are the boundaries of the local-first architecture?",
          a: "Task execution, credentials, and runtime session state reside strictly on the local host. Cloud interactions are limited to querying market catalog metadata, checking versions, and fetching asset packages. The system includes no remote execution engines and uploads no runtime telemetry.",
        },
        q2: {
          q: "Which operating systems and runtimes are supported?",
          a: "It ships as an npm package and requires Node.js ≥ 22, so Windows, macOS, and Linux all work. There are no per-platform executables any more, and the host only listens on 127.0.0.1 by default.",
        },
        q3: {
          q: "Does the host expose a port or require a login?",
          a: "The default transport is memory — in-process calls with no port at all. With transport: \"ws\" it still binds loopback only and performs no user authentication; if you need to expose it, put your own auth and gateway in front.",
        },
        q4: {
          q: "What asset formats and upstream sources can be imported?",
          a: "The importer supports CodeBuddy plugins as well as WorkBuddy skills and connector packages. Assets are converted into immutable local directory snapshots, after which they are indexed and runnable. Resources with unconfirmed licensing are excluded from public distribution.",
        },
      },
    },
    cta: {
      title: "Drop the agent runtime into your app",
      subtitle:
        "One npm install, the host inside your process, and your data staying on your machine.",
      primary: "Get started",
      secondary: "Install the SDK",
    },
  },
  market: {
    title: "Resource Market",
    subtitle: "Explore and search expert personas, atomic skills, and external system connectors.",
    updated: "Last updated: {{date}}",
    searchPlaceholder: "Search by name, description, or tag…",
    tabs: {
      experts: "Experts",
      skills: "Skills",
      connectors: "Connectors",
    },
    empty: "No matching resources found.",
    emptyHint: "Adjust search keywords or switch category tabs to retry.",
  },
  docs: {
    title: "Docs",
    subtitle: "System architecture, quick start guides, TypeScript SDK references, and developer specifications.",
    onThisPage: "On this page",
    backToDocs: "Back to documentation",
    notFound: "Document not found",
    notFoundBody: "Verify the requested URL path or return to the documentation home page.",
    sections: {
      quickStart: "Quick start",
      cli: "CLI usage",
      pluginsMarket: "Plugins & Market",
      typescriptSdk: "TypeScript SDK reference",
      examplesSdk: "SDK examples",
      upgrade: "Upgrade & migration",
      changelog: "Changelog",
      configuration: "Configuration",
      architecture: "Architecture",
      compatibility: "Compatibility matrix",
      errors: "Error codes",
    },
  },
  common: {
    notFound: "Page not found",
    home: "Back to home",
  },
};

export type Resources = typeof enUS;
export default enUS;
