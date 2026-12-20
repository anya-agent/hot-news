// 各数据源定义 + 抓取编排

import { fetchText } from "./http";
import type { Snapshot, SourceResult, HotItem } from "./types";
import { parseWeibo, parseBaidu, parseZhihu, parseRss, parseGitHubTrending, parseOpenClawRelease } from "./parsers";

interface SourceDef {
  key: string;
  name: string;
  url: string;
  headers?: Record<string, string>;
  parse: (text: string) => HotItem[];
}

const SOURCES: SourceDef[] = [
  {
    key: "weibo",
    name: "微博热搜",
    url: "https://weibo.com/ajax/side/hotSearch",
    headers: { Referer: "https://weibo.com/" },
    parse: parseWeibo,
  },
  {
    key: "baidu",
    name: "百度热搜",
    url: "https://top.baidu.com/board?tab=realtime",
    parse: parseBaidu,
  },
  {
    key: "zhihu",
    name: "知乎热榜",
    url: "https://www.zhihu.com/api/v3/feed/topstory/hot-list-web?limit=30&desktop=true",
    headers: { "x-api-version": "3.0.91" },
    parse: parseZhihu,
  },
  {
    key: "bbc",
    name: "BBC World",
    url: "https://feeds.bbci.co.uk/news/world/rss.xml",
    parse: parseRss,
  },
  {
    key: "googletrends",
    name: "Google Trends",
    url: "https://trends.google.com/trending/rss?geo=US",
    parse: parseRss,
  },
  {
    key: "githubtrending",
    name: "GitHub Trending",
    url: "https://github.com/trending",
    parse: parseGitHubTrending,
  },
  {
    key: "openclaw",
    name: "OpenClaw Release",
    url: "https://api.github.com/repos/openclaw/openclaw/releases/latest",
    parse: parseOpenClawRelease,
  },
];

function today(): string {
  // 本地（Asia/Shanghai）日期
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

async function runSource(def: SourceDef): Promise<SourceResult> {
  const res: SourceResult = { name: def.name, enabled: true, items: [] };
  try {
    const text = await fetchText(def.url, def.headers);
    res.items = def.parse(text);
  } catch (e) {
    res.error = (e as Error).message;
  }
  return res;
}

export async function fetchAll(enabledKeys?: Set<string>): Promise<Snapshot> {
  const active = SOURCES.filter((s) => !enabledKeys || enabledKeys.has(s.key));
  const sources: Record<string, SourceResult> = {};
  // 并发抓取，但彼此独立容错
  const results = await Promise.all(active.map((s) => runSource(s)));
  for (let i = 0; i < active.length; i++) {
    sources[active[i].key] = results[i];
  }
  return {
    date: today(),
    fetchedAt: new Date().toISOString(),
    sources,
  };
}

export { SOURCES };
