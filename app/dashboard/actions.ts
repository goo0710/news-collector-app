"use server";

import { auth } from "@clerk/nextjs/server";
import { refresh } from "next/cache";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { articles, categories } from "@/db/schema";
import { isAiConfigured } from "@/lib/ai/client";
import {
  processPendingArticles,
  reclassifyUncategorized as runReclassify,
} from "@/lib/ai/process-pending";
import { fetchFeed, type FeedArticle } from "@/lib/feeds/fetch-feed";
import {
  isNotionConfigured,
  NotionSaveError,
  saveArticleToNotion,
} from "@/lib/notion/save-article";
import {
  FEED_SOURCES,
  FETCH_WINDOW_MS,
  MAX_ITEMS_PER_SOURCE,
} from "@/lib/feeds/sources";

export type CreateCategoryState = {
  ok: boolean;
  error?: string;
  // 성공할 때마다 바뀌어 클라이언트가 다이얼로그를 닫을 수 있게 한다.
  createdId?: number;
};

const UNIQUE_VIOLATION = "23505";

function isUniqueViolation(error: unknown): boolean {
  const codes = [
    (error as { code?: string })?.code,
    (error as { cause?: { code?: string } })?.cause?.code,
  ];
  return codes.includes(UNIQUE_VIOLATION);
}

export async function createCategory(
  _prev: CreateCategoryState,
  formData: FormData,
): Promise<CreateCategoryState> {
  const { userId } = await auth();
  if (!userId) {
    return { ok: false, error: "로그인이 필요합니다." };
  }

  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();

  if (!name) {
    return { ok: false, error: "카테고리 이름을 입력하세요." };
  }
  if (name.length > 30) {
    return { ok: false, error: "이름은 30자 이하로 입력하세요." };
  }

  try {
    const [created] = await db
      .insert(categories)
      .values({ name, description })
      .returning({ id: categories.id });
    refresh();
    return { ok: true, createdId: created.id };
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { ok: false, error: "이미 있는 카테고리입니다." };
    }
    console.error("카테고리 추가 실패", error);
    return { ok: false, error: "카테고리를 추가하지 못했습니다. 잠시 후 다시 시도하세요." };
  }
}

export type FetchNewsState = {
  ok: boolean;
  error?: string;
  // 새로 저장된 기사 수
  added?: number;
  // 가져오지 못한 사이트 이름
  failedSources?: string[];
  // Claude로 번역·요약·분류한 기사 수
  translated?: number;
  // 번역하지 못해 다음에 다시 시도할 기사 수
  translateFailed?: number;
  // ANTHROPIC_API_KEY가 없어 번역을 건너뛰었는지
  aiDisabled?: boolean;
  // 실행할 때마다 바뀌어 같은 결과가 반복돼도 안내를 다시 보여줄 수 있게 한다.
  finishedAt?: number;
};

export async function fetchNews(): Promise<FetchNewsState> {
  const { userId } = await auth();
  if (!userId) {
    return { ok: false, error: "로그인이 필요합니다." };
  }

  const now = Date.now();
  const results = await Promise.allSettled(
    FEED_SOURCES.map((source) =>
      fetchFeed(source, {
        since: new Date(now - (source.windowMs ?? FETCH_WINDOW_MS)),
        limit: MAX_ITEMS_PER_SOURCE,
      }),
    ),
  );

  const failedSources: string[] = [];
  // 같은 URL이 여러 번 나오면 하나만 남긴다.
  const byUrl = new Map<string, FeedArticle>();
  results.forEach((result, i) => {
    if (result.status === "rejected") {
      console.error(`${FEED_SOURCES[i].name} 피드 가져오기 실패`, result.reason);
      failedSources.push(FEED_SOURCES[i].name);
      return;
    }
    for (const article of result.value) {
      if (!byUrl.has(article.originalUrl)) byUrl.set(article.originalUrl, article);
    }
  });

  if (failedSources.length === FEED_SOURCES.length) {
    return {
      ok: false,
      error: "뉴스 사이트에 연결하지 못했습니다. 잠시 후 다시 시도하세요.",
      failedSources,
      finishedAt: Date.now(),
    };
  }

  let added = 0;
  if (byUrl.size > 0) {
    try {
      // 이미 저장된 URL은 건너뛴다. 카테고리는 나중에 Claude가 분류하므로 비워 둔다.
      const inserted = await db
        .insert(articles)
        .values([...byUrl.values()])
        .onConflictDoNothing({ target: articles.originalUrl })
        .returning({ id: articles.id });
      added = inserted.length;
    } catch (error) {
      console.error("기사 저장 실패", error);
      return {
        ok: false,
        error: "가져온 뉴스를 저장하지 못했습니다. 잠시 후 다시 시도하세요.",
        finishedAt: Date.now(),
      };
    }
  }

  // 새 기사와 예전에 번역하지 못한 기사를 함께 처리한다.
  let translated = 0;
  let translateFailed = 0;
  const aiDisabled = !isAiConfigured();
  if (!aiDisabled) {
    try {
      const result = await processPendingArticles({
        limit: MAX_ITEMS_PER_SOURCE * FEED_SOURCES.length,
      });
      translated = result.processed;
      translateFailed = result.failed;
    } catch (error) {
      // 기사 저장은 끝났으므로 번역 실패만 알린다.
      console.error("기사 번역 처리 실패", error);
      translateFailed = added;
    }
  }

  if (added > 0 || translated > 0) refresh();
  return {
    ok: true,
    added,
    failedSources,
    translated,
    translateFailed,
    aiDisabled,
    finishedAt: Date.now(),
  };
}

export type ReclassifyState = {
  ok: boolean;
  error?: string;
  // 확인한 미분류 기사 수
  checked?: number;
  // 카테고리가 정해진 기사 수
  classified?: number;
  // 분류하지 못한 기사 수
  failed?: number;
  finishedAt?: number;
};

// 한 번에 다시 분류할 최대 기사 수
const RECLASSIFY_LIMIT = 50;

export async function reclassifyUncategorized(): Promise<ReclassifyState> {
  const { userId } = await auth();
  if (!userId) {
    return { ok: false, error: "로그인이 필요합니다." };
  }
  if (!isAiConfigured()) {
    return {
      ok: false,
      error: "번역 설정(ANTHROPIC_API_KEY)이 없어 분류할 수 없어요.",
      finishedAt: Date.now(),
    };
  }

  try {
    const result = await runReclassify({ limit: RECLASSIFY_LIMIT });
    if (result.noCategories) {
      return {
        ok: false,
        error: "카테고리가 없어요. 먼저 카테고리를 추가하세요.",
        finishedAt: Date.now(),
      };
    }
    if (result.classified > 0) refresh();
    return {
      ok: true,
      checked: result.checked,
      classified: result.classified,
      failed: result.failed,
      finishedAt: Date.now(),
    };
  } catch (error) {
    console.error("미분류 다시 분류 실패", error);
    return {
      ok: false,
      error: "다시 분류하지 못했습니다. 잠시 후 다시 시도하세요.",
      finishedAt: Date.now(),
    };
  }
}

export type DeleteArticleState = {
  ok: boolean;
  error?: string;
  finishedAt?: number;
};

export async function deleteArticle(articleId: number): Promise<DeleteArticleState> {
  const { userId } = await auth();
  if (!userId) {
    return { ok: false, error: "로그인이 필요합니다." };
  }

  try {
    // 이미 지워진 기사여도 결과는 같으므로 성공으로 본다.
    await db.delete(articles).where(eq(articles.id, articleId));
  } catch (error) {
    console.error("기사 삭제 실패", error);
    return {
      ok: false,
      error: "뉴스를 삭제하지 못했어요. 잠시 후 다시 시도하세요.",
      finishedAt: Date.now(),
    };
  }

  refresh();
  return { ok: true, finishedAt: Date.now() };
}

export type SaveToNotionState = {
  ok: boolean;
  error?: string;
  // 저장된 Notion 페이지 주소
  notionPageUrl?: string;
  finishedAt?: number;
};

export async function saveToNotion(articleId: number): Promise<SaveToNotionState> {
  const { userId } = await auth();
  if (!userId) {
    return { ok: false, error: "로그인이 필요합니다." };
  }
  if (!isNotionConfigured()) {
    return {
      ok: false,
      error: "Notion 저장 설정이 없어 저장할 수 없어요.",
      finishedAt: Date.now(),
    };
  }

  const [article] = await db
    .select({
      source: articles.source,
      originalTitle: articles.originalTitle,
      originalSummary: articles.originalSummary,
      originalUrl: articles.originalUrl,
      titleKo: articles.titleKo,
      summaryKo: articles.summaryKo,
      publishedAt: articles.publishedAt,
      notionPageUrl: articles.notionPageUrl,
      categoryName: categories.name,
    })
    .from(articles)
    .leftJoin(categories, eq(articles.categoryId, categories.id))
    .where(eq(articles.id, articleId));

  if (!article) {
    return { ok: false, error: "기사를 찾을 수 없어요.", finishedAt: Date.now() };
  }
  // 이미 저장된 기사는 다시 저장하지 않는다.
  if (article.notionPageUrl) {
    refresh();
    return { ok: true, notionPageUrl: article.notionPageUrl, finishedAt: Date.now() };
  }

  let notionPageUrl: string;
  try {
    notionPageUrl = await saveArticleToNotion({
      // 아직 번역하지 않은 기사는 원문 제목과 소개글을 저장한다.
      title: article.titleKo ?? article.originalTitle,
      summary: article.summaryKo ?? article.originalSummary,
      categoryName: article.categoryName,
      source: article.source,
      publishedAt: article.publishedAt,
      originalUrl: article.originalUrl,
    });
  } catch (error) {
    console.error("Notion 저장 실패", error);
    return {
      ok: false,
      error:
        error instanceof NotionSaveError
          ? "Notion에 저장하지 못했어요. Notion 데이터베이스 설정을 확인하세요."
          : "Notion에 저장하지 못했어요. 잠시 후 다시 시도하세요.",
      finishedAt: Date.now(),
    };
  }

  // 그 사이 다른 요청이 먼저 저장했으면 먼저 저장된 주소를 남긴다.
  const [updated] = await db
    .update(articles)
    .set({ notionPageUrl })
    .where(and(eq(articles.id, articleId), isNull(articles.notionPageUrl)))
    .returning({ notionPageUrl: articles.notionPageUrl });

  refresh();
  return {
    ok: true,
    notionPageUrl: updated?.notionPageUrl ?? notionPageUrl,
    finishedAt: Date.now(),
  };
}
