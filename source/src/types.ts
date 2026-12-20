// 类型定义

export interface HotItem {
  rank: number;
  title: string;
  hot?: number | string; // 热度值（各源含义不同，可能是数字或字符串）
  url?: string;
  extra?: Record<string, unknown>;
}

export interface SourceResult {
  name: string;
  enabled: boolean;
  items: HotItem[];
  error?: string;
}

export interface Snapshot {
  date: string;
  fetchedAt: string;
  sources: Record<string, SourceResult>;
}

export const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36";
