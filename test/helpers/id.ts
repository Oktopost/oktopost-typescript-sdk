/** A 15-character Oktopost id: the three characters that name its kind, then `index`. */
export function id(prefix: string, index: number): string {
  return `${prefix}${String(index).padStart(12, '0')}`;
}
