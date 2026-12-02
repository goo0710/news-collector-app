import "server-only";

import { and, asc, desc, eq, isNotNull, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { articles, categories } from "@/db/schema";
import { analyzeArticle } from "./analyze-article";
import { classifyArticle } from "./classify-article";

const CONCURRENCY = 4;

/** `items`를 최대 `concurrency`개씩 동시에 처리한다. 결과 순서는 입력과 같다. */
async function mapWithConcurrency<T, R>(
  items: T[],
  concurrency: number,
  fn: (item: T) => Promise<R>,
): Promise<PromiseSettledResult<R>[]> {
  const results: PromiseSettledResult<R>[] = new Array(items.length);
  let next = 0;

  async function worker() {
    while (next < items.length) {
      const i = next++;
      try {
        results[i] = { status: "fulfilled", value: await fn(items[i]) };
      } catch (reason) {
        results[i] = { status: "rejected", reason };
      }
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(concurrency, items.length) }, worker),
  );
  return results;
}

function getCategoryList() {
  return db
    .select({
      id: categories.id,
      name: categories.name,
      description: categories.description,
    })
    .from(categories)
    .orderBy(asc(categories.id));
}

const newestFirst = [
  sql`${articles.publishedAt} desc nulls last`,
  desc(articles.id),
] as const;

export type ProcessResult = {
  // 번역·요약·분류를 마친 기사 수
  processed: number;
  // 실패해 다음에 다시 시도할 기사 수
  failed: number;
};

/**
 * 아직 번역되지 않은 기사(titleKo가 null)를 최신순으로 최대 `limit`개 골라
 * Claude로 번역·요약·분류하고 결과를 저장한다. 실패한 기사는 그대로 남는다.
 */
export async function processPendingArticles({
  limit,
}: {
  limit: number;
}): Promise<ProcessResult> {
  const [pending, categoryList] = await Promise.all([
    db
      .select({
        id: articles.id,
        source: articles.source,
        originalTitle: articles.originalTitle,
        originalSummary: articles.originalSummary,
      })
      .from(articles)
      .where(isNull(articles.titleKo))
      .orderBy(...newestFirst)
      .limit(limit),
    getCategoryList(),
  ]);

  if (pending.length === 0) return { processed: 0, failed: 0 };

  const results = await mapWithConcurrency(pending, CONCURRENCY, async (article) => {
    const analysis = await analyzeArticle(article, categoryList);
    await db.update(articles).set(analysis).where(eq(articles.id, article.id));
  });

  let processed = 0;
  results.forEach((result, i) => {
    if (result.status === "fulfilled") {
      processed++;
    } else {
      console.error(`기사 ${pending[i].id} 번역 실패`, result.reason);
    }
  });

  return { processed, failed: pending.length - processed };
}

export type ReclassifyResult = {
  // 미분류 기사 중 확인한 수
  checked: number;
  // 카테고리가 정해진 기사 수
  classified: number;
  // 실패한 기사 수
  failed: number;
  // 카테고리가 하나도 없어 건너뛰었는지
  noCategories: boolean;
};

/**
 * 번역된 미분류 기사를 최신순으로 최대 `limit`개 골라 현재 카테고리 목록으로 다시 분류한다.
 * 맞는 카테고리가 없으면 미분류로 남는다. 번역 전 기사는 '뉴스 가져오기'가 처리한다.
 */
export async function reclassifyUncategorized({
  limit,
}: {
  limit: number;
}): Promise<ReclassifyResult> {
  const categoryList = await getCategoryList();
  if (categoryList.length === 0) {
    return { checked: 0, classified: 0, failed: 0, noCategories: true };
  }

  const pending = await db
    .select({
      id: articles.id,
      source: articles.source,
      originalTitle: articles.originalTitle,
      originalSummary: articles.originalSummary,
      titleKo: articles.titleKo,
      summaryKo: articles.summaryKo,
    })
    .from(articles)
    .where(and(isNull(articles.categoryId), isNotNull(articles.titleKo)))
    .orderBy(...newestFirst)
    .limit(limit);

  const results = await mapWithConcurrency(pending, CONCURRENCY, async (article) => {
    const categoryId = await classifyArticle(article, categoryList);
    if (categoryId === null) return false;
    // 그 사이 다른 곳에서 분류됐으면 덮어쓰지 않는다.
    await db
      .update(articles)
      .set({ categoryId })
      .where(and(eq(articles.id, article.id), isNull(articles.categoryId)));
    return true;
  });

  let classified = 0;
  let failed = 0;
  results.forEach((result, i) => {
    if (result.status === "rejected") {
      failed++;
      console.error(`기사 ${pending[i].id} 분류 실패`, result.reason);
    } else if (result.value) {
      classified++;
    }
  });

  return { checked: pending.length, classified, failed, noCategories: false };
}
