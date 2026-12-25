/** Colors for the ladder and function block diagrams. Each one replaces a variable from styles/variables.css. */
export interface LadderDiagramTheme {
  powerRailColor?: string;
  wireColor?: string;
  branchConnectorColor?: string;
  contactColor?: string;
  coilColor?: string;
  boxBorderColor?: string;
  boxBgColor?: string;
  boxTextColor?: string;
  rungNumberBg?: string;
  rungNumberColor?: string;
  labelColor?: string;
  addressColor?: string;
  /** Problems in a function block diagram. */
  contactNCColor?: string;
  diffAddedBorderColor?: string;
  diffAddedFillColor?: string;
  diffRemovedBorderColor?: string;
  diffRemovedFillColor?: string;
  diffOldTextColor?: string;
  diffNewTextColor?: string;
  diffRungAddedWash?: string;
  diffRungRemovedWash?: string;
  rowEvenBg?: string;
  rowOddBg?: string;
  bgPrimary?: string;
  borderColor?: string;
  textMuted?: string;
}

export const DEFAULT_THEME: Required<LadderDiagramTheme> = {
  powerRailColor: 'var(--ladder-power-rail-color)',
  wireColor: 'var(--ladder-wire-color)',
  branchConnectorColor: 'var(--ladder-branch-connector-color)',
  contactColor: 'var(--ladder-contact-color)',
  coilColor: 'var(--ladder-coil-color)',
  boxBorderColor: 'var(--ladder-box-border-color)',
  boxBgColor: 'var(--ladder-box-bg-color)',
  boxTextColor: 'var(--ladder-box-text-color)',
  rungNumberBg: 'var(--ladder-rung-number-bg)',
  rungNumberColor: 'var(--ladder-rung-number-color)',
  labelColor: 'var(--ladder-label-color)',
  addressColor: 'var(--ladder-address-color)',
  contactNCColor: 'var(--ladder-contact-nc-color)',
  diffAddedBorderColor: 'var(--ladder-diff-added-border-color)',
  diffAddedFillColor: 'var(--ladder-diff-added-fill-color)',
  diffRemovedBorderColor: 'var(--ladder-diff-removed-border-color)',
  diffRemovedFillColor: 'var(--ladder-diff-removed-fill-color)',
  diffOldTextColor: 'var(--ladder-diff-old-text-color)',
  diffNewTextColor: 'var(--ladder-diff-new-text-color)',
  diffRungAddedWash: 'var(--ladder-diff-rung-added-wash)',
  diffRungRemovedWash: 'var(--ladder-diff-rung-removed-wash)',
  rowEvenBg: 'var(--lv-bg-row-even)',
  rowOddBg: 'var(--lv-bg-row-odd)',
  bgPrimary: 'var(--lv-bg-primary)',
  borderColor: 'var(--lv-border-default)',
  textMuted: 'var(--lv-text-muted)',
};

export function mergeTheme(theme?: LadderDiagramTheme): Required<LadderDiagramTheme> {
  return theme ? { ...DEFAULT_THEME, ...theme } : DEFAULT_THEME;
}
