"use server";

import { auth } from "@clerk/nextjs/server";
import { refresh } from "next/cache";
import { db } from "@/db";
import { articles, categories } from "@/db/schema";
import { fetchFeed, type FeedArticle } from "@/lib/feeds/fetch-feed";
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
  // 실행할 때마다 바뀌어 같은 결과가 반복돼도 안내를 다시 보여줄 수 있게 한다.
  finishedAt?: number;
};

export async function fetchNews(): Promise<FetchNewsState> {
  const { userId } = await auth();
  if (!userId) {
    return { ok: false, error: "로그인이 필요합니다." };
  }

  const since = new Date(Date.now() - FETCH_WINDOW_MS);
  const results = await Promise.allSettled(
    FEED_SOURCES.map((source) =>
      fetchFeed(source, { since, limit: MAX_ITEMS_PER_SOURCE }),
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

  if (added > 0) refresh();
  return { ok: true, added, failedSources, finishedAt: Date.now() };
}
