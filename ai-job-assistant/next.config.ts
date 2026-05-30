import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  pageExtensions: ["tsx", "ts"],
  // Keep pdfjs-dist and mammoth as external on server — they are only used
  // in client components via dynamic import() for resume file parsing.
  serverExternalPackages: ["pdfjs-dist", "mammoth"],
  async redirects() {
    return [
      { source: "/jobs", destination: "/positions", permanent: true },
      { source: "/jobs/:id", destination: "/positions", permanent: true },
      { source: "/import", destination: "/positions", permanent: true },
    ]
  },
}

export default nextConfig
