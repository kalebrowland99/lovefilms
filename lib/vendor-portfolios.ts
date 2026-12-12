/**
 * Anonymous vendor bench portfolios, served at /team-portfolio/<code>.
 *
 * Anti-scalping rules (owner directive, Dec 10, 2026):
 * - A page shows wedding work ONLY. No vendor name, business name,
 *   Instagram, website, or any outbound link to the vendor.
 * - The vendor identity lives only in the private Vendor Bench sheet,
 *   keyed by `code`. Identity is revealed only after the couple is
 *   fully booked in HoneyBook.
 * - Images/films here are hosted copies on our own server, sanitized
 *   (EXIF stripped, generic file names, no watermarked picks where a
 *   clean copy exists). Source URLs never appear in this file.
 * - Every page is noindex/nofollow/noarchive, the route is disallowed
 *   in robots.txt, and it is never linked from public pages or the
 *   sitemap. Pages are shared only inside post-call texts / notes.
 */
import data from './vendor-portfolios.json';

export type VendorPortfolio = {
  code: string;
  label: string;
  city: string;
  state: string;
  service: string;
  /** Hosted, sanitized image paths, e.g. /team-portfolios/<code>/img-01.jpg */
  images: string[];
  /** Hosted film path (our server only, credits trimmed), or null. */
  film: string | null;
  poster: string | null;
};

export const VENDOR_PORTFOLIOS: VendorPortfolio[] = data as VendorPortfolio[];

export function portfolioByCode(code: string): VendorPortfolio | undefined {
  return VENDOR_PORTFOLIOS.find((p) => p.code === code);
}
