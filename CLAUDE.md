# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Project

A web app for overseas film news. It fetches RSS feeds from IndieWire, Little White Lies and Letterboxd Journal when the user asks. Claude translates each title into Korean, writes a 3–4 line Korean summary and assigns a category. The results show as cards, and each card can be saved to Notion. `PRD.md` is the source of truth for requirements, the data model, routes and completion criteria. Read it before implementing features. The UI language is Korean.

`ui.md` is the UI guide: screen layouts, Tailwind class conventions for colors, type and spacing, and the specs for the components and empty, loading and error states. Follow it when building or changing any screen.

Current state: only the `create-next-app` scaffold exists (`app/layout.tsx`, `app/page.tsx`). No app code has been written yet.

## Commands

```bash
npm run dev      # dev server (Turbopack) at http://localhost:3000
npm run build    # production build; use it to type-check the whole project
npm run lint     # ESLint (flat config: next core-web-vitals + typescript)
npx drizzle-kit generate | migrate | push | studio   # once drizzle.config.ts exists
```

No test framework is set up yet.

## Stack and non-obvious config

- **Next.js 16 (App Router) + React 19.** The project is past your training data; see the AGENTS.md note above and read `node_modules/next/dist/docs/` before using a Next API.
- `next.config.ts` turns on `cacheComponents: true` and `partialPrefetching: true`. Those change how data fetching and caching behave in Server Components, so read those docs before writing data-loading code.
- **Tailwind CSS 4** goes through the `@tailwindcss/turbopack` loader in `next.config.ts`. There is no PostCSS config or `tailwind.config` file.
- Path alias `@/*` maps to the project root. There is no `src/` directory.
- Installed but not yet wired up:
  - `@clerk/nextjs`: every route requires login; unauthenticated users go to `/sign-in`.
  - `drizzle-orm` + `@neondatabase/serverless` (Neon Postgres) and `drizzle-kit`.
  - `@anthropic-ai/sdk`.
  - `rss-parser`.
  - `dotenv`: lets drizzle-kit read `.env*`.
- npm blocked the `esbuild` postinstall script, which drizzle-kit depends on. If drizzle-kit commands fail, run `npm install-scripts approve esbuild`.

## Planned architecture (from PRD)

- **Routes:**
  - `/sign-in`: Clerk sign-in.
  - `/`: news cards, the "fetch news" button and the category filter chips ('전체', each category, '미분류').
  - `/categories`: category CRUD and the "reclassify uncategorized" button.
- **Server-side operations:**
  - fetch news
  - reclassify
  - save to Notion
  - category create, update and delete
- **Tables:**
  - `categories`: `name` is unique; `description` is passed to Claude as classification guidance.
  - `articles`: `originalUrl` is unique and used for dedup. A null `categoryId` means '미분류'. `notionPageUrl` is set once the article is saved, and the card then shows '저장됨' to block duplicate saves.
- **Fetch pipeline:**
  - For each feed, take only the most recent ~10 items, to limit API cost and processing time.
  - Skip URLs that are already in the DB.
  - Use one Claude call per article (or batch several articles) to get the Korean title, Korean summary and a category chosen from the current DB category list. If none fits, the category is null ('미분류').
- **Deleting a category** sets its articles' `categoryId` to null.
- **Saving to Notion:** the server calls the Claude API with the Notion MCP server attached, and Claude creates the Notion page. How the server gets the Notion OAuth token is still an open question (PRD §9). The fallback is to self-host the official Notion MCP server.
- **Env vars:**
  - `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`
  - `CLERK_SECRET_KEY`
  - `DATABASE_URL`
  - `ANTHROPIC_API_KEY`
  - `NOTION_DATABASE_ID` (the database itself, not the page holding it)
  - `NOTION_MCP_URL` and `NOTION_MCP_AUTH_TOKEN`: the public HTTPS `/mcp` address of the self-hosted `@notionhq/notion-mcp-server` and its bearer token. `NOTION_API_TOKEN` (the integration token) is only used by that server.
- The Little White Lies and Letterboxd RSS URLs in the PRD are guesses. Check them before relying on them.
