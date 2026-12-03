# UI 가이드 — 해외 영화 뉴스

이 문서는 '해외 영화 뉴스'의 화면 구성과 스타일 규칙을 정한다. 요구사항은 `PRD.md`를 따르고, 이 문서는 **어떻게 보이는지**만 다룬다. 모든 스타일은 Tailwind CSS 4 유틸리티 클래스로 작성한다.

## 1. 디자인 원칙

- **읽기 편한 것이 먼저다.** 이 앱의 핵심은 한국어 제목과 요약을 빠르게 훑는 것이다. 장식보다 글자 크기, 줄 간격, 여백을 우선한다.
- **조용한 바탕, 한 가지 강조색.** 바탕과 카드는 무채색으로 두고, 강조색(인디고)은 주요 버튼·선택된 칩·링크에만 쓴다.
- **일관된 모양.** 모서리, 테두리, 그림자 규칙을 아래 토큰대로 통일한다.
- **라이트·다크 모드 모두 지원.** 모든 색 클래스에는 `dark:` 짝을 함께 쓴다.
- **UI 문구는 한국어.** 버튼 이름은 동사로 끝낸다 (예: '뉴스 가져오기', '뉴스 저장').

## 2. 디자인 토큰

### 2.1 색

| 용도 | 라이트 | 다크 |
| --- | --- | --- |
| 페이지 바탕 | `bg-zinc-50` | `dark:bg-zinc-950` |
| 카드·헤더 바탕 | `bg-white` | `dark:bg-zinc-900` |
| 테두리 | `border-zinc-200` | `dark:border-zinc-800` |
| 본문 글자 | `text-zinc-900` | `dark:text-zinc-100` |
| 보조 글자 (요약) | `text-zinc-600` | `dark:text-zinc-400` |
| 흐린 글자 (날짜·개수) | `text-zinc-500` | `dark:text-zinc-400` (zinc-500은 zinc-900 위에서 대비가 4.5:1에 못 미친다) |
| 강조색 | `bg-indigo-600` / `text-indigo-600` | `dark:bg-indigo-500` / `dark:text-indigo-400` |
| 성공 ('저장됨') | `text-emerald-700 bg-emerald-50` | `dark:text-emerald-400 dark:bg-emerald-950` |
| 오류 | `text-red-600` | `dark:text-red-400` |

`app/globals.css`의 `--background`/`--foreground`는 위 페이지 바탕·본문 글자 색과 맞춘다 (`#fafafa`/`#18181b`, 다크 `#09090b`/`#f4f4f5`).

### 2.2 글자

- 글꼴: 이미 `layout.tsx`에서 불러온 Geist에 한글 대체 글꼴을 이어 쓴다. `globals.css`의 `body`에서 `font-family: Arial…`을 지우고 `font-sans`를 쓰며, `--font-sans`는 `var(--font-geist-sans), "Apple SD Gothic Neo", "Malgun Gothic", sans-serif`로 둔다.
- 한국어 줄바꿈: `body`에 `break-keep`을 줘서 단어 중간에서 줄이 끊기지 않게 한다.

| 용도 | 클래스 |
| --- | --- |
| 페이지 제목 | `text-2xl font-bold tracking-tight` |
| 카드 제목 | `text-lg font-semibold leading-snug tracking-tight` |
| 카드 요약 | `text-[15px] leading-7` |
| 카드 메타 정보 (출처·날짜) | `text-[13px] leading-5`, 출처는 `font-semibold` |
| 칩·배지 | `text-sm font-medium` / `text-xs font-medium` |

### 2.3 간격·모양

- 콘텐츠 최대 너비: `max-w-6xl mx-auto px-4 sm:px-6`
- 섹션 사이: `gap-6`, 카드 사이: `gap-5`
- 모서리: 카드 `rounded-xl`, 버튼·입력 `rounded-lg`, 칩·배지 `rounded-full`
- 그림자: 카드 기본 `shadow-sm`, 호버 시 `hover:shadow-md`. 그 밖에는 그림자를 쓰지 않는다.
- 포커스: 누를 수 있는 모든 요소에 `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500`
- 대시보드의 공통 버튼·포커스 클래스는 `app/dashboard/ui-classes.ts`(`primaryButton`, `secondaryButton`, `focusRing`)에서 가져다 쓴다.

## 3. 화면 구성

### 3.1 공통 레이아웃

```
┌────────────────────────────────────────────────────┐
│ 🎬 해외 영화 뉴스        대시보드  카테고리 관리   (프로필) │  ← 헤더 (로그인 시에만)
├────────────────────────────────────────────────────┤
│                                                    │
│                  페이지 내용 (max-w-6xl)              │
│                                                    │
└────────────────────────────────────────────────────┘
```

- 앱 이름은 **'해외 영화 뉴스'**다. `layout.tsx`의 `metadata.title`과 헤더 문구에 이미 쓰고 있는 이름이다.
- 헤더: `sticky top-0 z-10 border-b border-zinc-200 bg-white/80 backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/80`
- 헤더 안쪽: `max-w-6xl mx-auto flex h-14 items-center justify-between px-4 sm:px-6`
- 내비게이션 링크: `text-sm text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100`, 현재 페이지는 `text-zinc-900 font-medium dark:text-zinc-100`

### 3.2 대시보드 (`/`, 메인 화면)

```
┌────────────────────────────────────────────────────┐
│ 오늘의 영화 뉴스                       [ 뉴스 가져오기 ] │  ← 페이지 머리
│ (총 24개의 뉴스)                                      │
│                                                    │
│ (전체 24) (배우 5) (감독 3) (미분류 2) (+ 카테고리 추가) │  ← 카테고리 바
│                                                    │
│ ┌──────────┐ ┌──────────┐ ┌──────────┐             │
│ │  카드     │ │  카드     │ │  카드     │             │  ← 카드 그리드
│ └──────────┘ └──────────┘ └──────────┘             │
└────────────────────────────────────────────────────┘
```

**페이지 머리**

- 감싸는 요소: `flex flex-wrap items-end justify-between gap-4`
- 제목 아래에 전체 기사 수 배지 '총 N개의 뉴스'를 둔다: `rounded-full bg-indigo-50 px-3 py-1 text-sm font-medium tabular-nums text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300`. 카테고리 필터와 상관없이 전체 개수다.
- 오른쪽에 '뉴스 가져오기' 기본 버튼 (§4.1).

**카테고리 바** — 카드 목록 바로 위에 둔다.

- 순서: '전체' → DB 카테고리 (이름순) → '미분류' → **'+ 카테고리 추가' 버튼(항상 맨 끝)**
- 감싸는 요소: `flex flex-wrap items-center gap-2`. 화면이 좁으면 다음 줄로 넘어간다.
- 칩 스타일은 §4.3, 추가 버튼 스타일은 §4.4를 따른다.
- 선택 상태는 URL 검색 파라미터(`?category=<id>`, `?category=none`)로 관리해 새로 고침·공유해도 유지되게 한다.
- 칩마다 기사 수를 붙인다: `배우 <span class="tabular-nums text-zinc-500 dark:text-zinc-400">12</span>`. 선택된 칩에서는 `text-zinc-400 dark:text-zinc-500`. 스크린 리더용으로 숫자 뒤에 `sr-only` '개'를 둔다.

**카드 그리드**

- `grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3`
- 정렬: 발행 날짜 최신순.

### 3.3 카테고리 관리 (`/categories`)

- 페이지 머리: 제목 '카테고리 관리' + 오른쪽 보조 버튼 '미분류 다시 분류'
- 목록: 한 줄에 카테고리 하나. `divide-y divide-zinc-200 rounded-xl border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900`
- 각 줄: 이름(`font-medium`) + 설명(`text-sm text-zinc-500 line-clamp-2`) + 오른쪽에 '수정'·'삭제' 텍스트 버튼
- 삭제 전에는 "이 카테고리의 뉴스 N개가 '미분류'로 옮겨집니다"라고 확인을 받는다.

### 3.4 로그인 (`/sign-in`)

- Clerk `<SignIn>`을 화면 가운데에 둔다: `flex min-h-[70vh] items-center justify-center`. 모달이 아닌 임베드 방식을 유지한다.

## 4. 컴포넌트

### 4.1 버튼

| 종류 | 용도 | 클래스 |
| --- | --- | --- |
| 기본 | 뉴스 가져오기, 저장, 추가 | `inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50 dark:bg-indigo-500 dark:hover:bg-indigo-400` |
| 보조 | 뉴스 저장, 미분류 다시 분류, 취소 | `inline-flex items-center gap-2 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800` |
| 텍스트 | 수정, 삭제 | `text-sm text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100` (삭제는 `hover:text-red-600`) |

- 처리 중에는 버튼을 `disabled`로 바꾸고 문구를 바꾼다 (예: '뉴스 가져오는 중…'). 앞에 `size-4 animate-spin` 스피너를 둔다.

### 4.2 뉴스 카드

```
┌───────────────────────────────┐
│ IndieWire  2026. 11. 30.    ✕ │  ← 출처·날짜 (어디서·언제) + 삭제
│                               │
│ 한국어 번역 제목이 여기에 세 줄까지  │  ← 제목 (카드 전체가 원문 링크)
│ 표시됩니다                       │
│                               │
│ 3~4줄 한국어 요약. 요약 문장이 이어 │  ← 요약
│ 지고 네 줄을 넘으면 말줄임표로…    │
│                               │
│ ───────────────────────────── │
│ [배우]             [  뉴스 저장  ] │  ← 분류 + 동작
└───────────────────────────────┘
```

- 계층: 윗줄은 메타 정보(출처·날짜), 가운데는 읽을 내용(제목·요약), 아랫줄은 분류와 동작(카테고리 배지·저장). 같은 성격의 정보를 한 줄에 모은다.
- 카드: `group relative flex flex-col rounded-xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-6 dark:border-zinc-800 dark:bg-zinc-900`
- 호버: `transition duration-200 ease-out hover:border-zinc-300 hover:shadow-md motion-safe:hover:-translate-y-0.5 dark:hover:border-zinc-700`. 제목은 `group-hover:text-indigo-700 dark:group-hover:text-indigo-300`로 함께 바뀐다. 움직임은 `motion-safe:`로 감싸 '동작 줄이기' 설정을 따른다.
- 카드 전체가 원문 링크다. 제목 `<a>`에 `after:absolute after:inset-0 after:rounded-xl after:content-['']`를 줘 카드를 덮고, 삭제·저장 버튼은 `relative z-10`으로 그 위에 올린다.
- 윗줄: `flex items-start justify-between gap-3`
  - 메타: `text-[13px] leading-5` 안에 출처(`font-semibold text-zinc-800 dark:text-zinc-200`) + 날짜(`<time>`, `text-zinc-500 dark:text-zinc-400`, `ko-KR` 형식 `2026. 11. 30.`)
  - 아직 번역되지 않은 기사는 날짜 뒤에 '번역 전' 표시: `rounded border border-zinc-200 px-1.5 text-xs text-zinc-500 dark:border-zinc-700 dark:text-zinc-400`
  - 오른쪽 끝에 삭제 버튼(X 아이콘, `size-7 rounded-md text-zinc-400 hover:bg-zinc-100 hover:text-red-600`). 누르면 확인 없이 바로 지운다.
- 제목: `mt-3 line-clamp-3 text-lg font-semibold leading-snug tracking-tight text-zinc-900 dark:text-zinc-50`. 원문 링크(`<a target="_blank" rel="noopener noreferrer">`)로 감싼다.
- 요약: `mt-3 line-clamp-4 text-[15px] leading-7 text-zinc-600 dark:text-zinc-400`
- 아랫줄: `mt-auto pt-5` 안에 `flex items-start justify-between gap-3 border-t border-zinc-100 pt-4 dark:border-zinc-800` — 카드 높이가 달라도 아랫줄이 바닥에 붙는다.
  - 카테고리 배지(§4.5)는 버튼 높이에 맞춰 `py-1.5` 안에 둔다 (저장 오류 문구가 버튼 아래에 붙어도 배지가 위에 맞춰진다).
- 뉴스 저장 버튼 상태 (저장 위치는 Notion):
  - 저장 전: 보조 버튼 '뉴스 저장'
  - 저장 중: 비활성 + '저장 중…'
  - 저장됨: `inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-3 py-1.5 text-sm font-medium text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950 dark:text-emerald-400 dark:hover:bg-emerald-900` 배지 '✓ 저장됨'. `notionPageUrl`로 가는 링크로 만든다.

### 4.3 카테고리 칩

- 기본: `rounded-full border border-zinc-300 bg-white px-3.5 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800`
- 선택됨: `rounded-full border border-zinc-900 bg-zinc-900 px-3.5 py-1.5 text-sm font-medium text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900` + `aria-current="page"`
- 칩은 `<Link>`로 만들어 키보드로 이동할 수 있게 한다.

### 4.4 카테고리 추가 버튼

- 카테고리 바의 **맨 끝**에 둔다. 칩과 높이를 맞추되 점선 테두리로 구별한다.
- 클래스: `inline-flex items-center gap-1 rounded-full border border-dashed border-zinc-300 px-3.5 py-1.5 text-sm font-medium text-zinc-500 hover:border-indigo-400 hover:text-indigo-600 dark:border-zinc-700 dark:text-zinc-400 dark:hover:border-indigo-500 dark:hover:text-indigo-400`
- 문구: `+ 카테고리 추가`
- 누르면 작은 다이얼로그(`<dialog>`)를 연다.
  - 입력: 이름(필수), 설명(선택, "Claude가 분류할 때 참고합니다" 안내 문구)
  - 버튼: '취소'(보조), '추가'(기본)
  - 이름이 이미 있으면 입력 아래에 `text-sm text-red-600`로 "이미 있는 카테고리입니다"를 보여준다.
  - 추가에 성공하면 다이얼로그를 닫고 새 칩이 바에 나타난다.
- 다이얼로그: `w-full max-w-md rounded-xl border border-zinc-200 bg-white p-6 shadow-xl backdrop:bg-black/40 dark:border-zinc-800 dark:bg-zinc-900`

### 4.5 카테고리 배지 (카드 안)

- `rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300`
- '미분류'는 `bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400`

### 4.6 입력 필드

- `w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm placeholder:text-zinc-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-700 dark:bg-zinc-950`
- 라벨: `mb-1.5 block text-sm font-medium`

## 5. 상태 화면

| 상태 | 표시 |
| --- | --- |
| 기사 없음 | 그리드 자리에 `rounded-xl border border-dashed border-zinc-300 px-6 py-16 text-center` 상자: 필름 아이콘(`size-10 text-zinc-300`) + "아직 가져온 뉴스가 없어요"(`font-medium`) + 무엇을 가져오는지 한 줄(`text-sm text-zinc-500`) + '뉴스 가져오기' 버튼 |
| 필터 결과 없음 | 같은 상자에 "이 카테고리에 해당하는 뉴스가 없어요" + '전체 뉴스 보기' 보조 버튼 |
| 불러오는 중 | 카드와 같은 자리에 줄을 둔 스켈레톤 6개 (출처·날짜, 제목 2줄, 요약 3줄, 배지·버튼 아랫줄). 줄은 `rounded bg-zinc-200 animate-pulse dark:bg-zinc-800` (Suspense fallback) |
| 뉴스 가져오기 완료 | 페이지 머리 아래 안내 줄: "새 뉴스 8개를 가져왔어요" (`text-sm text-emerald-700`) |
| 오류 | `rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-400` 상자에 무엇이 실패했는지와 다시 시도 방법 |

## 6. 반응형

- 기준: 모바일 우선. `sm`(640px)에서 2열, `lg`(1024px)에서 3열.
- 모바일에서 페이지 머리는 제목 아래로 '뉴스 가져오기' 버튼이 내려온다 (`flex-wrap`).
- 모바일에서 헤더 내비게이션은 글자만 줄이고 숨기지 않는다 (링크가 두 개뿐).

## 7. 접근성

- 색만으로 상태를 구분하지 않는다: 선택된 칩은 `aria-current`, 저장됨은 '✓' 글자를 함께 쓴다.
- 새 창으로 열리는 원문 링크에는 `<span class="sr-only">(새 창)</span>`을 붙인다.
- 진행 상황 문구('뉴스 가져오는 중…', 완료 안내)는 `aria-live="polite"` 영역에 넣는다.
- 본문 글자와 바탕의 대비는 4.5:1 이상을 유지한다. 위 색 조합은 이 기준을 만족한다.
