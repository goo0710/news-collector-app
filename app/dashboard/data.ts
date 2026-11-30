import "server-only";

import { asc, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { articles, categories } from "@/db/schema";

// 카테고리 필터 값: 'all'(전체), 'none'(미분류), 또는 카테고리 id
export type CategoryFilter = "all" | "none" | number;

export function parseCategoryFilter(value: unknown): CategoryFilter {
  if (value === "none") return "none";
  if (typeof value === "string" && /^\d+$/.test(value)) return Number(value);
  return "all";
}

export async function getCategories() {
  return db
    .select({ id: categories.id, name: categories.name })
    .from(categories)
    .orderBy(asc(categories.name));
}

export type DashboardArticle = Awaited<ReturnType<typeof getArticles>>[number];

export async function getArticles(filter: CategoryFilter) {
  const where =
    filter === "all"
      ? undefined
      : filter === "none"
        ? isNull(articles.categoryId)
        : eq(articles.categoryId, filter);

  return db
    .select({
      id: articles.id,
      source: articles.source,
      originalUrl: articles.originalUrl,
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
    // 최신순. 발행 날짜가 없는 기사는 뒤로 보낸다.
    .orderBy(
      sql`${articles.publishedAt} desc nulls last`,
      sql`${articles.createdAt} desc`,
    );
}
