# hot-news

多平台热搜抓取（微博/百度/知乎/BBC/Trends），输出 markdown/JSON。

> Anya's personal Bun/TypeScript skill. See `SKILL.md` for full usage and configuration.

## Run from source

```bash
cd source
bun run index.ts --help
```

## Release binaries

GitHub releases ship standalone Bun binaries (`hot-news-linux-x64` / `hot-news-windows-x64.exe`) and `SHA256SUMS.txt`. Put your `config.json` / `.env` next to the binary and run it directly — no Bun installation needed on the target machine.
