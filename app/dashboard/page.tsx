import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AddCategoryButton } from "./add-category-button";
import { ArticleCard } from "./article-card";
import {
  getArticles,
  getCategories,
  parseCategoryFilter,
  type CategoryFilter,
} from "./data";

export const metadata: Metadata = {
  title: "대시보드 | 해외 영화 뉴스",
};

export default function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6">
      {/* 요청마다 DB에서 새로 읽으므로 Suspense 안에서 스트리밍한다 (cacheComponents). */}
      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function DashboardContent({
  searchParams,
}: {
  searchParams: PageProps<"/dashboard">["searchParams"];
}) {
  const filter = parseCategoryFilter((await searchParams).category);
  const [categoryList, articleList] = await Promise.all([
    getCategories(),
    getArticles(filter),
  ]);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">오늘의 영화 뉴스</h1>
          <p className="mt-1 text-sm text-zinc-500">기사 {articleList.length}개</p>
        </div>
      </div>

      <nav aria-label="카테고리" className="flex flex-wrap items-center gap-2">
        <CategoryChip href="/dashboard" active={filter === "all"}>
          전체
        </CategoryChip>
        {categoryList.map((category) => (
          <CategoryChip
            key={category.id}
            href={`/dashboard?category=${category.id}`}
            active={filter === category.id}
          >
            {category.name}
          </CategoryChip>
        ))}
        <CategoryChip href="/dashboard?category=none" active={filter === "none"}>
          미분류
        </CategoryChip>
        <AddCategoryButton />
      </nav>

      {articleList.length > 0 ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {articleList.map((article) => (
            <ArticleCard key={article.id} article={article} />
          ))}
        </div>
      ) : (
        <EmptyState filter={filter} />
      )}
    </>
  );
}

function CategoryChip({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
}) {
  const base =
    "rounded-full border px-3.5 py-1.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500";
  const look = active
    ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
    : "border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800";

  return (
    <Link href={href} aria-current={active ? "page" : undefined} className={`${base} ${look}`}>
      {children}
    </Link>
  );
}

function EmptyState({ filter }: { filter: CategoryFilter }) {
  return (
    <div className="rounded-xl border border-dashed border-zinc-300 py-16 text-center dark:border-zinc-700">
      <p className="text-zinc-600 dark:text-zinc-400">
        {filter === "all"
          ? "아직 가져온 뉴스가 없어요"
          : "이 카테고리에 해당하는 뉴스가 없어요"}
      </p>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div aria-busy="true" aria-label="불러오는 중" className="flex flex-col gap-6">
      <div className="h-8 w-48 animate-pulse rounded bg-zinc-200 dark:bg-zinc-800" />
      <div className="flex gap-2">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="h-8 w-16 animate-pulse rounded-full bg-zinc-200 dark:bg-zinc-800" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <div
            key={i}
            className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
          >
            <div className="h-4 w-16 animate-pulse rounded bg-zinc-200 dark:bg-zinc-800" />
            <div className="h-5 w-full animate-pulse rounded bg-zinc-200 dark:bg-zinc-800" />
            <div className="h-4 w-full animate-pulse rounded bg-zinc-200 dark:bg-zinc-800" />
            <div className="h-4 w-full animate-pulse rounded bg-zinc-200 dark:bg-zinc-800" />
            <div className="h-4 w-2/3 animate-pulse rounded bg-zinc-200 dark:bg-zinc-800" />
          </div>
        ))}
      </div>
    </div>
  );
}
