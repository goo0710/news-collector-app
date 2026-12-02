"use client";

import { useActionState } from "react";
import { reclassifyUncategorized, type ReclassifyState } from "./actions";

/** 미분류 기사를 현재 카테고리 목록으로 다시 분류하는 보조 버튼과 결과 안내. */
export function ReclassifyButton() {
  const [state, action, pending] = useActionState<ReclassifyState | null>(
    () => reclassifyUncategorized(),
    null,
  );

  return (
    <div className="flex flex-col items-end gap-2">
      <form action={action}>
        <button
          type="submit"
          disabled={pending}
          className="inline-flex items-center gap-2 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          {pending ? "분류하는 중…" : "미분류 다시 분류"}
        </button>
      </form>
      <div aria-live="polite">
        {!pending && state && <ResultMessage key={state.finishedAt} state={state} />}
      </div>
    </div>
  );
}

function ResultMessage({ state }: { state: ReclassifyState }) {
  if (!state.ok) {
    return <p className="text-sm text-red-600 dark:text-red-400">{state.error}</p>;
  }
  if (!state.checked) {
    return <p className="text-sm text-zinc-500">다시 분류할 기사가 없어요</p>;
  }

  const unmatched = state.checked - (state.classified ?? 0) - (state.failed ?? 0);
  return (
    <p className="text-sm text-zinc-600 dark:text-zinc-400">
      <span className="text-emerald-700 dark:text-emerald-400">
        {state.classified}개를 분류했어요
      </span>
      {unmatched > 0 && ` · ${unmatched}개는 맞는 카테고리가 없어요`}
      {state.failed ? (
        <span className="text-red-600 dark:text-red-400"> · {state.failed}개 실패</span>
      ) : null}
    </p>
  );
}
