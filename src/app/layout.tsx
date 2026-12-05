import "./globals.css";
import { PointerMotion } from "@/components/pointer-motion";
export const metadata = {
  title: "账号管理中心",
  description: "团队 AI 账号工作台",
};
export default function Layout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body><PointerMotion />{children}</body>
    </html>
  );
}
