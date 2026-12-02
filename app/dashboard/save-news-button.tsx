"use client";

import { useActionState } from "react";
import { saveToNotion, type SaveToNotionState } from "./actions";

const secondaryButton =
  "inline-flex items-center gap-2 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800";

/** 카드의 '뉴스 저장' 버튼. 저장이 끝나면 Notion 페이지로 가는 '저장됨' 배지로 바뀐다. */
export function SaveNewsButton({
  articleId,
  notionPageUrl,
}: {
  articleId: number;
  notionPageUrl: string | null;
}) {
  const [state, action, pending] = useActionState<SaveToNotionState | null>(
    () => saveToNotion(articleId),
    null,
  );

  const savedUrl = notionPageUrl ?? (state?.ok ? state.notionPageUrl : undefined);
  if (savedUrl) {
    return (
      <a
        href={savedUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-3 py-1.5 text-sm font-medium text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400"
      >
        <span aria-hidden="true">✓</span> 저장됨
        <span className="sr-only"> (Notion에서 열기, 새 창)</span>
      </a>
    );
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <form action={action}>
        <button type="submit" disabled={pending} className={secondaryButton}>
          {pending ? "저장 중…" : "뉴스 저장"}
        </button>
      </form>
      <div aria-live="polite">
        {!pending && state && !state.ok && (
          <p key={state.finishedAt} className="text-right text-xs text-red-600 dark:text-red-400">
            {state.error}
          </p>
        )}
      </div>
    </div>
  );
}
