import type { Metadata } from "next";
import OnboardingGate from "@/components/OnboardingGate";
import UtTracker from "@/components/UtTracker";
import { getCurrentUser } from "@/lib/supabase/server";
import "./globals.css";

export const metadata: Metadata = {
  title: "Steadi",
  description: "경험을 카드로 모아 성장의 순간을 발견하는 Steadi",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // 로그인한 사용자는 온보딩 검사(전시 시연용)를 건너뛴다. 로그인 안 한 사용자를 막는 건 src/proxy.ts
  const loggedIn = Boolean(await getCurrentUser());
  return (
    <html lang="ko">
      <head>
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/sun-typeface/SUIT@2/fonts/variable/woff2/SUIT-Variable.css"
        />
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/wanteddev/wanted-sans@v1.0.3/packages/wanted-sans/fonts/webfonts/variable/split/WantedSansVariable.min.css"
        />
      </head>
      <body>
        <UtTracker />
        <OnboardingGate loggedIn={loggedIn}>{children}</OnboardingGate>
      </body>
    </html>
  );
}
