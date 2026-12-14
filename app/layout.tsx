import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "문명정원 — 역사로 자라는 나의 나라",
  description: "초등학교 5학년 수준의 역사 탐험, 인물 수집, 문명 발전과 나라 꾸미기.",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body className="antialiased">{children}</body>
    </html>
  );
}
