import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse, type NextRequest } from "next/server";

const isPublicRoute = (request: NextRequest) =>
  request.nextUrl.pathname === "/sign-in" ||
  request.nextUrl.pathname.startsWith("/sign-in/");

export default clerkMiddleware(async (auth, request) => {
  if (isPublicRoute(request)) {
    // 이미 로그인한 사용자가 /sign-in 에 오면 뉴스 목록으로 보낸다.
    const { userId } = await auth();
    if (userId) {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
    return;
  }

  // 로그인하지 않은 사용자는 NEXT_PUBLIC_CLERK_SIGN_IN_URL(/sign-in)로 이동한다.
  await auth.protect();
});

export const config = {
  matcher: [
    // Next 내부 파일과 정적 파일은 제외한다.
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // API 라우트는 항상 실행한다.
    "/(api|trpc)(.*)",
  ],
};
