// These rules examine descriptions, never operand names. Preserve explicitly
// labeled roles and leave conditional or ambiguous descriptions unresolved.
const readDescriptions = [
  /^(?:The )?bit to test\b/i,
  /^(?:The )?(?:input|source) (?:value|data|tag)\b/i,
  /^(?:The )?value to (?:move|copy|convert|test|compare|shift|rotate|negate|truncate)\b/i,
  /^(?:The )?(?:initial|starting) element to copy\b/i,
  /^Number of (?:elements|bits|bytes|characters) to (?:copy|move|shift|read|write|convert)\b/i,
];
const writeDescriptions = [
  /^(?:The )?bit to (?:modify|set|clear)\b/i,
  /^(?:The )?result of (?:the )?(?:instruction|function|operation)\b/i,
  /^(?:The )?tag (?:where|in which) (?:the )?(?:data|result) is stored\b/i,
  /^(?:The )?tag to receive\b/i,
  /^(?:The )?(?:initial|starting) element to be overwritten\b/i,
];

export function refineDirections(entry) {
  for (const table of entry.tables)
    for (const field of table.fields) {
      if (field.direction.basis !== 'unknown') continue;
      const read = readDescriptions.some((rule) => rule.test(field.description));
      const write = writeDescriptions.some((rule) => rule.test(field.description));
      if (read === write) continue;
      field.direction = {
        role: read ? 'input' : 'output',
        access: read ? 'read' : 'write',
        basis: 'derived',
        evidence: field.description,
      };
    }
  return entry;
}
