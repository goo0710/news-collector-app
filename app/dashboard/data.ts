import "server-only";

import { asc, desc, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { articles, categories } from "@/db/schema";

// 카테고리 필터 값: 'all'(전체), 'none'(미분류), 또는 카테고리 id
export type CategoryFilter = "all" | "none" | number;

export function parseCategoryFilter(value: unknown): CategoryFilter {
  if (value === "none") return "none";
  if (typeof value === "string" && /^\d+$/.test(value)) return Number(value);
  return "all";
}

// 카테고리 칩에 붙일 기사 수를 함께 가져온다.
export async function getCategories() {
  return db
    .select({
      id: categories.id,
      name: categories.name,
      count: sql<number>`count(${articles.id})::int`,
    })
    .from(categories)
    .leftJoin(articles, eq(articles.categoryId, categories.id))
    .groupBy(categories.id)
    .orderBy(asc(categories.name));
}

// 카테고리 필터와 상관없이 지금까지 수집한 전체 기사 수와 그중 미분류 기사 수
export async function getArticleCounts() {
  const [total, uncategorized] = await Promise.all([
    db.$count(articles),
    db.$count(articles, isNull(articles.categoryId)),
  ]);
  return { total, uncategorized };
}

export const PAGE_SIZE = 9;

// 1 이상의 정수가 아니면 1페이지로 본다.
export function parsePage(value: unknown): number {
  if (typeof value === "string" && /^\d+$/.test(value)) {
    return Math.max(1, Number(value));
  }
  return 1;
}

export type DashboardArticle = Awaited<
  ReturnType<typeof getArticles>
>["items"][number];

export async function getArticles(filter: CategoryFilter, page: number) {
  const where =
    filter === "all"
      ? undefined
      : filter === "none"
        ? isNull(articles.categoryId)
        : eq(articles.categoryId, filter);

  const itemsQuery = db
    .select({
      id: articles.id,
      source: articles.source,
      originalUrl: articles.originalUrl,
      originalTitle: articles.originalTitle,
      originalSummary: articles.originalSummary,
      titleKo: articles.titleKo,
      summaryKo: articles.summaryKo,
      publishedAt: articles.publishedAt,
      createdAt: articles.createdAt,
      notionPageUrl: articles.notionPageUrl,
      categoryName: categories.name,
    })
    .from(articles)
    .leftJoin(categories, eq(articles.categoryId, categories.id))
    .where(where)
    // 최신순. 발행 날짜가 없는 기사는 뒤로 보낸다. id로 순서를 고정해 페이지 사이에 겹치지 않게 한다.
    .orderBy(
      sql`${articles.publishedAt} desc nulls last`,
      sql`${articles.createdAt} desc`,
      desc(articles.id),
    )
    .limit(PAGE_SIZE)
    .offset((page - 1) * PAGE_SIZE);

  const [items, total] = await Promise.all([
    itemsQuery,
    db.$count(articles, where),
  ]);
  return { items, total };
}
