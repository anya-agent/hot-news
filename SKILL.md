---
name: hot-news
description: "多平台热搜抓取（微博/百度/知乎/BBC/Trends），输出 markdown/JSON。"
---

# hot-news

抓取多平台热搜榜与新闻源，统一为结构化 markdown。用于每日日报生成流水线的「原始事件采集」环节。

## 数据源

| 维度 | 源 | 类型 | 状态 |
|---|---|---|---|
| 国内·社交 | 微博热搜 | JSON | ✅ 稳定 |
| 国内·搜索 | 百度热搜 | HTML(内嵌JSON) | ✅ 稳定 |
| 国内·问答 | 知乎热榜 | JSON | ✅ 稳定 |
| 国际新闻 | BBC World | RSS | ✅ 稳定 |
| 全球趋势 | Google Trends (US) | RSS | ✅ 稳定 |
| 技术趋势 | GitHub Trending | HTML | ✅ 稳定 |
| 国内·视频 | 抖音热榜 | JSON | ⚠️ 可选（接口有风控） |
| 国际新闻 | Reuters | RSS | ⚠️ 可选（本环境被墙） |

## 用法

```bash
# 抓全部可用源，输出 markdown 到指定文件
./app --out /tmp/agent/daily/20260813/events.md

# 输出 JSON（机器可读，供后续过滤环节）
./app --json

# 只抓指定源
./app --sources weibo,baidu,zhihu --json
```

- `--out <path>` 写 markdown 文件（自动建目录）
- `--out-json <path>` 写 JSON 文件
- `--json` stdout 输出 JSON
- `--sources <a,b,c>` 逗号分隔，可选：`weibo baidu zhihu bbc googletrends githubtrending douyin reuters`

## 输出格式（markdown）

每个源一段，条目按热度/排名：

```markdown
# 热搜快照 · 2026-08-13

## 微博热搜
1. [词条] (热度 1001901)
2. ...

## 百度热搜
...
```

JSON 结构：

```json
{
  "date": "2026-08-13",
  "fetchedAt": "2026-08-13T19:30:00+08:00",
  "sources": {
    "weibo": { "name": "微博热搜", "items": [{"rank":1,"title":"...","hot":1001901}] },
    ...
  }
}
```

## 开发

```bash
bun build source/index.ts --outfile app.js --target node
```

源码在 `source/`。

## 注意

- 抖音官方接口有风控（200 空 body），reuters feeds 本环境被墙，二者标为「可选」。
- 抓取失败的单源会跳过，不影响其他源；`--json` 里会带 `error` 字段说明。
- 各源有超时（15s）与失败容错，不会因单源超时拖垮整次抓取。
