const CHARACTER_WIDTH = 7;
const WIDE_CHARACTER_WIDTH = 12;
/** Scripts and symbols that a sans-serif font draws about one em wide. */
const WIDE = /[\u1100-\u11ff\u2e80-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe4f\uff00-\uff60\uffe0-\uffe6\u{1f000}-\u{3ffff}]/u;

/** Estimated width of ladder text at 10 to 12 px. The layout must not depend on a browser. */
export function textWidth(text: string): number {
  let width = 0;
  for (const character of text) width += WIDE.test(character) ? WIDE_CHARACTER_WIDTH : CHARACTER_WIDTH;
  return width;
}

function wrapLine(line: string, maxWidth: number): string[] {
  const lines: string[] = [];
  let current = '', width = 0;
  const add = (text: string, added: number) => {
    if (current && width + added > maxWidth) {
      lines.push(current);
      current = ''; width = 0;
    }
    current += text; width += added;
  };
  for (const token of line.match(/\s+|\S+/g) ?? []) {
    const tokenWidth = textWidth(token);
    if (tokenWidth <= maxWidth) add(token, tokenWidth);
    else {
      if (current) lines.push(current);
      current = ''; width = 0;
      for (const character of token) add(character, textWidth(character));
    }
  }
  return [...lines, current];
}

/** Break text into lines that fit the width. The joined lines keep every character except line ends. */
export const wrapText = (text: string, maxWidth: number): string[] =>
  text ? text.split(/\r\n|\r|\n/).flatMap(line => wrapLine(line, maxWidth)) : [];
