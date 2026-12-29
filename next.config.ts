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
    // The dynamic notes page reads from Firestore. Its media is served separately.
    '/?notesSlug?': ['./public/**', './public/**/*'],
    '/\\[notesSlug\\]': ['./public/**', './public/**/*'],
    '/api/**': ['./public/**', './public/**/*'],
    '/api/**/*': ['./public/**', './public/**/*'],
    '/api/automation-settings': ['./public/**', './public/**/*'],
    '/api/contact': ['./public/**', './public/**/*'],
    '/api/copy-templates': ['./public/**', './public/**/*'],
    '/api/cron/follow-ups': ['./public/**', './public/**/*'],
    '/api/cron/send-scheduled-emails': ['./public/**', './public/**/*'],
    '/api/email-logs': ['./public/**', './public/**/*'],
    '/api/email-templates': ['./public/**', './public/**/*'],
    '/api/init-manual-templates': ['./public/**', './public/**/*'],
    '/api/inquiries': ['./public/**', './public/**/*'],
    '/api/manual-enrollment': ['./public/**', './public/**/*'],
    '/api/retry-email': ['./public/**', './public/**/*'],
    '/api/test-email': ['./public/**', './public/**/*'],
  },
  async rewrites() {
    return {
      beforeFiles: [{
        source: '/:first([a-z][a-z-]*)',
        has: [{ type: 'query', key: 'key', value: '(?<token>[a-f0-9]{48})' }],
        destination: '/notes-:token',
      }],
    };
  },
  async headers() {
    return [
      ...['/notes-:token([a-f0-9]{48})', '/:first([a-z][a-z-]*)'].map((source, index) => ({
        source,
        ...(index ? { has: [{ type: 'query' as const, key: 'key', value: '[a-f0-9]{48}' }] } : {}),
        // Keep private recap URLs and their contents out of analytics and session replay.
        headers: [
          { key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive, nosnippet' },
          { key: 'Referrer-Policy', value: 'no-referrer' },
          { key: 'Cache-Control', value: 'private, no-store, max-age=0' },
          { key: 'Content-Security-Policy', value: [
            "default-src 'self'",
            "script-src 'self' 'unsafe-inline'",
            "connect-src 'self'",
            "img-src 'self' data: blob:",
            "style-src 'self' 'unsafe-inline'",
            "media-src 'self' blob: https://firebasestorage.googleapis.com",
            "frame-src https://www.youtube-nocookie.com https://www.youtube.com https://drive.google.com",
            "object-src 'none'",
            "base-uri 'self'",
            "form-action 'self'",
            "frame-ancestors 'none'",
          ].join('; ') },
        ],
      })),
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
