# 错误码参考

宿主的每次失败都返回同一个错误对象：五个固定字段，其中只有 `code` 是稳定的分支依据。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `code` | string | 稳定的错误码，唯一可靠的分支依据 |
| `message` | string | 人类可读的描述，措辞随语言与上下文变化 |
| `details` | object | 该码约定必填的补充字段，没有补充时为空对象 |
| `retryable` | boolean | 宿主按码表派生的重试建议 |
| `request_id` | string | 宿主生成的关联 id，同一次失败的日志以它打头 |

```jsonc
{
  "code": "connector_unreachable",
  "message": "linear: fetch failed",
  "details": { "connector_id": "linear", "cause_kind": "ECONNREFUSED", "method": "connector/call" },
  "retryable": true,
  "request_id": "req_7c1a2e9b"
}
```

- **按 `code` 分支，不要匹配 `message`。** `message` 是给人看的，随语言、版本与连接器实现变化；`switch` 只写 `code`。
- **`retryable` 由宿主派生。** 只有 `timeout` 与 `connector_unreachable` 为 `true`，其余为 `false`。调用方按这个值决定是否重试，不要自己按码猜。
- **`request_id` 用来对日志。** 宿主自己的失败日志以同一个 id 打头，拿它检索就能看到这次失败的完整上下文；报障时贴 `request_id` 即可。
- **`details` 的必填键随码而定**（见下表）。同一个码在不同方法上可以带额外键，但必填键一定在。

## 码表

| `code` | 含义 | `details` 必填键 | `retryable` | HTTP 状态 |
| --- | --- | --- | --- | --- |
| `not_found` | 实体不存在 | `entity`、`id`、`method` | `false` | 404 |
| `invalid_params` | 参数缺失或不合法 | `field`、`method` | `false` | 400 |
| `conflict` | 状态冲突（版本或幂等键不匹配） | `entity`、`expected`、`actual` | `false` | 409 |
| `timeout` | 调用超时 | `method`、`timeout_ms` | `true` | 504 |
| `connector_unreachable` | 连接器进程或端点不可达 | `connector_id`、`cause_kind` | `true` | 502 |
| `connector_error` | 连接器返回错误 | `connector_id`、`tool`、`rpc_code` | `false` | 502 |
| `authorization_required` | 连接器需要授权 | `connector_id`、`reason` | `false` | 401 |
| `unsupported_operation` | 该方法或该传输面不支持 | `method`、`transport` | `false` | 405 |
| `unauthorized` | 宿主开启了令牌校验，请求没带或带错令牌 | `phase` | `false` | 401 |
| `internal_error` | 宿主内部异常 | `method`、`error_name` | `false` | 500 |
| `parse_error` | 请求体不是合法 JSON | `phase` | `false` | 400 |

`retryable` 列即宿主在错误对象里给出的值，可直接对照。HTTP 状态是同一失败经 HTTP 路由面返回时的状态码；走 WebSocket 时由错误对象承担同样的信息。

## 不是错误码的码

`created`、`removed`、`io_error`、`no_preset` 也是码，但不是错误码。它们出现在 `install/run`、`install/uninstall` 的结果里：每个组件一条 outcome，`outcomes[].code` 记这次对该组件做了什么（`install/status` 列的是已装组件，没有 outcome 码）。这条记录走的是成功结果——失败与否看组件级 `ok`，原因看 `message`——外层没有错误信封，也没有 `details` 契约。

因此 `io_error` 说的是「这个组件没落到磁盘」，`no_preset` 说的是「这个 agent 只登记了路径、没建预设」，两者都不在上面的码表里，也不该按错误码分支或按码查日志。排查安装问题时先看结果里的 `outcomes[]`：`ok: false` 的那几条才是失败的组件，`message` 带原因，`errors[]` 是它们的摘要。只有方法契约层面失败（参数、权限、超时）才走错误信封。

## 排查流程

1. **先看 `request_id`。** 拿它去宿主日志里检索，一次失败的全部上下文都在同一批日志行里。
2. **再按 `code` 归类。** 调用方问题（`invalid_params`、`unauthorized`、`parse_error`）改请求本身；环境问题（`connector_unreachable`、`timeout`）查连接器进程；宿主问题（`internal_error`）带上 `request_id` 报障。`authorization_required` 需要人工介入：重新授权后再发请求。
3. **最后看 `details` 里的实体 id。** `entity`、`id`、`connector_id`、`tool` 把范围缩到具体对象；`field` 指出具体参数。

| 症状 | 该看哪个字段 | 常见原因 |
| --- | --- | --- |
| 同一个方法每次都失败，码不变 | `code`、`details.method` | 参数形状或方法名写错，先对齐类型定义 |
| 时好时坏，看不出规律 | `request_id` | 两次请求命中了不同状态，按 id 分别查日志 |
| 连接器相关失败 | `details.connector_id`、`details.cause_kind` | 连接器进程没起、端点地址错、凭据过期 |
| 401 一类失败 | `details.phase` | 没带令牌或令牌错误；默认回环宿主不校验令牌，先确认宿主是否开了校验 |

## 重试建议

- `retryable: true` 只有 `timeout` 与 `connector_unreachable` 两个码。用指数退避重试（首次退避几百毫秒，退避上限几秒，总次数设限），并给整体调用设一个总超时。
- 其余码不要自动重试。参数错、状态冲突、权限不足重试多少次都是同一个结果，只会放大负载。
- `unauthorized` 不是重试而是重新授权：换用一个正确的令牌再发请求。
- `connector_unreachable` 重试前先确认连接器还活着。`connector/test` 可以丢弃缓存连接后重新探测，它的结果里带 `ok`、`tool_count` 与失败时的 `code`。

## 另见

- [兼容性矩阵](/zh-CN/docs/compatibility)：错误码的稳定性承诺，与哪些码属于破坏性变更。
- [TypeScript SDK 接口参考](/zh-CN/docs/typescript-sdk)：`AppServerError` 的字段与 `isRetryableError()` 判定工具。
