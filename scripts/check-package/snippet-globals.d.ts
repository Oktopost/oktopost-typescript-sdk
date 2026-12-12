import type { Oktopost as OktopostClient } from 'oktopost';

declare global {
  const Oktopost: typeof OktopostClient;
  const client: OktopostClient;
  const customFetch: typeof fetch;
  const rawBody: string;
  const signature: string;
  const secret: string;
}
