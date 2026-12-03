import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AddCategoryButton } from "./add-category-button";
import { ArticleCard } from "./article-card";
import { FetchNewsButton, FetchNewsProvider, FetchNewsStatus } from "./fetch-news";
import { ReclassifyButton } from "./reclassify-button";
import { focusRing, secondaryButton } from "./ui-classes";
import {
  getArticles,
  getCategories,
  getArticleCounts,
  PAGE_SIZE,
  parseCategoryFilter,
  parsePage,
  type CategoryFilter,
} from "./data";

// 1,234처럼 천 단위로 끊어 보여준다.
const countFormat = new Intl.NumberFormat("ko-KR");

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
  const params = await searchParams;
  const filter = parseCategoryFilter(params.category);
  const page = parsePage(params.page);
  const [categoryList, { items: articleList, total }, counts] = await Promise.all([
    getCategories(),
    getArticles(filter, page),
    getArticleCounts(),
  ]);

  // 없는 페이지를 요청하면 마지막 페이지로 보낸다.
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  if (page > totalPages) {
    redirect(dashboardHref(filter, totalPages));
  }

  return (
    <FetchNewsProvider>
      <div>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">오늘의 영화 뉴스</h1>
            <p className="mt-2">
              <span className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-sm font-medium tabular-nums text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                총 {countFormat.format(counts.total)}개의 뉴스
              </span>
            </p>
          </div>
          <FetchNewsButton />
        </div>
        <FetchNewsStatus />
      </div>

      <nav aria-label="카테고리" className="flex flex-wrap items-center gap-2">
        <CategoryChip href={dashboardHref("all")} active={filter === "all"} count={counts.total}>
          전체
        </CategoryChip>
        {categoryList.map((category) => (
          <CategoryChip
            key={category.id}
            href={dashboardHref(category.id)}
            active={filter === category.id}
            count={category.count}
          >
            {category.name}
          </CategoryChip>
        ))}
        <CategoryChip
          href={dashboardHref("none")}
          active={filter === "none"}
          count={counts.uncategorized}
        >
          미분류
        </CategoryChip>
        <AddCategoryButton />
        {/* /categories 페이지가 생기면 그쪽 머리로 옮긴다 (ui.md). */}
        <div className="ml-auto">
          <ReclassifyButton />
        </div>
      </nav>

      {articleList.length > 0 ? (
        <>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {articleList.map((article) => (
              <ArticleCard key={article.id} article={article} />
            ))}
          </div>
          <Pagination filter={filter} page={page} totalPages={totalPages} />
        </>
      ) : (
        <EmptyState filter={filter} />
      )}
    </FetchNewsProvider>
  );
}

// 카테고리 필터와 페이지를 담은 대시보드 주소. 1페이지는 page를 생략한다.
function dashboardHref(filter: CategoryFilter, page = 1) {
  const params = new URLSearchParams();
  if (filter !== "all") params.set("category", String(filter));
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `/dashboard?${query}` : "/dashboard";
}

// 페이지 이동에 보여줄 번호 목록.
// 첫·마지막 페이지와 현재 페이지 앞뒤 2개를 보여주고, 번호가 이어지지 않는 곳에만 '…'를 넣는다.
// 예: 총 100페이지 중 50페이지 → 1 … 48 49 50 51 52 … 100
function pageItems(page: number, totalPages: number): (number | "gap")[] {
  const pages = new Set([1, totalPages]);
  for (let n = page - 2; n <= page + 2; n++) {
    if (n >= 1 && n <= totalPages) pages.add(n);
  }

  const sorted = [...pages].sort((a, b) => a - b);
  const items: (number | "gap")[] = [];
  sorted.forEach((n, i) => {
    if (i > 0 && n - sorted[i - 1] > 1) items.push("gap");
    items.push(n);
  });
  return items;
}

const pageItemClass =
  "inline-flex h-9 min-w-9 items-center justify-center rounded-lg px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500";
const pageItemIdle =
  "text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800";
const pageItemCurrent = "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900";
const pageItemDisabled = "cursor-default text-zinc-300 dark:text-zinc-700";

// 처음·이전·다음·끝 버튼. 이동할 수 없으면 링크 대신 비활성 표시만 한다.
function PageStepLink({
  href,
  disabled,
  children,
}: {
  href: string;
  disabled: boolean;
  children: React.ReactNode;
}) {
  if (disabled) {
    return (
      <span aria-disabled="true" className={`${pageItemClass} ${pageItemDisabled}`}>
        {children}
      </span>
    );
  }
  return (
    <Link href={href} className={`${pageItemClass} ${pageItemIdle}`}>
      {children}
    </Link>
  );
}

function Pagination({
  filter,
  page,
  totalPages,
}: {
  filter: CategoryFilter;
  page: number;
  totalPages: number;
}) {
  if (totalPages <= 1) return null;

  const isFirst = page === 1;
  const isLast = page === totalPages;

  return (
    <nav aria-label="페이지" className="flex flex-wrap items-center justify-center gap-1">
      <PageStepLink href={dashboardHref(filter, 1)} disabled={isFirst}>
        <span aria-hidden="true">«</span> 처음
      </PageStepLink>
      <PageStepLink href={dashboardHref(filter, page - 1)} disabled={isFirst}>
        <span aria-hidden="true">‹</span> 이전
      </PageStepLink>

      {pageItems(page, totalPages).map((n, i) =>
        n === "gap" ? (
          <span key={`gap-${i}`} aria-hidden="true" className="px-1 text-sm text-zinc-400">
            …
          </span>
        ) : (
          <Link
            key={n}
            href={dashboardHref(filter, n)}
            aria-current={n === page ? "page" : undefined}
            aria-label={`${n}페이지`}
            className={`${pageItemClass} ${n === page ? pageItemCurrent : pageItemIdle}`}
          >
            {n}
          </Link>
        ),
      )}

      <PageStepLink href={dashboardHref(filter, page + 1)} disabled={isLast}>
        다음 <span aria-hidden="true">›</span>
      </PageStepLink>
      <PageStepLink href={dashboardHref(filter, totalPages)} disabled={isLast}>
        끝 <span aria-hidden="true">»</span>
      </PageStepLink>
    </nav>
  );
}

function CategoryChip({
  href,
  active,
  count,
  children,
}: {
  href: string;
  active: boolean;
  count: number;
  children: React.ReactNode;
}) {
  const base = `inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium ${focusRing}`;
  const look = active
    ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
    : "border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800";
  const countLook = active
    ? "text-zinc-400 dark:text-zinc-500"
    : "text-zinc-500 dark:text-zinc-400";

  return (
    <Link href={href} aria-current={active ? "page" : undefined} className={`${base} ${look}`}>
      {children}
      <span className={`tabular-nums ${countLook}`}>
        <span className="sr-only"> </span>
        {countFormat.format(count)}
        <span className="sr-only">개</span>
      </span>
    </Link>
  );
}

function EmptyState({ filter }: { filter: CategoryFilter }) {
  const isAll = filter === "all";

  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed border-zinc-300 px-6 py-16 text-center dark:border-zinc-700">
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        className="size-10 text-zinc-300 dark:text-zinc-700"
      >
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="M7 5v14M17 5v14M3 9.5h4M3 14.5h4M17 9.5h4M17 14.5h4" />
      </svg>
      <p className="mt-4 font-medium text-zinc-900 dark:text-zinc-100">
        {isAll ? "아직 가져온 뉴스가 없어요" : "이 카테고리에 해당하는 뉴스가 없어요"}
      </p>
      <p className="mt-1 text-sm text-zinc-500">
        {isAll
          ? "IndieWire, Letterboxd Journal, BFI의 최근 뉴스를 가져와 한국어로 번역해요."
          : "다른 카테고리를 고르거나 전체 뉴스를 확인하세요."}
      </p>
      <div className="mt-6">
        {isAll ? (
          <FetchNewsButton />
        ) : (
          <Link href={dashboardHref("all")} className={secondaryButton}>
            전체 뉴스 보기
          </Link>
        )}
      </div>
    </div>
  );
}

const skeletonBar = "animate-pulse bg-zinc-200 dark:bg-zinc-800";

function DashboardSkeleton() {
  return (
    <div aria-busy="true" aria-label="불러오는 중" className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <div className={`h-8 w-48 rounded ${skeletonBar}`} />
        <div className={`h-7 w-28 rounded-full ${skeletonBar}`} />
      </div>
      <div className="flex gap-2">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className={`h-8 w-20 rounded-full ${skeletonBar}`} />
        ))}
      </div>
      {/* 실제 카드와 같은 자리에 배지·제목·요약·아랫줄을 둔다. */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <div
            key={i}
            className="flex flex-col rounded-xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-6 dark:border-zinc-800 dark:bg-zinc-900"
          >
            <div className={`my-1 h-4 w-36 rounded ${skeletonBar}`} />
            <div className={`mt-4 h-5 w-full rounded ${skeletonBar}`} />
            <div className={`mt-2 h-5 w-3/4 rounded ${skeletonBar}`} />
            <div className={`mt-5 h-4 w-full rounded ${skeletonBar}`} />
            <div className={`mt-3 h-4 w-full rounded ${skeletonBar}`} />
            <div className={`mt-3 h-4 w-2/3 rounded ${skeletonBar}`} />
            <div className="mt-5 flex items-center justify-between border-t border-zinc-100 pt-4 dark:border-zinc-800">
              <div className={`h-5 w-14 rounded-full ${skeletonBar}`} />
              <div className={`h-8 w-20 rounded-lg ${skeletonBar}`} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
