/** Organisation accounts must match the whole verified name, not two shared personal-name tokens. */
export function organisationNamesMatch(
  verified: string,
  bank: string,
): boolean {
  const normalize = (s: string) =>
    s
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase()
      .replace(/&/g, ' AND ')
      .replace(/[^A-Z0-9]+/g, ' ')
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .join(' ');
  const name = normalize(verified);
  return !!name && name === normalize(bank);
}
