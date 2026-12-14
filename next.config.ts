import type { NextConfig } from 'next'

const isDev = process.env.NODE_ENV === 'development'

function getS3ImageOrigin(): { origin: string; hostname: string; protocol: 'https' } | null {
  const raw = process.env.S3_PUBLIC_BASE_URL?.trim()
  if (!raw) return null
  try {
    const parsed = new URL(raw)
    if (parsed.protocol !== 'https:') return null
    return { origin: parsed.origin, hostname: parsed.hostname, protocol: 'https' }
  } catch {
    return null
  }
}

const s3Image = getS3ImageOrigin()

/**
 * Content Security Policy sans nonce : conserve le rendu statique / ISR.
 * 'unsafe-inline' sur script-src est requis par Next.js sans nonce
 * (scripts d'hydratation inline). Aucun script tiers n'est autorisé.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' blob: data:${s3Image ? ` ${s3Image.origin}` : ''}`,
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ['upgrade-insecure-requests']),
].join('; ')

const securityHeaders = [
  { key: 'Content-Security-Policy', value: csp },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()',
  },
  ...(isDev
    ? []
    : [{ key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' }]),
]

const nextConfig: NextConfig = {
  // Les tests de bout en bout construisent dans un dossier séparé (.next-e2e)
  // pour ne jamais mélanger leurs données de test avec le build local.
  distDir: process.env.NEXT_DIST_DIR || '.next',
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  reactStrictMode: true,
  ...(s3Image
    ? {
        images: {
          remotePatterns: [{ protocol: s3Image.protocol, hostname: s3Image.hostname }],
        },
      }
    : {}),
  async headers() {
    const adminHeaders = [
      { key: 'Cache-Control', value: 'private, no-store, max-age=0' },
      { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
    ]
    return [
      { source: '/:path*', headers: securityHeaders },
      { source: '/admin', headers: adminHeaders },
      { source: '/admin/:path*', headers: adminHeaders },
    ]
  },
}

export default nextConfig
