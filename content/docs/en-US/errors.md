# Error codes

Every failure from the host returns one error object: five fixed fields, and only `code` is a stable branch key.

| Field | Type | Meaning |
| --- | --- | --- |
| `code` | string | Stable error code; the only reliable branch key |
| `message` | string | Human-readable description whose wording changes with locale and context |
| `details` | object | Code-specific required fields, empty object when there are none |
| `retryable` | boolean | Retry hint derived by the host from the code table |
| `request_id` | string | Host-generated correlation id; the log lines for this failure start with it |

```jsonc
{
  "code": "connector_unreachable",
  "message": "linear: fetch failed",
  "details": { "connector_id": "linear", "cause_kind": "ECONNREFUSED", "method": "connector/call" },
  "retryable": true,
  "request_id": "req_7c1a2e9b"
}
```

- **Branch on `code`, never match `message`.** `message` is for humans and changes with locale, release, and connector implementation; a `switch` writes `code` only.
- **`retryable` is derived by the host.** Only `timeout` and `connector_unreachable` are `true`, the other codes are `false`. Callers follow that value instead of guessing from the code.
- **`request_id` is how you find the logs.** The host's own failure log lines start with the same id, so searching it returns the full context of that failure; quote the `request_id` when reporting a problem.
- **`details` required keys depend on the code** (see the table below). A code may carry extra keys on different methods, but the required keys are always present.

## Code table

| `code` | Meaning | Required `details` keys | `retryable` | HTTP status |
| --- | --- | --- | --- | --- |
| `not_found` | The entity does not exist | `entity`, `id`, `method` | `false` | 404 |
| `invalid_params` | Missing or invalid parameters | `field`, `method` | `false` | 400 |
| `conflict` | State conflict (version or idempotency key mismatch) | `entity`, `expected`, `actual` | `false` | 409 |
| `timeout` | The call timed out | `method`, `timeout_ms` | `true` | 504 |
| `connector_unreachable` | The connector process or endpoint is unreachable | `connector_id`, `cause_kind` | `true` | 502 |
| `connector_error` | The connector returned an error | `connector_id`, `tool`, `rpc_code` | `false` | 502 |
| `authorization_required` | The connector needs authorization | `connector_id`, `reason` | `false` | 401 |
| `unsupported_operation` | The method or transport face does not support this | `method`, `transport` | `false` | 405 |
| `unauthorized` | The host enforces token checks and the request carried no token or the wrong one | `phase` | `false` | 401 |
| `internal_error` | Internal host failure | `method`, `error_name` | `false` | 500 |
| `parse_error` | The request body is not valid JSON | `phase` | `false` | 400 |

The `retryable` column is exactly what the host puts in the error object, so you can compare against it directly. The HTTP status is the status the same failure returns over the HTTP route face; over WebSocket the error object carries the same information.

## Codes that are not errors

`created`, `removed`, `io_error`, and `no_preset` are codes, but they are not error codes. They appear in the results of `install/run` and `install/uninstall`: one outcome per component, where `outcomes[].code` records what happened to that component (`install/status` lists installed components and carries no outcome code). That record rides a success result — read the component-level `ok` for pass or fail and `message` for the reason — with no error envelope around it and no `details` contract.

So `io_error` means "this component never reached the disk" and `no_preset` means "this agent was recorded as a path and no preset was created". Neither belongs in the code table above, and neither should be a branch key or a log search term. To diagnose an install problem, start with `outcomes[]` in the result: the entries with `ok: false` are the components that failed, `message` says why, and `errors[]` summarises them. Only a failure of the method contract itself (parameters, authorization, timeout) arrives as an error envelope.

## Diagnosing a failure

1. **Start with `request_id`.** Search the host logs for it; the whole context of one failure sits in the same batch of lines.
2. **Then classify by `code`.** Caller problems (`invalid_params`, `unauthorized`, `parse_error`) mean fixing the request; environment problems (`connector_unreachable`, `timeout`) mean checking the connector process; host problems (`internal_error`) mean reporting a bug with the `request_id`. `authorization_required` needs a human step: re-authorize, then send the request again.
3. **Finally look at the entity ids in `details`.** `entity`, `id`, `connector_id`, and `tool` narrow it to one object; `field` names the exact parameter.

| Symptom | Field to look at | Common cause |
| --- | --- | --- |
| One method fails every time with the same code | `code`, `details.method` | Wrong parameter shape or method name; align with the type definitions |
| Intermittent failures with no obvious pattern | `request_id` | Two requests hit different states; check the logs for each id |
| Connector-related failure | `details.connector_id`, `details.cause_kind` | Connector process not running, wrong endpoint, expired credentials |
| Any 401-style failure | `details.phase` | Missing or wrong token; the default loopback host checks no token, so first confirm the host enables the check |

## Retry guidance

- Only `timeout` and `connector_unreachable` are `retryable: true`. Retry them with exponential backoff (a few hundred milliseconds to a few seconds, with a cap on attempts) and give the overall call a timeout budget.
- Do not retry the other codes automatically. Bad parameters, state conflicts, and missing permissions produce the same result however many times you send them, and retrying only adds load.
- `unauthorized` is not a retry but a re-authorization: obtain a correct token, then send the request again.
- Before retrying `connector_unreachable`, confirm the connector is alive. `connector/test` drops any cached connection and dials again; its result carries `ok`, `tool_count`, and a `code` on failure.

## See also

- [Compatibility matrix](/en-US/docs/compatibility): the stability promise for error codes and which codes count as breaking.
- [TypeScript SDK reference](/en-US/docs/typescript-sdk): the `AppServerError` fields and the `isRetryableError()` helper.
