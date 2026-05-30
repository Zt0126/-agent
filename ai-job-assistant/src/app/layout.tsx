import type { Metadata } from "next"
import { assertProductionConfig } from "@/lib/data/mode"
import { ThemeProvider } from "@/components/ThemeProvider"
import "./globals.css"

assertProductionConfig()

export const metadata: Metadata = {
  title: "JobRadar AI — 智能招聘雷达",
  description: "招聘信息聚合与AI简历优化平台",
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="zh-CN" className="antialiased" suppressHydrationWarning>
      <body className="min-h-screen bg-background text-foreground">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  )
}
