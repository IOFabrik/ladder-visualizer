import { navigatorDefaults, uiDefaults } from '../../styles/cssDefaults';

export interface ChangeCountBadgeProps {
  count: number;
  /** Description of the counted items, for example "changed tasks". */
  label: string;
  className?: string;
}

/** Counts come from the comparison engine. Zero has no visible badge. */
export function ChangeCountBadge({ count, label, className }: ChangeCountBadgeProps) {
  if (count <= 0) return null;
  const description = `${count} ${label}`;
  const size = `${Math.max(1.75, String(count).length * 0.65 + 0.6)}em`;
  return <span className={className} role="img" title={description} aria-label={description} style={{
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
    width: size, height: size, borderRadius: '50%',
    fontFamily: `var(--lv-font-family, ${uiDefaults.fontFamily})`, fontSize: '11px', lineHeight: 1,
    background: `var(--navigator-badge-bg, ${navigatorDefaults.badgeBg})`,
    color: `var(--navigator-badge-text, ${navigatorDefaults.badgeText})`,
  }}>{count}</span>;
}
