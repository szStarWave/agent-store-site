import siteConfig from "@generated/docusaurus.config";

import release from "../../content/release.json";

/**
 * 对外宣布的版本号。
 *
 * 单一真源是 `content/release.json`；它必须等于 `agent-store-sdk` 的
 * `packages/protocol/package.json`，由那个仓的 `check:release-sync` 校验。
 * 本站只负责把同一个数展示给访问者。
 */
export const RELEASE_VERSION: string = release.version;

/** SDK 的源码仓库。导航、页脚的 GitHub 入口与首页徽章都指向它。 */
const GITHUB_REPO = "szStarWave/agent-store-sdk";

/**
 * 本站的规范外网源。
 *
 * 用在「复制到别处之后仍需有效」的地方。交给 Agent 的提示词可能很久以后才在另一台机器上执行，
 * 因此不能带上页面当时所在的源：那可能是本地 dev server，或带签名 `eo_token`、会过期的
 * EdgeOne 预览域名。
 */
export const SITE_ORIGIN = "https://agent-store.flowyaipc.cn";

export function githubUrl(): string {
  return `https://github.com/${GITHUB_REPO}`;
}

/** 当前站点的 base 路径（`/` 或 `/<repo>/`），取自 Docusaurus 的 baseUrl。 */
function siteBase(): string {
  const base = siteConfig.baseUrl || "/";
  return base.endsWith("/") ? base : `${base}/`;
}

/** `static/` 下静态文件的站内地址（自动带上 base 路径，子路径部署可用）。 */
export function staticAssetUrl(file: string): string {
  return `${siteBase()}${file.replace(/^\/+/, "")}`;
}
