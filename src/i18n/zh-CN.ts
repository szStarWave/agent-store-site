const zhCN = {
  nav: {
    market: "市场",
    docs: "文档",
    download: "安装",
    github: "GitHub",
    themeLight: "浅色",
    themeDark: "深色",
    lang: "语言",
  },
  footer: {
    tagline: "本地优先的智能体运行时 SDK。",
    docs: "文档",
    resources: "资源",
    releases: "npm 包",
    github: "GitHub",
    copyright: "© Flowy Agent Store 贡献者。遵循本地优先原则设计与构建。",
  },
  landing: {
    eyebrow: "本地优先 · 进程内运行时",
    heroBadge: "GitHub 开源 · 遵循宽松协议",
    heroTitle: "把 Agent 运行时装进你已有的应用",
    heroSubtitle:
      "npm 一行安装。宿主运行在你的进程内——没有子进程、不占端口、不携带任何原生二进制。专家、技能与连接器以不可变快照装进本地目录，凭据与会话状态全程不出本机。",
    heroCtaStart: "立即快速开始",
    heroCtaDocs: "查阅系统文档",
    heroCtaMarket: "探索资源市场",
    heroShotsLabel: "工作台界面实拍轮播",
    heroShotZoom: "点击查看大图",
    heroShotClose: "关闭预览",
    heroShots: {
      chat: "会话工作台：统一时间线流式呈现思维链思考、工具调用与交互响应",
      experts: "专家中心：多业务场景按需检索专家与专家组，支持一键安装与快照固化",
      skills: "原子技能库：开箱即用原子能力扩展，由 Agent 按需智能挂载调用",
      connectors: "系统连接器：无缝接入外部 MCP 服务，密钥物理隔离与凭据状态可见",
      settings: "全局配置面板：管理多模型供应商、深浅主题切换与 App Server 运行参数",
    },
    metrics: [
      { value: "403", label: "预置专家角色", desc: "覆盖开发、分析、文案、运维等多领域专业 Agent" },
      { value: "1,889", label: "扩展原子技能", desc: "开箱即用的工具扩展，由 Agent 按需智能挂载" },
      { value: "476", label: "MCP 系统连接器", desc: "无缝对接外部系统、开发工具与企业私有数据" },
      { value: "100%", label: "本地数据主权", desc: "对话历史、执行状态与机要凭据物理驻留本机" },
      { value: "0", label: "原生二进制依赖", desc: "宿主以 TypeScript 运行在 Node 进程内，无需下载任何平台可执行文件" },
    ],
    workflow: {
      tag: "上手路径",
      title: "三步把宿主接进你的应用",
      subtitle: "从安装到跑通第一条真实调用，通常只需要几分钟。",
      step1: {
        badge: "01 · 安装",
        title: "装 SDK 并启动进程内宿主",
        desc: "npm i @flowy-agent-store/sdk 后调用 launchHarness()：宿主在当前进程内启动，自动分配 loopback 端口并完成协议握手。",
      },
      step2: {
        badge: "02 · 装配",
        title: "把市场资源装成本地快照",
        desc: "store.install() 将专家、技能与连接器导入本地目录。写入前做路径穿越与符号链接逃逸校验，并以内容摘要固化为不可变快照。",
      },
      step3: {
        badge: "03 · 执行",
        title: "计划 DAG 编排与事件回放",
        desc: "多 Agent 通过有向无环图确定性调度，流式返回思考过程、工具调用与结构化产物；每一步写入事件日志，可 100% 确定性回放。",
      },
    },
    features: {
      tag: "技术底座",
      title: "为可靠、安全、高并发而生的系统架构",
      subtitle: "摆脱云端依赖与脆弱编排，构筑面向生产环境的本地优先底座。",
      items: [
        {
          tag: "数据安全",
          title: "本地优先与绝对数据主权",
          desc: "全链路推理调度、私有代码库分析与业务文件 I/O 严格封闭于本机工作区。系统不上传任何会话遥测数据，从根源消除隐私外泄隐患。",
        },
        {
          tag: "运行时",
          title: "进程内宿主，零原生依赖",
          desc: "宿主以 TypeScript 运行在你的 Node 进程内，体积约 220 KB，替代原先每平台 142 MiB 的可执行文件；不再有子进程、跨进程 IPC 或平台分发差异。",
        },
        {
          tag: "协同演进",
          title: "固定成员与 Planned DAG 编排",
          desc: "引入 Leader 规划上下文与确定性执行图。步骤支持细粒度并行、失败局部重试与动态重新规划（Re-planning），告别无序对话死循环。",
        },
        {
          tag: "隔离沙箱",
          title: "不可变资产快照（PluginSnapshot）",
          desc: "市场资产导入时进行严苛的路径穿越与符号链接逃逸防御，并基于 SHA-256 内容摘要生成快照。执行期任务强锁定快照实例，免疫外部漂移。",
        },
        {
          tag: "机要隔离",
          title: "凭据机要区与物理脱敏",
          desc: "连接器采用 secret:<KEY> 间接引用，敏感密钥加密托管于本地系统安全存储中。协议层与调用方只拿到配置状态与掩码，杜绝明文泄露。",
        },
        {
          tag: "确定性",
          title: "事件溯源（CQRS）与完整回放",
          desc: "单向追加写入事件日志作为系统唯一真实来源。会话状态、DAG 流转及产物均为事件投影，任何历史任务均可 100% 确定性还原。",
        },
      ],
    },
    ecosystem: {
      tag: "开放生态",
      title: "全面拥抱主流大模型与开放协议",
      subtitle: "适配国内外主流云端模型、私有化本地推理引擎与开放工具协议，自由组合不受厂商绑定。",
      modelsTag: "主流大模型与本地推理后端",
      standardsTag: "遵循的标准与资产规范",
      devsTag: "多端开发者与自动化集成",
    },
    install: {
      title: "安装与快速开始",
      subtitle:
        "一个 npm 包即可开始：商店宿主运行在你的进程内——没有子进程、不占端口、不携带原生二进制。",
      npmHint: "安装 SDK（依赖自动解析，无需构建工具链，也不需要下载任何可执行文件）：",
      npmNote:
        "launchHarness() 启动内置宿主并返回已握手的客户端；close() 关闭宿主并清理临时数据目录。",
      version: "当前版本 {{version}}，与 npm 上发布的包一致。",
      docs: "查看 TypeScript SDK 文档",
      copy: "复制命令",
    },
    faq: {
      title: "常见问题解答",
      items: {
        q1: {
          q: "本地优先架构的隔离边界是什么？",
          a: "任务执行、认证凭据与运行时会话状态严格保留在本地主机；云端通道仅用于拉取市场目录元数据、查询版本号与获取资源包。系统不包含远程执行节点，也不上传任何运行遥测数据。",
        },
        q2: {
          q: "支持哪些操作系统与运行环境？",
          a: "以 npm 包分发，要求 Node.js ≥ 22：Windows、macOS 与 Linux 均可运行，不再有按平台分发的可执行文件。宿主默认只监听 127.0.0.1 的 loopback 地址。",
        },
        q3: {
          q: "宿主会对外暴露端口或需要登录吗？",
          a: "默认 transport 为 memory，进程内直接调用，连端口都不占用；改用 transport: \"ws\" 时也只绑定本机回环地址，不做用户鉴权。若要对外提供服务，应由你的应用自行加一层鉴权与网关。",
        },
        q4: {
          q: "支持导入哪些第三方资产与源格式？",
          a: "支持导入 CodeBuddy 插件以及 WorkBuddy 技能与连接器包。资源导入时将转为不可变快照写入本地目录，完成索引后即可参与任务调度。未经授权或协议不明确的资产不予纳入公开分发库。",
        },
      },
    },
    cta: {
      title: "把运行时装进你的应用",
      subtitle: "一行 npm 安装，宿主跑在你的进程里，数据留在本机。",
      primary: "快速开始",
      secondary: "安装 SDK",
    },
  },
  market: {
    title: "资源市场",
    subtitle: "集中检索与浏览专家定义、原子技能与外部系统连接器。",
    updated: "数据更新于 {{date}}",
    searchPlaceholder: "检索名称、功能描述或标签…",
    tabs: {
      experts: "专家",
      skills: "技能",
      connectors: "连接器",
    },
    empty: "未检索到匹配的资源条目。",
    emptyHint: "请调整检索关键词，或切换上方资源类型重新筛选。",
  },
  docs: {
    title: "文档",
    subtitle: "系统架构、快速开始、TypeScript SDK 与开发者参考规范。",
    onThisPage: "本页目录",
    backToDocs: "返回文档首页",
    notFound: "未找到目标文档",
    notFoundBody: "请确认请求的 URL 路径是否正确，或返回文档首页查阅目录。",
    sections: {
      quickStart: "快速开始",
      cli: "命令行用法",
      pluginsMarket: "插件与市场",
      typescriptSdk: "TypeScript SDK 接口",
      examplesSdk: "SDK 示例",
      upgrade: "升级与迁移",
      changelog: "变更日志",
      configuration: "配置文件",
      architecture: "架构说明",
      compatibility: "兼容性矩阵",
      errors: "错误码参考",
    },
  },
  common: {
    notFound: "页面不存在",
    home: "返回首页",
  },
};

export type Resources = typeof zhCN;
export default zhCN;
