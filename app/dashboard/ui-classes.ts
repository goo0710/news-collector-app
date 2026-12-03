// ui.md §2.3, §4.1의 공통 클래스. 같은 문자열을 여러 파일에 복사하지 않도록 모아 둔다.

/** 누를 수 있는 모든 요소에 붙이는 키보드 포커스 표시 */
export const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500";

/** 기본 버튼: 뉴스 가져오기, 추가 */
export const primaryButton = `inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50 dark:bg-indigo-500 dark:hover:bg-indigo-400 ${focusRing}`;

/** 보조 버튼: 뉴스 저장, 미분류 다시 분류, 취소 */
export const secondaryButton = `inline-flex items-center gap-2 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 ${focusRing}`;
