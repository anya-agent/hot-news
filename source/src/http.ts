// 通用的 HTTP 抓取，带 UA + 超时 + 跟随重定向

export async function fetchText(
  url: string,
  headers: Record<string, string> = {},
  timeoutMs = 15000
): Promise<string> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const defaultUa = (await import("./types")).UA;
    const res = await fetch(url, {
      headers: {
        "User-Agent": headers["User-Agent"] || defaultUa,
        Accept: "application/vnd.github.v3+json, application/json, text/html, application/xml, */*",
        ...headers,
      },
      redirect: "follow",
      signal: ctrl.signal,
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}
