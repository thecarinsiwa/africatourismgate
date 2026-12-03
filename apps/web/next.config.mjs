import createNextIntlPlugin from 'next-intl/plugin';
import { loadRootEnv } from '../../packages/config/load-root-env.mjs';
import { ADMIN_ONLY_PATHS, ATG_DOMAINS } from '../../packages/config/domains.mjs';
import {
  isRemoteApiDev,
  getRemoteApiTargetUrl,
  resolveDevApiUrl,
} from '../../packages/config/remote-api-dev.mjs';

loadRootEnv(import.meta.url);

const withNextIntl = createNextIntlPlugin('./i18n/request.ts');

const isProduction = process.env.NODE_ENV === 'production';
const webPort = process.env.WEB_PORT ?? '3002';
const explicitApiUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '');
const remoteProxy = !isProduction && isRemoteApiDev();

const apiUrl = remoteProxy
  ? resolveDevApiUrl({ appPort: webPort })
  : explicitApiUrl ??
    (isProduction ? ATG_DOMAINS.api.url : resolveDevApiUrl({ appPort: webPort }));

const adminBaseUrl =
  process.env.NEXT_PUBLIC_ADMIN_URL?.replace(/\/$/, '') ??
  (process.env.NODE_ENV === 'production'
    ? ATG_DOMAINS.admin.url
    : `http://localhost:${process.env.ADMIN_PORT ?? '3001'}`);

const gapPublicUrl =
  process.env.NEXT_PUBLIC_GAP_URL?.replace(/\/$/, '') ??
  (isProduction ? ATG_DOMAINS.gap.url : `http://localhost:${process.env.GAP_PORT ?? '3004'}`);

const AUTH_EXACT_PATHS = new Set([
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
]);

/**
 * Baseline security headers + permissive CSP (allows inline theme/locale scripts).
 * Tighten script-src with nonces in a later pass - not in this change.
 */
function buildContentSecurityPolicy() {
  const connectSrc = new Set([
    "'self'",
    'https://app-africatourismgate.org',
    'https://*.africatourismgate.org',
    'https://*.tile.openstreetmap.org',
    'https://tile.openstreetmap.org',
    // Leaflet itinerary road routing (override via NEXT_PUBLIC_OSRM_URL).
    'https://router.project-osrm.org',
    // Geocode free-text vehicle route cities (departure / arrival).
    'https://nominatim.openstreetmap.org',
  ]);

  try {
    connectSrc.add(new URL(apiUrl).origin);
  } catch {
    // ignore invalid NEXT_PUBLIC_API_URL
  }

  const osrmUrl = process.env.NEXT_PUBLIC_OSRM_URL?.trim();
  if (osrmUrl) {
    try {
      connectSrc.add(new URL(osrmUrl).origin);
    } catch {
      // ignore invalid NEXT_PUBLIC_OSRM_URL
    }
  }

  if (!isProduction) {
    for (const host of ['localhost', '127.0.0.1']) {
      connectSrc.add(`http://${host}:3000`);
      connectSrc.add(`http://${host}:${webPort}`);
      connectSrc.add(`ws://${host}:${webPort}`);
      connectSrc.add(`wss://${host}:${webPort}`);
    }
  }

  const scriptSrc = isProduction
    ? "'self' 'unsafe-inline'"
    : "'self' 'unsafe-inline' 'unsafe-eval'";

  const directives = [
    "default-src 'self'",
    `script-src ${scriptSrc}`,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    // https: covers Wikimedia / remote CMS assets; http: covers local API uploads in dev.
    "img-src 'self' data: blob: https: http:",
    // next/font self-hosts; fonts.gstatic.com covers Google Fonts CDN (and tooling that loads them).
    "font-src 'self' data: https://fonts.gstatic.com",
    `connect-src ${[...connectSrc].join(' ')}`,
    "media-src 'self' blob:",
    "worker-src 'self' blob:",
    "frame-src 'self' https://checkout.stripe.com https://js.stripe.com https://hooks.stripe.com",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "object-src 'none'",
    "form-action 'self' https://checkout.stripe.com https://*.stripe.com https://accounts.google.com",
  ];

  if (isProduction) {
    directives.push('upgrade-insecure-requests');
  }

  return directives.join('; ');
}

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  {
    key: 'Permissions-Policy',
    // Camera used for manifest / payment-proof capture on checkout.
    value: 'camera=(self), microphone=(), geolocation=(), payment=()',
  },
  { key: 'Content-Security-Policy', value: buildContentSecurityPolicy() },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Isolate E2E prod builds (NEXT_DIST_DIR=.next-e2e) from a concurrent `pnpm dev`
  // writing the same apps/web/.next - avoids webpack-runtime "reading 'call'" under next start.
  distDir: process.env.NEXT_DIST_DIR || '.next',
  transpilePackages: ['@africatourismgate/ui', '@africatourismgate/types'],
  env: {
    NEXT_PUBLIC_API_URL: apiUrl,
    NEXT_PUBLIC_GAP_URL: gapPublicUrl,
    WEB_PORT: webPort,
    ATG_REMOTE_API_URL: remoteProxy ? getRemoteApiTargetUrl() : '',
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: securityHeaders,
      },
    ];
  },
  images: {
    // CI / E2E: skip optimizer upstream fetches (Wikimedia 429/404 noise & flakiness).
    unoptimized:
      process.env.CI === 'true' || process.env.NEXT_IMAGE_UNOPTIMIZED === '1',
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'upload.wikimedia.org',
      },
      {
        protocol: 'http',
        hostname: 'localhost',
        pathname: '/api/uploads/**',
      },
      {
        protocol: 'https',
        hostname: 'app-africatourismgate.org',
        pathname: '/api/uploads/**',
      },
    ],
  },
  async redirects() {
    const redirects = [];

    // Checkout legacy → /booking/* (must precede ADMIN_ONLY /reservations catch-all)
    const legacyCheckoutRedirects = [
      ['/reservations/cart', '/booking/cart'],
      ['/reservations/recap', '/booking/recap'],
      ['/reservations/success', '/booking/success'],
      ['/reservations/cancel', '/booking/cancel'],
    ];
    for (const [source, destination] of legacyCheckoutRedirects) {
      redirects.push({ source, destination, permanent: true });
    }

    for (const path of ADMIN_ONLY_PATHS) {
      redirects.push({
        source: path,
        destination: `${adminBaseUrl}${path}`,
        permanent: true,
      });

      if (!AUTH_EXACT_PATHS.has(path)) {
        redirects.push({
          source: `${path}/:path*`,
          destination: `${adminBaseUrl}${path}/:path*`,
          permanent: true,
        });
      }
    }

    const legacyAboutRedirects = [
      ['/a-propos', '/about/who-we-are'],
      ['/a-propos/qui-nous-sommes', '/about/who-we-are'],
      ['/a-propos/notre-histoire', '/about/our-history'],
      ['/a-propos/equipe', '/about/team'],
      ['/a-propos/comment-nous-travaillons', '/about/how-we-work'],
      ['/a-propos/gouvernance', '/about/governance'],
      ['/a-propos/rapports-finances', '/about/reports'],
      ['/a-propos/responsabilite', '/about/responsibility'],
      ['/a-propos/medias-ressources', '/about/media-resources'],
      ['/a-propos/contact', '/about/contact'],
    ];

    for (const [source, destination] of legacyAboutRedirects) {
      redirects.push({ source, destination, permanent: true });
    }

    return redirects;
  },
};

export default withNextIntl(nextConfig);
