import "server-only";

import Parser from "rss-parser";
import type { NewArticle } from "@/db/schema";
import type { FeedSource } from "./sources";

const parser = new Parser();

const FETCH_TIMEOUT_MS = 10_000;
const SUMMARY_MAX_LENGTH = 1000;

export type FeedArticle = Pick<
  NewArticle,
  "source" | "originalTitle" | "originalUrl" | "originalSummary" | "publishedAt"
>;

/**
 * 피드 하나를 가져와 `since` 이후에 발행된 기사를 최신순으로 최대 `limit`개 돌려준다.
 * 네트워크나 파싱에 실패하면 예외를 던진다.
 */
export async function fetchFeed(
  source: FeedSource,
  { since, limit }: { since: Date; limit: number },
): Promise<FeedArticle[]> {
  const response = await fetch(source.url, {
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    headers: { Accept: "application/rss+xml, application/xml;q=0.9, */*;q=0.8" },
  });
  if (!response.ok) {
    throw new Error(`${source.name} 피드 응답 오류: HTTP ${response.status}`);
  }

  const feed = await parser.parseString(await response.text());
  const articles: FeedArticle[] = [];

  for (const item of feed.items) {
    const url = item.link?.trim();
    const title = item.title?.trim();
    const publishedAt = item.isoDate ? new Date(item.isoDate) : null;

    // 링크·제목·발행 시각이 없으면 중복 판별이나 기간 필터를 할 수 없어 버린다.
    if (!url || !title || !publishedAt || Number.isNaN(publishedAt.getTime())) {
      continue;
    }
    if (publishedAt < since) continue;

    const summary = item.contentSnippet?.replace(/\s+/g, " ").trim();

    articles.push({
      source: source.name,
      originalTitle: title,
      originalUrl: url,
      originalSummary: summary ? summary.slice(0, SUMMARY_MAX_LENGTH) : null,
      publishedAt,
    });
  }

  return articles
    .sort((a, b) => b.publishedAt!.getTime() - a.publishedAt!.getTime())
    .slice(0, limit);
}
