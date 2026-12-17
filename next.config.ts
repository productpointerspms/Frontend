import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    qualities: [75, 90],
  },
  logging: {
    fetches: {
      fullUrl: false,
    },
  },
  // Old per-program checkout pages were consolidated into one shared,
  // program-aware /checkout route — send any stale links there instead of 404s.
  async redirects() {
    return [
      { source: "/ppap/checkout", destination: "/checkout?program=PPAP", permanent: false },
      { source: "/ppip/checkout", destination: "/checkout?program=PPIP", permanent: false },
      // Program pages moved from acronyms to readable paths.
      { source: "/ppap", destination: "/accelerator", permanent: true },
      { source: "/ppap/:path*", destination: "/accelerator/:path*", permanent: true },
      { source: "/ppip", destination: "/apprenticeship", permanent: true },
      { source: "/ppip/:path*", destination: "/apprenticeship/:path*", permanent: true },
      { source: "/ppmp", destination: "/mastery", permanent: true },
      { source: "/ppmp/:path*", destination: "/mastery/:path*", permanent: true },
      { source: "/ppfp", destination: "/fintech", permanent: true },
      { source: "/ppfp/:path*", destination: "/fintech/:path*", permanent: true },
      // /about was removed from the nav and is no longer a public page.
      { source: "/about", destination: "/", permanent: false },
      { source: "/about/:path*", destination: "/", permanent: false },
    ];
  },
};

export default nextConfig;
