import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { VENDOR_PORTFOLIOS, portfolioByCode } from '@/lib/vendor-portfolios';
import PixiesetGallery from './gallery';

export const dynamicParams = true;

export function generateStaticParams() {
  return VENDOR_PORTFOLIOS.map((p) => ({ code: p.code }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ code: string }>;
}): Promise<Metadata> {
  const { code } = await params;
  const portfolio = portfolioByCode(code);
  if (!portfolio) return { title: 'The Love Team', robots: { index: false, follow: false } };
  return {
    title: `${portfolio.label} | The Love Team`,
    description: 'Recent wedding work from a member of your local Love Team.',
    robots: { index: false, follow: false, nocache: true },
    other: { 'X-Robots-Tag': 'noindex, nofollow, noarchive' },
  };
}

export default async function TeamPortfolioPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const portfolio = portfolioByCode(code);
  if (!portfolio) notFound();

  return (
    <PixiesetGallery
      label={portfolio.label}
      city={portfolio.city}
      state={portfolio.state}
      images={portfolio.images}
      film={portfolio.film}
      poster={portfolio.poster}
    />
  );
}
