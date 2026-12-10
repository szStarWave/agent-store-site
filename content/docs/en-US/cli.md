# Command line (flowy-agent-store-node)

`@flowy-agent-store/runtime-node` ships a standalone entry point, `flowy-agent-store-node`, which starts the host without writing code and lets an external client connect over loopback WebSocket.

```bash
npx @flowy-agent-store/runtime-node --host 127.0.0.1 --port 8787 --data-dir .agent-store
```

## Starting the host

| Option | Description | Default |
| --- | --- | --- |
| `--host <ip>` | Bind address | `127.0.0.1` |
| `--port <n>` | Listening port; `0` lets the system assign one | `8787` |
| `--data-dir <dir>` | Data directory | config file or `.agent-store` |
| `--config <file>` | Config file path | `config.toml` beside the data directory, else the one in the config directory |
| `--auth-token <token>` | Enables auth; prefer `FLOWY_AGENT_STORE_AUTH_TOKEN` | none |
| `--mcp-servers <file>` | Connector declaration file | `[mcp] file`, or `mcp.json` beside `config.toml` |

The declaration file is a JSON object keyed by connector id:

```json
{
  "docs": { "url": "https://example.com/mcp", "type": "streamableHttp" },
  "local": { "command": ["node", "server.mjs"], "env": { "TOKEN": "${TOKEN}" } }
}
```

## What it prints at startup

Once the port is bound, the host writes one JSON line to stdout:

```json
{"agent_store":"listening","runtime":"node","auth":"disabled-local","host":"127.0.0.1","port":8787,"protocol_version":"fp-24","url":"http://127.0.0.1:8787/"}
```

A caller treats the line containing `agent_store: "listening"` as the readiness signal and reads `port` and `protocol_version` from it. The fingerprint must match the client exactly; a mismatch fails the handshake.

## Connecting

An external client connects to `ws://127.0.0.1:<port>/api/app-server/ws`. The HTTP route table serves health checks, asset reads, and read-only queries.

```ts
const transport = new WebSocketTransport(`ws://127.0.0.1:${port}/api/app-server/ws`);
```

## Examples

```bash
# Let the system assign a port when the default is taken
flowy-agent-store-node --port 0

# Fixed data directory, shared across processes
flowy-agent-store-node --data-dir /var/lib/agent-store

# Register connectors at startup
flowy-agent-store-node --mcp-servers ./mcp.json
```

## Shutdown and signals

`SIGINT` and `SIGTERM` close gracefully: connections are dropped, spawned connector processes stop, the port is released, and the data directory stays.

## Notes

- One data directory belongs to one host instance; concurrent writers on the same directory are not supported;
- The default bind address is loopback. Binding a non-loopback address adds no authentication, so any client on the network can call host methods; use it only on a controlled network;
- The command line takes no credential arguments. Credentials are written to the encrypted store through `connector/credential/set`.
