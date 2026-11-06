/** Match the legacy decoder after native XML serialization, including referenced whitespace. */
export const groupedAttribute = (value: string) => value.replace(/\t/g, '&#x9;').replace(/\n/g, '&#xA;').replace(/\r/g, '&#xD;').trim();
