import {
  index,
  integer,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

// 카테고리는 모든 사용자가 함께 사용한다.
export const categories = pgTable("categories", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: text("name").notNull().unique(),
  // Claude가 분류할 때 참고하는 기준 설명
  description: text("description").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const articles = pgTable(
  "articles",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    source: text("source").notNull(),
    originalTitle: text("original_title").notNull(),
    // 중복 수집 방지 기준
    originalUrl: text("original_url").notNull().unique(),
    // RSS 소개글 (HTML 제거). Claude가 요약할 때 참고한다.
    originalSummary: text("original_summary"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    // null이면 아직 Claude가 번역·요약하지 않은 기사
    titleKo: text("title_ko"),
    summaryKo: text("summary_ko"),
    // null이면 '미분류'. 카테고리를 삭제하면 null로 바뀐다.
    categoryId: integer("category_id").references(() => categories.id, {
      onDelete: "set null",
    }),
    // 값이 있으면 Notion에 저장된 상태
    notionPageUrl: text("notion_page_url"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("articles_category_id_idx").on(table.categoryId),
    index("articles_published_at_idx").on(table.publishedAt),
  ],
);

export type Category = typeof categories.$inferSelect;
export type NewCategory = typeof categories.$inferInsert;
export type Article = typeof articles.$inferSelect;
export type NewArticle = typeof articles.$inferInsert;
