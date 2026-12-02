import type { Metadata } from "next";
import { Suspense } from "react";
import { SignIn } from "@clerk/nextjs";

export const metadata: Metadata = {
  title: "로그인 | 해외 영화 뉴스",
};

// 로그인·회원가입 뒤 바로 뉴스 목록으로 보낸다.
const AFTER_SIGN_IN_URL = "/dashboard";

export default function SignInPage() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="text-3xl font-semibold tracking-tight">해외 영화 뉴스</h1>
      <p className="text-zinc-600 dark:text-zinc-400">
        IndieWire, Little White Lies, Letterboxd Journal 소식을 한국어로
        모아봅니다.
      </p>

      {/* 모달 형태의 로그인 창.
          Clerk <SignIn> 을 이 경로에 직접 두어야 구글 로그인 콜백(/sign-in/sso-callback)과
          처음 쓰는 계정의 회원가입 전환(/sign-in/create/...)을 Clerk가 스스로 처리한다. */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="로그인"
        className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4 backdrop-blur-sm"
      >
        <Suspense fallback={null}>
          <SignIn
            routing="path"
            path="/sign-in"
            withSignUp
            fallbackRedirectUrl={AFTER_SIGN_IN_URL}
            signUpFallbackRedirectUrl={AFTER_SIGN_IN_URL}
          />
        </Suspense>
      </div>
    </main>
  );
}
