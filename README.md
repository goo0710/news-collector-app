# 해외 영화 뉴스 모음 (news-collector)

해외 영화 뉴스 사이트의 RSS를 필요할 때 가져와서, Claude가 한국어로 번역·요약하고 카테고리별로 분류해 카드로 보여주는 웹앱입니다. 마음에 드는 뉴스는 카드의 **'뉴스 저장'** 버튼으로 Notion 데이터베이스에 저장할 수 있습니다.

## 주요 기능

- **뉴스 가져오기**: IndieWire, Letterboxd Journal, BFI의 RSS에서 최근 기사를 사이트별로 최대 10개씩 가져옵니다. 이미 저장된 기사(같은 URL)는 건너뜁니다.
- **번역·요약·분류**: Claude가 기사마다 한국어 제목, 3~4문장 요약을 만들고, 등록된 카테고리 중 알맞은 것을 고릅니다. 맞는 카테고리가 없으면 '미분류'로 둡니다.
- **카테고리**: 카테고리를 추가하고, 칩으로 걸러 봅니다. '미분류 다시 분류'로 미분류 기사를 현재 카테고리 목록에 맞춰 다시 분류합니다.
- **뉴스 저장**: 카드의 '뉴스 저장' 버튼을 누르면 Notion 데이터베이스에 페이지가 만들어지고, 버튼이 Notion 페이지로 가는 '✓ 저장됨' 배지로 바뀝니다.
- **로그인**: 모든 화면은 Clerk 로그인이 필요합니다.

## 기술 스택

| 영역 | 기술 |
| --- | --- |
| 프레임워크 | Next.js 16 (App Router), React 19, TypeScript |
| 스타일 | Tailwind CSS 4 |
| 로그인 | Clerk |
| 데이터베이스 | Neon (Postgres) + Drizzle ORM |
| 번역·요약·분류 | Claude API (`@anthropic-ai/sdk`) |
| Notion 저장 | Claude API MCP 커넥터 + Notion MCP 서버 |
| RSS 파싱 | rss-parser |

## 시작하기

### 1. 준비물

- Node.js 20 이상
- [Clerk](https://dashboard.clerk.com) 애플리케이션
- [Neon](https://neon.tech) Postgres 데이터베이스
- [Anthropic API 키](https://platform.claude.com)
- Notion 저장을 쓰려면: Notion 내부 통합(integration)과 저장할 데이터베이스 ([Notion 저장 설정](#notion-저장-설정) 참고)

### 2. 설치

```bash
npm install
```

npm이 `esbuild`의 설치 스크립트를 막아 `drizzle-kit` 명령이 실패하면 아래를 실행합니다.

```bash
npm install-scripts approve esbuild
```

### 3. 환경 변수

프로젝트 루트에 `.env.local`을 만들고 아래 값을 채웁니다. 이 파일은 `.gitignore`에 들어 있어 커밋되지 않습니다.

```bash
# Clerk
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=
CLERK_SECRET_KEY=
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in

# Neon Postgres
DATABASE_URL=

# Anthropic
ANTHROPIC_API_KEY=

# Notion 저장
NOTION_API_TOKEN=          # Notion 통합 토큰 (ntn_...). Notion MCP 서버만 사용
NOTION_DATABASE_ID=        # 저장할 데이터베이스 ID (32자리)
NOTION_MCP_URL=            # Notion MCP 서버의 공개 HTTPS 주소 (…/mcp)
NOTION_MCP_AUTH_TOKEN=     # Notion MCP 서버 접근용 비밀 토큰
```

`ANTHROPIC_API_KEY`가 없으면 기사는 가져오지만 번역·요약·분류는 건너뜁니다. Notion 관련 값이 없으면 '뉴스 저장'을 눌렀을 때 설정이 없다는 안내가 나옵니다.

### 4. 데이터베이스 마이그레이션

```bash
npx drizzle-kit migrate
```

### 5. 실행

```bash
npm run dev
```

http://localhost:3000 에 접속해 로그인한 뒤 `/dashboard`에서 '뉴스 가져오기'를 누릅니다.

## Notion 저장 설정

Claude API가 Notion MCP 서버를 호출해 페이지를 만듭니다. Claude API는 Anthropic 서버에서 MCP 서버에 접속하므로, MCP 서버는 **인터넷에서 접근할 수 있는 HTTPS 주소**여야 합니다(`localhost`는 안 됩니다).

### 1. Notion 통합과 데이터베이스

1. [Notion 통합 페이지](https://www.notion.so/profile/integrations)에서 내부 통합을 만들고 토큰을 `NOTION_API_TOKEN`에 넣습니다.
2. Notion 페이지에서 `/데이터베이스`로 데이터베이스를 만들고 아래 속성을 추가합니다. 이름과 유형이 정확히 같아야 합니다. (`/표`로 만드는 단순 표는 안 됩니다.)

   | 속성 이름 | 유형 |
   | --- | --- |
   | 제목 | 제목 |
   | 요약 | 텍스트 |
   | 카테고리 | 선택 |
   | 출처 | 선택 |
   | 발행일 | 날짜 |
   | 원문 링크 | URL |

3. 데이터베이스가 있는 페이지의 `···` → **연결**에서 통합을 추가합니다.
4. 데이터베이스 ID(페이지 ID가 아닌 데이터베이스 자체의 32자리 ID)를 `NOTION_DATABASE_ID`에 넣습니다.

### 2. Notion MCP 서버 실행

접근 토큰을 하나 만들어 `NOTION_MCP_AUTH_TOKEN`에 넣습니다.

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

공식 [Notion MCP 서버](https://github.com/makenotion/notion-mcp-server)를 HTTP 모드로 실행합니다. 개발 서버가 3000번을 쓰므로 3001번으로 띄웁니다.

```bash
NOTION_TOKEN=<NOTION_API_TOKEN 값> \
  npx @notionhq/notion-mcp-server --transport http --port 3001 --auth-token <NOTION_MCP_AUTH_TOKEN 값>
```

### 3. 공개 HTTPS 주소 열기

개발 중에는 [cloudflared](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/) 임시 터널을 씁니다.

```bash
cloudflared tunnel --url http://localhost:3001
```

출력된 `https://….trycloudflare.com` 주소 뒤에 `/mcp`를 붙여 `NOTION_MCP_URL`에 넣습니다. 임시 터널 주소는 다시 실행할 때마다 바뀌므로 그때마다 `NOTION_MCP_URL`도 고쳐야 합니다. 운영 환경에서는 MCP 서버를 Render, Railway 같은 곳에 `--host 0.0.0.0`으로 배포하고 고정 주소를 씁니다.

> 공식 Notion MCP 서버 저장소는 더 이상 적극적으로 유지·지원되지 않으며, Notion은 원격 Notion MCP(OAuth 방식)를 권장합니다. 이 프로젝트는 서버에서 OAuth 흐름 없이 쓰기 위해 직접 실행 방식을 택했습니다.

## 명령어

| 명령 | 설명 |
| --- | --- |
| `npm run dev` | 개발 서버 (http://localhost:3000) |
| `npm run build` | 프로덕션 빌드. 전체 타입 검사도 함께 합니다 |
| `npm run start` | 빌드한 앱 실행 |
| `npm run lint` | ESLint 검사 |
| `npx drizzle-kit generate` | `db/schema.ts` 변경으로 마이그레이션 파일 생성 |
| `npx drizzle-kit migrate` | 마이그레이션 적용 |
| `npx drizzle-kit studio` | DB를 브라우저에서 보기 |

## 폴더 구조

```
app/
  dashboard/          뉴스 카드 목록, 카테고리 필터, 서버 액션
  sign-in/            Clerk 로그인 화면
db/
  schema.ts           categories, articles 테이블
lib/
  ai/                 Claude 번역·요약·분류
  feeds/              RSS 소스 목록과 가져오기
  notion/             Notion 저장 (Claude API + Notion MCP)
drizzle/              마이그레이션 파일
proxy.ts              로그인 보호 (Clerk)
PRD.md                요구사항, 데이터 모델, 완료 기준
ui.md                 화면 구성과 컴포넌트 스타일 가이드
```

## 아직 남은 작업

- `/` 홈 화면은 아직 안내 문구만 있습니다. 뉴스 목록은 `/dashboard`에 있습니다.
- 카테고리 수정·삭제와 `/categories` 화면은 아직 없습니다.

자세한 요구사항은 [PRD.md](PRD.md), 화면 규칙은 [ui.md](ui.md)를 참고하세요.
