"use client";

import { useActionState, useEffect, useRef } from "react";
import { createCategory, type CreateCategoryState } from "./actions";

const initialState: CreateCategoryState = { ok: false };

export function AddCategoryButton() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState(
    createCategory,
    initialState,
  );

  // 추가에 성공하면 다이얼로그를 닫고 입력을 비운다.
  useEffect(() => {
    if (state.ok) {
      formRef.current?.reset();
      dialogRef.current?.close();
    }
  }, [state.ok, state.createdId]);

  return (
    <>
      <button
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        className="inline-flex items-center gap-1 rounded-full border border-dashed border-zinc-300 px-3.5 py-1.5 text-sm font-medium text-zinc-500 hover:border-indigo-400 hover:text-indigo-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:border-zinc-700 dark:text-zinc-400 dark:hover:border-indigo-500 dark:hover:text-indigo-400"
      >
        <span aria-hidden="true">+</span> 카테고리 추가
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby="add-category-title"
        className="m-auto w-full max-w-md rounded-xl border border-zinc-200 bg-white p-6 text-zinc-900 shadow-xl backdrop:bg-black/40 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
      >
        <h2 id="add-category-title" className="text-lg font-semibold">
          카테고리 추가
        </h2>

        <form ref={formRef} action={formAction} className="mt-5 flex flex-col gap-4">
          <div>
            <label htmlFor="category-name" className="mb-1.5 block text-sm font-medium">
              이름
            </label>
            <input
              id="category-name"
              name="name"
              required
              maxLength={30}
              autoComplete="off"
              placeholder="예: 영화제"
              aria-invalid={state.error ? true : undefined}
              aria-describedby={state.error ? "category-error" : undefined}
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm placeholder:text-zinc-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-700 dark:bg-zinc-950"
            />
            {state.error && (
              <p id="category-error" className="mt-1.5 text-sm text-red-600 dark:text-red-400">
                {state.error}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="category-description" className="mb-1.5 block text-sm font-medium">
              설명 <span className="font-normal text-zinc-500">(선택)</span>
            </label>
            <textarea
              id="category-description"
              name="description"
              rows={3}
              placeholder="예: 칸, 베니스, 베를린 등 영화제 관련 소식"
              aria-describedby="category-description-hint"
              className="w-full resize-none rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm placeholder:text-zinc-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-700 dark:bg-zinc-950"
            />
            <p id="category-description-hint" className="mt-1.5 text-sm text-zinc-500">
              Claude가 뉴스를 분류할 때 참고합니다.
            </p>
          </div>

          <div className="mt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className="inline-flex items-center gap-2 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={pending}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50 dark:bg-indigo-500 dark:hover:bg-indigo-400"
            >
              {pending ? "추가하는 중…" : "추가"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
