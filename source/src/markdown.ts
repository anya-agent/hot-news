// 渲染 markdown

import type { Snapshot, SourceResult, HotItem } from "./types";

function hotStr(it: HotItem, srcKey: string): string {
  if (it.hot === undefined || it.hot === null) return "";
  if (srcKey === "weibo" || srcKey === "baidu") {
    return ` (热度 ${it.hot})`;
  }
  if (typeof it.hot === "string") return ` (${it.hot})`;
  return "";
}

export function toMarkdown(snap: Snapshot): string {
  const lines: string[] = [];
  lines.push(`# 热搜快照 · ${snap.date}`);
  lines.push("");
  lines.push(`> 抓取时间：${snap.fetchedAt}`);
  lines.push("");

  for (const [key, src] of Object.entries(snap.sources)) {
    if (!src.enabled) continue;
    lines.push(`## ${src.name}`);
    if (src.error) {
      lines.push(`> ⚠️ 抓取失败：${src.error}`);
      lines.push("");
      continue;
    }
    for (const it of src.items) {
      const hot = hotStr(it, key);
      const link = it.url ? ` — ${it.url}` : "";
      lines.push(`${it.rank}. ${it.title}${hot}${link}`);
      if (it.extra?.desc) {
        lines.push(`   - ${it.extra.desc}`);
      }
      if (it.extra?.excerpt) {
        lines.push(`   - ${it.extra.excerpt}`);
      }
    }
    lines.push("");
  }
  return lines.join("\n");
}
