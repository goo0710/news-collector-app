import { redirect } from "next/navigation";

// 홈은 따로 화면이 없고 뉴스 목록(/dashboard)으로 보낸다.
export default function Home() {
  redirect("/dashboard");
}
