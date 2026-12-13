/** Une illustration du sprite (voir ProductSprite). Toujours décorative. */
export const PRODUCTS = {
  serum: '0 0 120 280',
  jar: '0 0 220 170',
  lip: '0 0 80 270',
  pump: '0 0 140 310',
  tube: '0 0 100 290',
  leaf: '0 0 120 200',
  drop: '0 0 40 56',
  swatch: '0 0 260 90',
} as const

export type ProductName = keyof typeof PRODUCTS

type Props = {
  name: ProductName
  className?: string
  align?: 'bottom' | 'center' | 'none'
  style?: React.CSSProperties
}

export function Product({ name, className, align = 'bottom', style }: Props) {
  const par = align === 'bottom' ? 'xMidYMax meet' : align === 'center' ? 'xMidYMid meet' : 'none'
  return (
    <svg viewBox={PRODUCTS[name]} preserveAspectRatio={par} className={className} style={style} aria-hidden="true" focusable="false">
      <use href={`#p-${name}`} />
    </svg>
  )
}
