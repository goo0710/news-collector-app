"use client";

import { createContext, useActionState, useContext } from "react";
import { fetchNews, type FetchNewsState } from "./actions";

type FetchNewsContextValue = {
  state: FetchNewsState | null;
  action: () => void;
  pending: boolean;
};

const FetchNewsContext = createContext<FetchNewsContextValue | null>(null);

function useFetchNews() {
  const value = useContext(FetchNewsContext);
  if (!value) throw new Error("FetchNewsProvider 안에서 사용해야 합니다.");
  return value;
}

/** 페이지 머리 버튼, 빈 상태 버튼, 결과 안내가 같은 상태를 보도록 묶는다. */
export function FetchNewsProvider({ children }: { children: React.ReactNode }) {
  const [state, action, pending] = useActionState<FetchNewsState | null>(
    () => fetchNews(),
    null,
  );

  return (
    <FetchNewsContext value={{ state, action, pending }}>
      {children}
    </FetchNewsContext>
  );
}

export function FetchNewsButton() {
  const { action, pending } = useFetchNews();

  return (
    <form action={action}>
      <button
        type="submit"
        disabled={pending}
        className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50 dark:bg-indigo-500 dark:hover:bg-indigo-400"
      >
        {pending && <Spinner />}
        {pending ? "뉴스 가져와 번역하는 중…" : "뉴스 가져오기"}
      </button>
    </form>
  );
}

/** 진행 상황과 결과를 알려주는 영역. 스크린 리더가 읽도록 항상 렌더링해 둔다. */
export function FetchNewsStatus() {
  const { state, pending } = useFetchNews();

  return (
    <div aria-live="polite">
      {pending ? (
        <p className="sr-only">뉴스 가져와 번역하는 중…</p>
      ) : state ? (
        <StatusMessage key={state.finishedAt} state={state} />
      ) : null}
    </div>
  );
}

function StatusMessage({ state }: { state: FetchNewsState }) {
  const failed = state.failedSources ?? [];

  if (!state.ok) {
    return (
      <div className="mt-4">
        <ErrorBox>{state.error}</ErrorBox>
      </div>
    );
  }

  return (
    <div className="mt-4 flex flex-col gap-3">
      {state.added ? (
        <p className="text-sm text-emerald-700 dark:text-emerald-400">
          새 뉴스 {state.added}개를 가져왔어요
        </p>
      ) : (
        <p className="text-sm text-zinc-500">새로 올라온 뉴스가 없어요</p>
      )}
      {!state.added && state.translated ? (
        <p className="text-sm text-emerald-700 dark:text-emerald-400">
          지난번에 번역하지 못한 뉴스 {state.translated}개를 번역했어요
        </p>
      ) : null}
      {state.translateFailed ? (
        <ErrorBox>
          뉴스 {state.translateFailed}개는 번역하지 못해 원문으로 표시돼요. 다음에 가져올 때 다시 시도해요.
        </ErrorBox>
      ) : null}
      {state.aiDisabled && (
        <ErrorBox>번역 설정(ANTHROPIC_API_KEY)이 없어 원문으로 표시돼요.</ErrorBox>
      )}
      {failed.length > 0 && (
        <ErrorBox>
          {failed.join(", ")}에서 뉴스를 가져오지 못했어요. 잠시 후 다시 시도하세요.
        </ErrorBox>
      )}
    </div>
  );
}

function ErrorBox({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-400">
      {children}
    </p>
  );
}

function Spinner() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-4 animate-spin">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" className="opacity-25" />
      <path fill="currentColor" d="M4 12a8 8 0 0 1 8-8v4a4 4 0 0 0-4 4H4z" className="opacity-75" />
    </svg>
  );
}
