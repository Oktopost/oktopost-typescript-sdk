import { createHmac, timingSafeEqual } from 'node:crypto';
import { OktopostConfigError, OktopostError } from '../http/errors.js';

/**
 * The name of every event Oktopost delivers to webhooks. A delivery does not carry it: you know the
 * event from the webhook that sent it. A new webhook may subscribe to any of these names except a
 * `DeprecatedWebhookEventType`.
 */
export type WebhookEventType =
  | 'newAdvocacyMessage'
  | 'newAdvocacyStory'
  | 'newAdvocacyTopic'
  | 'postCreated'
  | 'postModified'
  | 'postDeleted'
  | 'postSent'
  | 'nativePostAdded'
  | 'newClick'
  | 'newInboxItem'
  | 'newCommentOnInboxItem'
  | 'newDirectMessageOnInboxItem'
  | 'inboxItemReplied'
  | 'newNoteOnInboxItem'
  | 'newInboxItemAssignment'
  | 'inboxItemStatusChange'
  | 'inboxItemTagChange'
  | 'newLead'
  | 'newLeadActivity'
  | 'newConversion'
  | 'newApprovalItem'
  | 'approvalItemApproved'
  | 'approvalItemRejected'
  | 'newCampaign'
  | DeprecatedWebhookEventType;

/**
 * Events Oktopost still delivers to the webhooks that subscribed to them, but a new webhook may
 * not subscribe to: `events.webhooks.create()` fails with the error `Webhook.Deprecated`.
 */
export type DeprecatedWebhookEventType =
  | 'newConversation'
  | 'conversationUpdated'
  | 'conversationStatusUpdated'
  | 'newNoteOnConversation'
  | 'newAssignment';

/**
 * `constructEvents()` could not verify the delivery: the `X-Oktopost-Secret` header is missing,
 * an array or not 40 lowercase hex digits, the body is not a string or bytes, or the signature
 * does not match the body and the secret. Answer the request with an error status, such as 401.
 */
export class OktopostWebhookSignatureError extends OktopostError {
  constructor(message: string) {
    super(message);
    this.name = 'OktopostWebhookSignatureError';
  }
}

const SIGNATURE_FORM = /^[0-9a-f]{40}$/;

function requireSecret(secret: unknown): asserts secret is string {
  if (typeof secret === 'string' && secret !== '') {
    return;
  }
  const got = secret === '' ? 'an empty string' : secret === null ? 'null' : typeof secret;
  throw new OktopostConfigError(
    `The webhook secret must be a non-empty string, got ${got}: pass the webhook's Secret`,
  );
}

function isBody(value: unknown): value is string | Uint8Array {
  return typeof value === 'string' || ArrayBuffer.isView(value);
}

function signatureProblem(
  rawBody: unknown,
  signature: unknown,
  secret: string,
): string | undefined {
  if (!isBody(rawBody)) {
    return 'The webhook body is not a string or bytes: pass the raw request body, not a parsed one';
  }
  if (signature === undefined || signature === null) {
    return 'The X-Oktopost-Secret header is missing';
  }
  if (Array.isArray(signature)) {
    return signature.length > 1
      ? 'The X-Oktopost-Secret header was sent more than once'
      : "The X-Oktopost-Secret header is an array: pass the header's value, such as req.headers['x-oktopost-secret']";
  }
  if (typeof signature !== 'string' || !SIGNATURE_FORM.test(signature)) {
    return 'The X-Oktopost-Secret header is not 40 lowercase hex digits';
  }
  const expected = createHmac('sha1', secret).update(rawBody).digest();
  if (!timingSafeEqual(expected, Buffer.from(signature, 'hex'))) {
    return 'The X-Oktopost-Secret header does not match the body: verify the body bytes as received, with the secret of the webhook that sent it';
  }
  return undefined;
}

/**
 * Whether a webhook delivery is from Oktopost: its `X-Oktopost-Secret` header is the HMAC-SHA1 of
 * the body with the webhook's secret, as 40 lowercase hex digits. The comparison takes constant
 * time.
 *
 * Returns `false`, and never throws, for anything a request can carry: a missing header
 * (`undefined`, or `null` from `Headers.get()`), a header given as an array (as
 * `req.headersDistinct` gives every header), a value that is not 40 lowercase hex digits (Node.js
 * joins a header sent twice into one string, `'<sig>, <sig>'`, which is not), a body that is not a
 * string or bytes, or a signature that does not match.
 *
 * @param rawBody The request body exactly as received: the bytes, or a string, which is hashed as
 *   UTF-8. A body parsed and serialized again (`JSON.stringify(req.body)`) does not verify.
 * @param signature The `X-Oktopost-Secret` header, such as `req.headers['x-oktopost-secret']` or
 *   `request.headers.get('x-oktopost-secret')`.
 * @param secret The webhook's `Secret`, from `events.webhooks.get()` or the Oktopost app.
 * @throws {OktopostConfigError} `secret` is missing, empty or not a string.
 */
export function verifyWebhookSignature(
  rawBody: string | Uint8Array,
  signature: string | string[] | null | undefined,
  secret: string,
): boolean {
  requireSecret(secret);
  return signatureProblem(rawBody, signature, secret) === undefined;
}

/**
 * Verifies a webhook delivery as `verifyWebhookSignature()` does, then parses its body: a JSON
 * array of one or more payloads, in the order of the ids in the `X-Oktopost-Payload` header. Each
 * payload is the event's own object; the event name is not in the body.
 *
 * @param rawBody The request body exactly as received: the bytes, or a string.
 * @param signature The `X-Oktopost-Secret` header.
 * @param secret The webhook's `Secret`.
 * @returns The payloads. `T` is not checked: describe the payload of the event you subscribed to.
 * @throws {OktopostConfigError} `secret` is missing, empty or not a string.
 * @throws {OktopostWebhookSignatureError} The delivery could not be verified.
 * @throws {OktopostError} The verified body is not UTF-8 or not JSON, with the decoding or parse
 *   error as `cause`, or is JSON but not an array, without a `cause`.
 */
export function constructEvents<T = Record<string, unknown>>(
  rawBody: string | Uint8Array,
  signature: string | string[] | null | undefined,
  secret: string,
): T[] {
  requireSecret(secret);
  const problem = signatureProblem(rawBody, signature, secret);
  if (problem !== undefined) {
    throw new OktopostWebhookSignatureError(problem);
  }
  let parsed: unknown;
  try {
    const text =
      typeof rawBody === 'string'
        ? rawBody
        : new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(rawBody);
    parsed = JSON.parse(text);
  } catch (error) {
    throw new OktopostError('The webhook body is not valid JSON', undefined, { cause: error });
  }
  if (!Array.isArray(parsed)) {
    throw new OktopostError('The webhook body is not a JSON array of payloads');
  }
  return parsed as T[];
}
