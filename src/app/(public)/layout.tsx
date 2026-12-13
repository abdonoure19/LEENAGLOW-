import { Motion } from '@/components/public/Motion'
import { ProductSprite } from '@/components/public/ProductSprite'
import { SiteFooter } from '@/components/public/SiteFooter'
import { SiteHeader } from '@/components/public/SiteHeader'
import { WhatsAppFab } from '@/components/public/WhatsAppFab'
import { getPublicSettings } from '@/lib/db/queries/public'
import { readOr } from '@/lib/db/queries/safe'

/** Cadre commun des pages publiques : navigation, contact, WhatsApp, animations. */
export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const settings = await readOr('paramètres', getPublicSettings, null)
  return (
    <>
      <ProductSprite />
      <SiteHeader />
      {children}
      <SiteFooter settings={settings} />
      {settings ? <WhatsAppFab number={settings.whatsappNumber} /> : null}
      <Motion />
    </>
  )
}
