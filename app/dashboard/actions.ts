"use server";

import { auth } from "@clerk/nextjs/server";
import { refresh } from "next/cache";
import { db } from "@/db";
import { categories } from "@/db/schema";

export type CreateCategoryState = {
  ok: boolean;
  error?: string;
  // 성공할 때마다 바뀌어 클라이언트가 다이얼로그를 닫을 수 있게 한다.
  createdId?: number;
};

const UNIQUE_VIOLATION = "23505";

function isUniqueViolation(error: unknown): boolean {
  const codes = [
    (error as { code?: string })?.code,
    (error as { cause?: { code?: string } })?.cause?.code,
  ];
  return codes.includes(UNIQUE_VIOLATION);
}

export async function createCategory(
  _prev: CreateCategoryState,
  formData: FormData,
): Promise<CreateCategoryState> {
  const { userId } = await auth();
  if (!userId) {
    return { ok: false, error: "로그인이 필요합니다." };
  }

  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();

  if (!name) {
    return { ok: false, error: "카테고리 이름을 입력하세요." };
  }
  if (name.length > 30) {
    return { ok: false, error: "이름은 30자 이하로 입력하세요." };
  }

  try {
    const [created] = await db
      .insert(categories)
      .values({ name, description })
      .returning({ id: categories.id });
    refresh();
    return { ok: true, createdId: created.id };
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { ok: false, error: "이미 있는 카테고리입니다." };
    }
    console.error("카테고리 추가 실패", error);
    return { ok: false, error: "카테고리를 추가하지 못했습니다. 잠시 후 다시 시도하세요." };
  }
}
