import type { DashboardArticle } from "./data";
import { DeleteNewsButton } from "./delete-news-button";
import { SaveNewsButton } from "./save-news-button";

const dateFormat = new Intl.DateTimeFormat("ko-KR", {
  year: "numeric",
  month: "numeric",
  day: "numeric",
  timeZone: "Asia/Seoul",
});

/**
 * 뉴스 카드 (ui.md §4.2).
 * 윗줄은 어디서·언제(출처·날짜), 가운데는 읽을 내용(제목·요약), 아랫줄은 분류와 동작(카테고리·저장)이다.
 * 제목 링크가 카드 전체를 덮어 카드 어디를 눌러도 원문이 열리고, 버튼만 그 위에 올라온다.
 */
export function ArticleCard({ article }: { article: DashboardArticle }) {
  const date = article.publishedAt ?? article.createdAt;
  // 아직 Claude가 번역하지 않은 기사는 원문 제목과 RSS 소개글을 보여준다.
  const translated = article.titleKo !== null;
  const title = article.titleKo ?? article.originalTitle;
  const summary = article.summaryKo ?? article.originalSummary;

  return (
    <article className="group relative flex flex-col rounded-xl border border-zinc-200 bg-white p-5 shadow-sm transition duration-200 ease-out hover:border-zinc-300 hover:shadow-md motion-safe:hover:-translate-y-0.5 sm:p-6 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700">
      {/* 출처·날짜 */}
      <div className="flex items-start justify-between gap-3">
        <p className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 py-1 text-[13px] leading-5">
          <span className="truncate font-semibold text-zinc-800 dark:text-zinc-200">
            {article.source}
          </span>
          <time dateTime={date.toISOString()} className="text-zinc-500 dark:text-zinc-400">
            {dateFormat.format(date)}
          </time>
          {!translated && (
            <span className="rounded border border-zinc-200 px-1.5 text-xs text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">
              번역 전
            </span>
          )}
        </p>
        <div className="relative z-10 -mt-0.5">
          <DeleteNewsButton articleId={article.id} title={title} />
        </div>
      </div>

      {/* 제목·요약 */}
      <h2
        lang={translated ? undefined : "en"}
        className="mt-3 line-clamp-3 text-lg font-semibold leading-snug tracking-tight text-zinc-900 dark:text-zinc-50"
      >
        <a
          href={article.originalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-sm transition-colors duration-200 after:absolute after:inset-0 after:rounded-xl after:content-[''] group-hover:text-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:group-hover:text-indigo-300"
        >
          {title}
          <span lang="ko" className="sr-only"> (새 창)</span>
        </a>
      </h2>

      {summary && (
        <p
          lang={article.summaryKo === null ? "en" : undefined}
          className="mt-3 line-clamp-4 text-[15px] leading-7 text-zinc-600 dark:text-zinc-400"
        >
          {summary}
        </p>
      )}

      {/* 카테고리·저장 */}
      <div className="mt-auto pt-5">
        <div className="flex items-start justify-between gap-3 border-t border-zinc-100 pt-4 dark:border-zinc-800">
          <div className="py-1.5">
            {article.categoryName ? (
              <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                {article.categoryName}
              </span>
            ) : (
              <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
                미분류
              </span>
            )}
          </div>

          <div className="relative z-10">
            <SaveNewsButton articleId={article.id} notionPageUrl={article.notionPageUrl} />
          </div>
        </div>
      </div>
    </article>
  );
}
