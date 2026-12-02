import "./globals.css";
export const metadata = {
  title: "账号管理中心",
  description: "团队 AI 账号工作台",
};
export default function Layout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
