/** Icônes au trait (reprises du prototype). Toujours décoratives : le texte voisin porte le sens. */
type P = { className?: string; size?: number }
const base = (size = 20) => ({ width: size, height: size, viewBox: '0 0 24 24', 'aria-hidden': true as const, focusable: false as const })

export const PhoneIcon = ({ className, size }: P) => (
  <svg {...base(size)} className={className} fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2" />
  </svg>
)
export const MailIcon = ({ className, size }: P) => (
  <svg {...base(size)} className={className} fill="none" stroke="currentColor" strokeWidth="2">
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <path d="M3 7l9 6 9-6" />
  </svg>
)
export const InstagramIcon = ({ className, size }: P) => (
  <svg {...base(size)} className={className} fill="none" stroke="currentColor" strokeWidth="2">
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.5" cy="6.5" r="1" fill="currentColor" />
  </svg>
)
export const TikTokIcon = ({ className, size }: P) => (
  <svg {...base(size)} className={className} fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M14 3v11a4 4 0 11-4-4M14 3c1 3 3 5 6 5" />
  </svg>
)
export const WhatsAppIcon = ({ className, size = 30 }: P) => (
  <svg {...base(size)} className={className} fill="currentColor">
    <path d="M12 2a10 10 0 00-8.6 15.1L2 22l5-1.3A10 10 0 1012 2zm0 18.2a8.2 8.2 0 01-4.2-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1112 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 01-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 00-.7.3 3 3 0 00-.9 2.2 5.2 5.2 0 001.1 2.7 11.8 11.8 0 004.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 001.8-1.3 2.2 2.2 0 00.1-1.3c0-.1-.2-.2-.5-.3z" />
  </svg>
)
export const ExternalIcon = ({ className, size = 14 }: P) => (
  <svg {...base(size)} className={className} fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5" />
  </svg>
)
