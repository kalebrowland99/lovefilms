import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // lib/database.ts builds its data paths from process.cwd() at runtime,
  // which makes Next's output file tracing sweep the whole project root
  // (including the ~1 GB of hosted portfolio images in
  // public/team-portfolios/) into every API route that imports it.
  // That pushed the api/automation-settings Vercel Function to 498 MB,
  // over the 250 MB limit. These routes only read/write JSON under
  // data/, never the portfolio assets, so exclude them from tracing.
  outputFileTracingExcludes: {
    '/api/automation-settings': ['./public/team-portfolios/**', './public/team-portfolios/**/*'],
    '/api/contact': ['./public/team-portfolios/**', './public/team-portfolios/**/*'],
    '/api/copy-templates': ['./public/team-portfolios/**', './public/team-portfolios/**/*'],
    '/api/cron/follow-ups': ['./public/team-portfolios/**', './public/team-portfolios/**/*'],
    '/api/cron/send-scheduled-emails': ['./public/team-portfolios/**', './public/team-portfolios/**/*'],
    '/api/email-logs': ['./public/team-portfolios/**', './public/team-portfolios/**/*'],
    '/api/email-templates': ['./public/team-portfolios/**', './public/team-portfolios/**/*'],
    '/api/init-manual-templates': ['./public/team-portfolios/**', './public/team-portfolios/**/*'],
    '/api/inquiries': ['./public/team-portfolios/**', './public/team-portfolios/**/*'],
    '/api/manual-enrollment': ['./public/team-portfolios/**', './public/team-portfolios/**/*'],
    '/api/retry-email': ['./public/team-portfolios/**', './public/team-portfolios/**/*'],
    '/api/test-email': ['./public/team-portfolios/**', './public/team-portfolios/**/*'],
  },
  async headers() {
    return [
      {
        // Anonymous vendor portfolios: never index, even if a crawler
        // ignores the page metadata or robots.txt.
        source: '/team-portfolio/:path*',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' }],
      },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: 'me7aitdbxq.ufs.sh',
      },
      {
        protocol: 'https',
        hostname: 'firebasestorage.googleapis.com',
      },
      {
        protocol: 'https',
        hostname: 'static.showit.co',
      },
    ],
  },
};

export default nextConfig;
