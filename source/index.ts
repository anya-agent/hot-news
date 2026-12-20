// 入口：解析 CLI 参数，抓取并输出

import { fetchAll, SOURCES } from "./src/fetcher";
import { toMarkdown } from "./src/markdown";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

function parseArgs(argv: string[]) {
  const args: Record<string, string> = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next && !next.startsWith("--")) {
        args[key] = next;
        i++;
      } else {
        args[key] = "true";
      }
    }
  }
  return args;
}

function write(path: string, content: string) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content, "utf8");
  return path;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));

  if (args.help) {
    console.log("用法见 SKILL.md");
    return;
  }

  let enabledKeys: Set<string> | undefined;
  if (args.sources) {
    enabledKeys = new Set(args.sources.split(",").map((s) => s.trim()).filter(Boolean));
  }

  const snap = await fetchAll(enabledKeys);

  // 输出 markdown 文件
  if (args.out) {
    const md = toMarkdown(snap);
    const p = write(args.out, md);
    console.error(`[hot-news] markdown -> ${p}`);
  }

  // 输出 JSON 文件
  if (args["out-json"]) {
    const p = write(args["out-json"], JSON.stringify(snap, null, 2));
    console.error(`[hot-news] json -> ${p}`);
  }

  // stdout：--json 时输出 JSON，否则输出 markdown
  if (args.json) {
    console.log(JSON.stringify(snap, null, 2));
  } else if (!args.out || args.verbose) {
    console.log(toMarkdown(snap));
  }

  // 汇总错误到 stderr，便于日志排查
  const failed = Object.entries(snap.sources).filter(([, s]) => s.error);
  if (failed.length) {
    console.error(`[hot-news] ${failed.length} 源失败：${failed.map(([k, s]) => `${k}(${s.error})`).join("; ")}`);
  }
}

main().catch((e) => {
  console.error("[hot-news] fatal:", e);
  process.exit(1);
});
