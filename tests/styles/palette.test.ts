import { globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const source = join(__dirname, '../../src');
const css = readFileSync(join(source, 'styles/variables.css'), 'utf8').replace(/\/\*[^]*?\*\//g, '');
const block = (selector: string) => new Map([...css.slice(css.indexOf(`${selector} {`)).split('}')[0]
  .matchAll(/^\s*(--[\w-]+):\s*(.+);/gm)].map(match => [match[1], match[2]]));
const light = block(':root');
const dark = block('.ladder-visualizer-dark');

type Color = [red: number, green: number, blue: number, alpha: number];
function parse(value: string): Color {
  const hex = /#([\da-f]{6})/i.exec(value)?.[1];
  if (hex) return [0, 2, 4].map(at => parseInt(hex.slice(at, at + 2), 16)).concat(1) as Color;
  return value.match(/[\d.]+/g)!.map(Number) as Color;
}
const over = (front: Color, back: Color) =>
  [0, 1, 2].map(channel => front[channel] * front[3] + back[channel] * (1 - front[3])).concat(1) as Color;
function luminance(color: Color) {
  const [red, green, blue] = color.map(channel => {
    const part = channel / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}
function contrast(front: Color, back: Color) {
  const [low, high] = [luminance(over(front, back)), luminance(back)].sort((left, right) => left - right);
  return (high + 0.05) / (low + 0.05);
}

/** Text color, its background, and what the background lies on. */
const text: [string, string, string?][] = [
  ...['box-text', 'address', 'contact-nc', 'label', 'diff-old-text', 'diff-new-text']
    .map((name): [string, string] => [`--ladder-${name}-color`, '--lv-bg-primary']),
  ['--lv-text-muted', '--lv-bg-primary'],
  ['--ladder-box-text-color', '--ladder-box-bg-color'],
  ['--ladder-rung-number-color', '--ladder-rung-number-bg'],
  ['--ladder-diff-added-border-color', '--ladder-diff-added-fill-color', '--lv-bg-primary'],
  ['--ladder-diff-removed-border-color', '--ladder-diff-removed-fill-color', '--lv-bg-primary'],
  ['--table-header-text', '--table-header-bg'],
  ['--table-cell-text', '--table-cell-bg'],
  ['--table-cell-text', '--ladder-diff-added-fill-color', '--table-cell-bg'],
  ['--table-cell-text', '--ladder-diff-removed-fill-color', '--table-cell-bg'],
  ['--table-filter-text', '--table-filter-bg'],
  ['--table-count-text', '--lv-bg-primary'],
  ['--st-empty-state-color', '--st-bg'],
  ...['text', 'line-number-color', 'keyword-color', 'type-color', 'function-color', 'string-color',
    'number-color', 'comment-color', 'operator-color', 'identifier-color'].flatMap((name): [string, string, string?][] => [
    [`--st-${name}`, '--st-bg'],
    [`--st-${name}`, '--ladder-diff-added-fill-color', '--st-bg'],
    [`--st-${name}`, '--ladder-diff-removed-fill-color', '--st-bg'],
  ]),
];

describe('color variables', () => {
  it('defines every variable that the library reads, and no others', () => {
    const read = new Set(globSync('**/*.{ts,tsx,css}', { cwd: source })
      .flatMap(file => [...readFileSync(join(source, file), 'utf8').matchAll(/var\((--(?:ladder|lv|table|st)-[\w-]+)/g)])
      .map(match => match[1]));
    expect([...light.keys()].sort()).toEqual([...read].sort());
    expect([...light.keys()].filter(name => !name.startsWith('--lv-font')).sort()).toEqual([...dark.keys()].sort());
  });

  it.each([['light', light], ['dark', dark]] as const)('keeps %s text and focus rings readable', (_name, theme) => {
    const color = (name: string) => parse(theme.get(name)!);
    const ratio = (front: string, back: string, base?: string) =>
      contrast(color(front), base ? over(color(back), color(base)) : color(back));
    const unreadable = text.map(pair => ({ pair, ratio: ratio(...pair) })).filter(entry => entry.ratio < 4.5)
      .map(entry => `${entry.pair.join(' on ')}: ${entry.ratio.toFixed(2)}`);
    expect(unreadable).toEqual([]);
    for (const background of ['--lv-bg-primary', '--st-bg', '--ladder-rung-number-bg'])
      expect(ratio('--ladder-power-rail-color', background)).toBeGreaterThanOrEqual(3);
  });
});
