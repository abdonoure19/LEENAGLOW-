import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { ImageResponse } from 'next/og'
import { getBrandPage } from '@/lib/db/queries/public'
import { isValidSlug } from '@/lib/slug'

/*
 * Image de partage (1200×630) générée côté serveur pour chaque marque :
 * aperçus WhatsApp, Facebook, LinkedIn, X sans JavaScript côté client.
 * Composition purement typographique : aucun logo de marque inventé.
 */
export const alt = 'Collaboration LeenaGlow'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

const font = (file: string) => readFile(join(process.cwd(), 'assets/fonts', file))

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const page = isValidSlug(slug) ? await getBrandPage(slug) : null
  // Marque inconnue ou inactive : aucune image (D23), comme la page.
  if (!page) return new Response('Introuvable', { status: 404 })
  const name = page.brand.name
  const [serif, serifExt, sans] = await Promise.all([
    font('dm-serif-display-latin-400-normal.woff'),
    font('dm-serif-display-latin-ext-400-normal.woff'),
    font('manrope-latin-700-normal.woff'),
  ])
  const nameSize = name.length > 18 ? 92 : name.length > 11 ? 120 : 150

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', background: '#F4EDE2', fontFamily: 'Manrope', color: '#1D2F24' }}>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '64px 72px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, fontSize: 30 }}>
            <div style={{ width: 52, height: 52, borderRadius: 26, background: '#24402F', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#F4EDE2', fontFamily: 'DM Serif Display', fontSize: 30 }}>L</div>
            <span style={{ fontFamily: 'DM Serif Display' }}>Leena</span>
            <span style={{ fontFamily: 'DM Serif Display', color: '#24402F', marginLeft: -16 }}>Glow</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: 26, letterSpacing: 2, textTransform: 'uppercase', color: '#4F5C53' }}>Collaboration UGC</span>
            <span style={{ fontFamily: 'DM Serif Display', fontSize: nameSize, lineHeight: 1, marginTop: 12, color: '#24402F' }}>{name}</span>
          </div>
          <span style={{ fontSize: 26, color: '#4F5C53' }}>Créatrice UGC beauté · Algérie</span>
        </div>
        <div style={{ width: 330, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', paddingBottom: 0 }}>
          <div style={{ width: 270, height: 470, borderRadius: '135px 135px 0 0', background: '#24402F', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', color: '#F4EDE2' }}>
            <span style={{ fontFamily: 'DM Serif Display', fontSize: 40 }}>Only honest</span>
            <span style={{ fontFamily: 'DM Serif Display', fontSize: 40, color: '#9CBF9F' }}>reviews.</span>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: 'DM Serif Display', data: serif, weight: 400, style: 'normal' },
        { name: 'DM Serif Display', data: serifExt, weight: 400, style: 'normal' },
        { name: 'Manrope', data: sans, weight: 700, style: 'normal' },
      ],
    },
  )
}
