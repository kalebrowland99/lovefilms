import { NextRequest, NextResponse } from 'next/server';
import {
  NATIONWIDE_HEADER_VALUE,
  VISITOR_STATE_COOKIE,
  VISITOR_STATE_HEADER,
  resolveVisitorLocation,
} from '@/lib/visitor-location';

const COOKIE_MAX_AGE = 60 * 60; // 1 hour — keeps a ?state= override across in-site clicks

const LEGACY_HOSTS = new Set(['yourlovefilms.com', 'www.yourlovefilms.com']);

export function middleware(request: NextRequest) {
  const host = request.headers.get('host')?.toLowerCase() ?? '';

  // The legacy yourlovefilms.com domain is fully detached from The Love Team:
  // it no longer serves this site. A 410 tells search engines to drop the
  // old pages from their indexes. /call-confirmed stays reachable (Calendly
  // still redirects some bookings there) but is marked noindex, and /api
  // routes are outside this matcher so webhooks keep working.
  if (LEGACY_HOSTS.has(host)) {
    if (request.nextUrl.pathname === '/call-confirmed') {
      const response = NextResponse.next();
      response.headers.set('X-Robots-Tag', 'noindex, nofollow');
      return response;
    }
    return new NextResponse('This site is no longer available.', {
      status: 410,
      headers: { 'X-Robots-Tag': 'noindex, nofollow' },
    });
  }

  // The old film-only pricing page is retired on the main domain too.
  if (request.nextUrl.pathname === '/special') {
    const url = request.nextUrl.clone();
    url.pathname = '/';
    url.search = '';
    return NextResponse.redirect(url, 308);
  }

  const stateParam = request.nextUrl.searchParams.get('state');
  const location = resolveVisitorLocation({
    stateParam,
    cookieState: request.cookies.get(VISITOR_STATE_COOKIE)?.value,
    country: request.headers.get('x-vercel-ip-country'),
    region: request.headers.get('x-vercel-ip-country-region'),
  });

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set(
    VISITOR_STATE_HEADER,
    location.hasValidUSState && location.visitorStateAbbreviation
      ? location.visitorStateAbbreviation
      : NATIONWIDE_HEADER_VALUE,
  );

  const response = NextResponse.next({
    request: { headers: requestHeaders },
  });

  response.headers.set('Vary', 'x-vercel-ip-country, x-vercel-ip-country-region');

  if (stateParam !== null) {
    if (location.hasValidUSState && location.visitorStateAbbreviation) {
      response.cookies.set(VISITOR_STATE_COOKIE, location.visitorStateAbbreviation, {
        path: '/',
        maxAge: COOKIE_MAX_AGE,
        sameSite: 'lax',
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
      });
    } else {
      // Invalid or empty ?state= drops any previous override.
      response.cookies.delete(VISITOR_STATE_COOKIE);
    }
  }

  return response;
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|mp4|ico|woff2?)$).*)',
  ],
};
