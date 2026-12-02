import "server-only";

import Anthropic from "@anthropic-ai/sdk";

// 번역·요약·분류에 쓰는 모델. 비용을 줄이려면 "claude-haiku-5-5"나 "claude-sonnet-5-5"로 바꾼다.
export const MODEL = "claude-opus-5-5";

export function isAiConfigured(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

let client: Anthropic | undefined;

// 키가 없을 때 모듈을 불러오기만 해도 실패하지 않도록 처음 쓸 때 만든다.
// ANTHROPIC_API_KEY를 환경 변수에서 읽는다.
export function getAnthropic(): Anthropic {
  client ??= new Anthropic();
  return client;
}
