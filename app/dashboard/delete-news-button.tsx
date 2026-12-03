"use client";

import { useActionState } from "react";
import { deleteArticle, type DeleteArticleState } from "./actions";

/** 카드 오른쪽 위의 X 버튼. 누르면 기사를 DB에서 지우고 목록을 새로 그린다. */
export function DeleteNewsButton({ articleId, title }: { articleId: number; title: string }) {
  const [state, action, pending] = useActionState<DeleteArticleState | null>(
    () => deleteArticle(articleId),
    null,
  );

  return (
    <div className="flex flex-col items-end">
      <form action={action}>
        <button
          type="submit"
          disabled={pending}
          aria-label={`'${title}' 뉴스 삭제`}
          title="뉴스 삭제"
          className="-mr-1.5 inline-flex size-7 items-center justify-center rounded-md text-zinc-400 hover:bg-zinc-100 hover:text-red-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 disabled:opacity-50 dark:hover:bg-zinc-800"
        >
          {pending ? (
            <span
              aria-hidden="true"
              className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent"
            />
          ) : (
            <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className="size-4">
              <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
            </svg>
          )}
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
