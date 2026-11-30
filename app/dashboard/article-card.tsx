import type { DashboardArticle } from "./data";

const dateFormat = new Intl.DateTimeFormat("ko-KR", {
  year: "numeric",
  month: "numeric",
  day: "numeric",
  timeZone: "Asia/Seoul",
});

const secondaryButton =
  "inline-flex items-center gap-2 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800";

export function ArticleCard({ article }: { article: DashboardArticle }) {
  const date = article.publishedAt ?? article.createdAt;
  // 아직 Claude가 번역하지 않은 기사는 원문 제목과 RSS 소개글을 보여준다.
  const translated = article.titleKo !== null;
  const title = article.titleKo ?? article.originalTitle;
  const summary = article.summaryKo ?? article.originalSummary;

  return (
    <article className="flex flex-col rounded-xl border border-zinc-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex items-center justify-between gap-2">
        {article.categoryName ? (
          <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
            {article.categoryName}
          </span>
        ) : (
          <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
            미분류
          </span>
        )}
        <span className="truncate text-sm text-zinc-500">{article.source}</span>
      </div>

      <h2
        lang={translated ? undefined : "en"}
        className="mt-3 line-clamp-2 text-lg font-semibold leading-snug"
      >
        <a
          href={article.originalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="hover:text-indigo-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:hover:text-indigo-400"
        >
          {title}
          <span lang="ko" className="sr-only"> (새 창)</span>
        </a>
      </h2>

      {summary && (
        <p
          lang={article.summaryKo === null ? "en" : undefined}
          className="mt-2 line-clamp-4 text-[15px] leading-relaxed text-zinc-600 dark:text-zinc-400"
        >
          {summary}
        </p>
      )}

      <div className="mt-auto pt-4">
        <div className="flex items-center justify-between border-t border-zinc-100 pt-3 dark:border-zinc-800">
          <time dateTime={date.toISOString()} className="text-sm text-zinc-500">
            {dateFormat.format(date)}
          </time>

          {article.notionPageUrl ? (
            <a
              href={article.notionPageUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-3 py-1.5 text-sm font-medium text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400"
            >
              <span aria-hidden="true">✓</span> 저장됨
              <span className="sr-only"> (Notion에서 열기, 새 창)</span>
            </a>
          ) : (
            // Notion 저장 기능은 아직 연결 전이다.
            <button type="button" disabled title="준비 중입니다" className={secondaryButton}>
              Notion 저장
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
