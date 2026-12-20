// 各平台热搜解析器。每个解析器接收原始文本，返回 HotItem[]。

import type { HotItem } from "./types";

// ---------- 微博热搜 ----------
export function parseWeibo(text: string): HotItem[] {
  try {
    const j = JSON.parse(text);
    const list = j?.data?.realtime ?? [];
    return list
      .filter((x: any) => x && x.word)
      .map((x: any, i: number) => ({
        rank: i + 1,
        title: String(x.word).replace(/^#|#$/g, ""),
        hot: x.num,
        url: x.word_scheme ? `https://s.weibo.com/weibo?q=${encodeURIComponent(x.word)}` : undefined,
        extra: { label: x.label_name || undefined, iconDesc: x.icon_desc || undefined },
      }));
  } catch (e) {
    throw new Error(`weibo parse failed: ${(e as Error).message}`);
  }
}

// ---------- 百度热搜 ----------
// 百度热搜 HTML 内嵌多段包含 "word":"xxx" 的文本。直接抽取所有 word 即可（已按热度排序）。
export function parseBaidu(text: string): HotItem[] {
  const re = /"word":"((?:[^"\\]|\\.)*)"/g;
  const items: HotItem[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    let t = m[1];
    // 去转义
    t = t.replace(/\\"/g, '"').replace(/\\u([0-9a-fA-F]{4})/g, (_, h) =>
      String.fromCharCode(parseInt(h, 16))
    );
    if (t && !items.some((it) => it.title === t)) {
      items.push({ rank: items.length + 1, title: t });
    }
  }
  if (items.length === 0) throw new Error("baidu: no word found");
  return items;
}

// ---------- 知乎热榜 ----------
export function parseZhihu(text: string): HotItem[] {
  try {
    const j = JSON.parse(text);
    const list = j?.data ?? [];
    return list
      .filter((x: any) => x?.target?.title_area?.text)
      .map((x: any, i: number) => ({
        rank: i + 1,
        title: String(x.target.title_area.text),
        hot: x.target?.metrics_area?.text || undefined,
        url: x.target?.link?.url ? String(x.target.link.url) : undefined,
        extra: { excerpt: x.target?.excerpt_area?.text || undefined },
      }));
  } catch (e) {
    throw new Error(`zhihu parse failed: ${(e as Error).message}`);
  }
}

// ---------- RSS 通用（BBC / Google Trends） ----------
export function parseRss(text: string): HotItem[] {
  // 兼容 <title> 与 CDATA
  const itemRe = /<item[^>]*>([\s\S]*?)<\/item>/g;
  const titleRe = /<title[^>]*>([\s\S]*?)<\/title>/;
  const linkRe = /<link[^>]*>([\s\S]*?)<\/link>/;
  const items: HotItem[] = [];
  let m: RegExpExecArray | null;
  while ((m = itemRe.exec(text)) !== null) {
    const body = m[1];
    const tm = body.match(titleRe);
    if (!tm) continue;
    const title = decodeXml(tm[1].trim());
    const lm = body.match(linkRe);
    const link = lm ? decodeXml(lm[1].trim()) : undefined;
    if (title) items.push({ rank: items.length + 1, title, url: link });
  }
  if (items.length === 0) throw new Error("rss: no items found");
  return items;
}

// ---------- GitHub Trending ----------
export function parseGitHubTrending(text: string): HotItem[] {
  // 抓 repo 链接 href="/owner/repo"，过滤掉 sponsor/apps/trending 等非 repo 路径
  const linkRe = /href="\/([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+)"/g;
  const exclude = new Set([
    "sponsors", "apps", "trending", "topics", "collections", "events",
    "settings", "marketplace", "features", "explore", "orgs",
  ]);
  const seen = new Set<string>();
  const items: HotItem[] = [];
  let m: RegExpExecArray | null;
  while ((m = linkRe.exec(text)) !== null) {
    const repo = m[1];
    const owner = repo.split("/")[0].toLowerCase();
    if (exclude.has(owner) || exclude.has(repo.split("/")[0])) continue;
    if (seen.has(repo)) continue;
    seen.add(repo);
    items.push({ rank: items.length + 1, title: repo, url: `https://github.com/${repo}` });
  }
  if (items.length === 0) throw new Error("github trending: no repos found");
  return items.slice(0, 25);
}

// ---------- OpenClaw Releases ----------
export function parseOpenClawRelease(text: string): HotItem[] {
  try {
    const j = JSON.parse(text);
    if (!j || !j.tag_name) {
      throw new Error("invalid github release payload");
    }
    const tag = String(j.tag_name);
    const name = j.name ? String(j.name) : tag;
    const publishedAt = j.published_at ? String(j.published_at).slice(0, 10) : "";
    const body = j.body ? String(j.body).trim() : "";
    // 截取前 200 字摘要
    const summary = body ? body.replace(/\r\n/g, "\n").slice(0, 260) : "";

    return [
      {
        rank: 1,
        title: `OpenClaw Release: ${name} (${tag})`,
        url: j.html_url || `https://github.com/openclaw/openclaw/releases/tag/${tag}`,
        hot: publishedAt || undefined,
        extra: {
          tag,
          publishedAt,
          summary,
        },
      },
    ];
  } catch (e) {
    throw new Error(`openclaw release parse failed: ${(e as Error).message}`);
  }
}

// ---------- 工具 ----------
function decodeXml(s: string): string {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(parseInt(n, 10)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, n) => String.fromCodePoint(parseInt(n, 16)));
}

function decodeHtml(s: string): string {
  return s
    .replace(/<[^>]*>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
}
