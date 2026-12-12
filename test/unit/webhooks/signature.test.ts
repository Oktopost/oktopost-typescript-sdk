import type { IncomingHttpHeaders } from 'node:http';
import { describe, expect, expectTypeOf, it } from 'vitest';
import { OktopostConfigError, OktopostError } from '../../../src/http/errors.js';
import {
  constructEvents,
  OktopostWebhookSignatureError,
  verifyWebhookSignature,
} from '../../../src/webhooks/index.js';
import { delivery, secret } from '../../fixtures/webhooks/deliveries.js';

const batch = delivery('batch');

function withByteChanged(body: Buffer, index: number): Buffer {
  const changed = Buffer.from(body);
  changed[index] = (changed[index] ?? 0) ^ 1;
  return changed;
}

function thrownBy(fn: () => unknown): unknown {
  try {
    fn();
  } catch (error) {
    return error;
  }
  throw new Error('nothing was thrown');
}

describe('verifyWebhookSignature', () => {
  it('accepts a delivery the server signed, as bytes and as the string they decode to', () => {
    expect(verifyWebhookSignature(batch.body, batch.signature, secret)).toBe(true);
    expect(verifyWebhookSignature(new Uint8Array(batch.body), batch.signature, secret)).toBe(true);
    expect(verifyWebhookSignature(batch.body.toString('utf8'), batch.signature, secret)).toBe(true);
  });

  it('hashes a string as UTF-8', () => {
    const { body, signature } = delivery('raw-utf8');
    expect(verifyWebhookSignature(body, signature, secret)).toBe(true);
    expect(verifyWebhookSignature(body.toString('utf8'), signature, secret)).toBe(true);
    expect(verifyWebhookSignature(body.toString('latin1'), signature, secret)).toBe(false);
  });

  it('hashes a body that is not valid UTF-8 as the bytes given, not as their decoded text', () => {
    const { body, signature } = delivery('invalid-utf8');
    expect(verifyWebhookSignature(body, signature, secret)).toBe(true);
    expect(verifyWebhookSignature(body.toString('utf8'), signature, secret)).toBe(false);
  });

  it('hashes only the bytes a Uint8Array views, not the rest of its buffer', () => {
    const padded = new Uint8Array(batch.body.length + 4);
    padded.set(batch.body, 2);
    const view = padded.subarray(2, 2 + batch.body.length);
    expect(verifyWebhookSignature(view, batch.signature, secret)).toBe(true);
  });

  it('rejects a body with one byte changed, and another secret', () => {
    const changed = withByteChanged(batch.body, 100);
    expect(verifyWebhookSignature(changed, batch.signature, secret)).toBe(false);
    expect(verifyWebhookSignature(changed.toString('utf8'), batch.signature, secret)).toBe(false);
    expect(verifyWebhookSignature(batch.body, batch.signature, `${secret}x`)).toBe(false);
  });

  it.each<[string, unknown]>([
    ['a missing header', undefined],
    ['null, as Headers.get() gives for a missing header', null],
    ['a header array of two values', [batch.signature, batch.signature]],
    ['a header array of one value, as req.headersDistinct gives it', [batch.signature]],
    ['a header sent twice, which Node.js joins', `${batch.signature}, ${batch.signature}`],
    ['an empty value', ''],
    ['uppercase hex', batch.signature.toUpperCase()],
    ['a value with surrounding space', ` ${batch.signature}`],
    ['a value one digit short', batch.signature.slice(1)],
    ['a value one digit long', `${batch.signature}0`],
    ['a value with a digit that is not hex', `g${batch.signature.slice(1)}`],
    ['a number', 1],
  ])('returns false, without throwing, for %s', (_, header) => {
    expect(verifyWebhookSignature(batch.body, header as string, secret)).toBe(false);
  });

  it('returns false for a body that is not a string or bytes, such as one a JSON parser read', () => {
    const parsed: unknown = JSON.parse(batch.body.toString('utf8'));
    expect(verifyWebhookSignature(parsed as string, batch.signature, secret)).toBe(false);
    expect(verifyWebhookSignature(undefined as unknown as string, batch.signature, secret)).toBe(
      false,
    );
  });

  it('takes the header as Node.js types it', () => {
    const headers: IncomingHttpHeaders = { 'x-oktopost-secret': batch.signature };
    expect(verifyWebhookSignature(batch.body, headers['x-oktopost-secret'], secret)).toBe(true);
  });

  it('takes the body and header as a Fetch API Request gives them', async () => {
    const signed = new Request('https://receiver.example/hook', {
      method: 'POST',
      body: new Uint8Array(batch.body),
      headers: { 'X-Oktopost-Secret': batch.signature },
    });
    const unsigned = new Request('https://receiver.example/hook', {
      method: 'POST',
      body: new Uint8Array(batch.body),
    });

    const body = new Uint8Array(await signed.arrayBuffer());
    expect(verifyWebhookSignature(body, signed.headers.get('x-oktopost-secret'), secret)).toBe(
      true,
    );
    expect(verifyWebhookSignature(body, unsigned.headers.get('x-oktopost-secret'), secret)).toBe(
      false,
    );
  });
});

describe('constructEvents', () => {
  it('returns the payloads of a batch the server signed, as bytes and as a string', () => {
    const payloads = constructEvents(batch.body, batch.signature, secret);
    expect(payloads).toEqual([
      {
        Id: '0PO00000000001A',
        Message: 'Café launch 🚀 https://okt.to/abc',
        Title: 'Запуск',
        Network: 'LinkedIn',
      },
      { Id: '0PO00000000002B', Message: 'Plain text', Count: 3 },
    ]);
    expect(constructEvents(batch.body.toString('utf8'), batch.signature, secret)).toEqual(payloads);
    expect(constructEvents(new Uint8Array(batch.body), batch.signature, secret)).toEqual(payloads);
    expectTypeOf(payloads).toEqualTypeOf<Record<string, unknown>[]>();
  });

  it('reads a body with raw UTF-8', () => {
    const { body, signature } = delivery('raw-utf8');
    expect(constructEvents(body, signature, secret)).toEqual([
      { Id: '0PO00000000003C', Message: 'Café Запуск /path  end' },
    ]);
  });

  it.each<[string, Buffer, unknown, string]>([
    ['a missing header', batch.body, undefined, 'The X-Oktopost-Secret header is missing'],
    [
      'a header array of two values',
      batch.body,
      [batch.signature, batch.signature],
      'The X-Oktopost-Secret header was sent more than once',
    ],
    [
      'a header array of one value, as req.headersDistinct gives it',
      batch.body,
      [batch.signature],
      "The X-Oktopost-Secret header is an array: pass the header's value, such as req.headers['x-oktopost-secret']",
    ],
    [
      'a header sent twice, which Node.js joins',
      batch.body,
      `${batch.signature}, ${batch.signature}`,
      'The X-Oktopost-Secret header is not 40 lowercase hex digits',
    ],
    [
      'a body with one byte changed',
      withByteChanged(batch.body, 100),
      batch.signature,
      'The X-Oktopost-Secret header does not match the body: verify the body bytes as received, with the secret of the webhook that sent it',
    ],
  ])('throws OktopostWebhookSignatureError for %s', (_, body, header, message) => {
    const error = thrownBy(() => constructEvents(body, header as string, secret));
    expect(error).toBeInstanceOf(OktopostWebhookSignatureError);
    expect(error).toBeInstanceOf(OktopostError);
    expect((error as Error).name).toBe('OktopostWebhookSignatureError');
    expect((error as Error).message).toBe(message);
  });

  it('reads the payloads from a Fetch API Request, and throws for one without the header', async () => {
    const request = (headers: Record<string, string>) =>
      new Request('https://receiver.example/hook', {
        method: 'POST',
        body: new Uint8Array(batch.body),
        headers,
      });
    const signed = request({ 'X-Oktopost-Secret': batch.signature });
    const unsigned = request({});

    const body = new Uint8Array(await signed.arrayBuffer());
    expect(constructEvents(body, signed.headers.get('x-oktopost-secret'), secret)).toHaveLength(2);
    expect(
      thrownBy(() => constructEvents(body, unsigned.headers.get('x-oktopost-secret'), secret)),
    ).toBeInstanceOf(OktopostWebhookSignatureError);
  });

  it('throws OktopostError, with the parse error as cause, for a verified body that is not JSON', () => {
    const { body, signature } = delivery('not-json');
    const error = thrownBy(() => constructEvents(body, signature, secret));
    expect(error).toBeInstanceOf(OktopostError);
    expect(error).not.toBeInstanceOf(OktopostWebhookSignatureError);
    expect((error as Error).cause).toBeInstanceOf(SyntaxError);
  });

  it('throws OktopostError, with the parse error as cause, for a verified body that starts with a byte order mark', () => {
    const { body, signature } = delivery('bom');
    for (const form of [body, body.toString('utf8')]) {
      const error = thrownBy(() => constructEvents(form, signature, secret));
      expect(error).toBeInstanceOf(OktopostError);
      expect(error).not.toBeInstanceOf(OktopostWebhookSignatureError);
      expect((error as Error).cause).toBeInstanceOf(SyntaxError);
    }
  });

  it('throws OktopostError, with the decoding error as cause, for a verified body that is not UTF-8', () => {
    const { body, signature } = delivery('invalid-utf8');
    const error = thrownBy(() => constructEvents(body, signature, secret));
    expect(error).toBeInstanceOf(OktopostError);
    expect(error).not.toBeInstanceOf(OktopostWebhookSignatureError);
    expect((error as Error).cause).toBeInstanceOf(TypeError);
  });

  it('throws OktopostError for a verified JSON body that is not an array', () => {
    const { body, signature } = delivery('object');
    const error = thrownBy(() => constructEvents(body, signature, secret));
    expect(error).toBeInstanceOf(OktopostError);
    expect(error).not.toBeInstanceOf(OktopostWebhookSignatureError);
    expect((error as Error).message).toContain('not a JSON array');
    expect((error as Error).cause).toBeUndefined();
  });
});

describe.each([
  ['verifyWebhookSignature', verifyWebhookSignature],
  ['constructEvents', constructEvents],
])('%s', (_, check) => {
  it.each<[string, unknown]>([
    ['an empty string', ''],
    ['undefined', undefined],
    ['null', null],
    ['not a string', 1],
  ])('throws OktopostConfigError for a secret that is %s, whatever the request', (_, badSecret) => {
    for (const header of [batch.signature, undefined]) {
      const error = thrownBy(() => check(batch.body, header, badSecret as string));
      expect(error).toBeInstanceOf(OktopostConfigError);
    }
  });
});
