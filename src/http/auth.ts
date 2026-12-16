export function createAuthHeader(accountId: string, apiKey: string): string {
  let binary = '';
  for (const byte of new TextEncoder().encode(`${accountId}:${apiKey}`)) {
    binary += String.fromCharCode(byte);
  }
  return `Basic ${btoa(binary)}`;
}
