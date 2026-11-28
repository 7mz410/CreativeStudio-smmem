import { cn } from '@/lib/utils'

/** Smmem star logo mark (public/smmem.svg, the Creative Studio star) */
export function LogoMark({ className, size = 36 }: { className?: string; size?: number }) {
  return (
    <img src="/smmem.svg" width={size} height={size} alt="" aria-hidden="true" className={cn('shrink-0', className)} />
  )
}

/** Full wordmark lockup */
export function Logo({ className, size = 32 }: { className?: string; size?: number }) {
  return (
    <span className={cn('inline-flex items-center gap-2 select-none', className)}>
      <LogoMark size={size} />
      <span className="leading-none" style={{ fontFamily: 'var(--cs-display)', fontSize: size * 0.8 }}>
        صمّم
      </span>
    </span>
  )
}
