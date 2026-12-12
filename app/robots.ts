import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        // Anonymous vendor portfolios and per-lead notes assets must
        // never be indexed. Pages also carry noindex metadata as a
        // second layer.
        disallow: ['/team-portfolio/'],
      },
    ],
  };
}
