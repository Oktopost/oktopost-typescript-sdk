// Type-level checks: `npm run typecheck` (`tsc --noEmit` over `test/`) compiles this file and
// vitest does not run it, so each check is a typed fixture, an `expectTypeOf` or an expected
// type error.
// No public method resolves to, or yields, the API's envelope: the transport rejects a body with
// `Result: false` and keeps its `Codes` on the error, so `Result` and `Codes` are never a key of a
// method's result, nor of an item of a list it resolves to. `any` and `unknown` would hide such a
// key, so a result typed as either fails too. `getHttpClient()` is not walked into: it is the raw
// transport, whose calls resolve to the body as sent. For an overloaded method, `infer` sees only
// the last signature.
import { expectTypeOf } from 'vitest';
import type { Oktopost } from '../../src/index.js';

type EnvelopeKey = 'Result' | 'Codes';

type Settled<R> = R extends Promise<infer T> ? T : R extends AsyncIterable<infer Y> ? Y : R;

type IsAny<T> = 0 extends 1 & T ? true : false;

type CarriesEnvelope<T> = T extends readonly (infer Item)[]
  ? CarriesEnvelope<Item>
  : T extends object
    ? Extract<keyof T, EnvelopeKey> extends never
      ? false
      : true
    : false;

type Leaks<T> = IsAny<T> extends true ? true : unknown extends T ? true : CarriesEnvelope<T>;

type Walk<T, Leaking extends boolean, Prefix extends string = ''> = {
  [K in keyof T & string]: T[K] extends (...args: never[]) => infer R
    ? (Leaks<Settled<R>> extends false ? false : true) extends Leaking
      ? `${Prefix}${K}`
      : never
    : T[K] extends object
      ? Walk<T[K], Leaking, `${Prefix}${K}.`>
      : never;
}[keyof T & string];

type MethodNames<T> = Walk<T, boolean>;
type MethodsThatLeak<T> = Walk<T, true>;

const leaking: never = null as unknown as MethodsThatLeak<Oktopost>;
void leaking;

expectTypeOf<'me' | 'events.webhooks.delete' | 'publishing.calendar.customEvents.list'>().toExtend<
  MethodNames<Oktopost>
>();
expectTypeOf<
  MethodsThatLeak<{
    list(): Promise<{ Result: true; Items: string[]; Total: number }>;
    delete(): Promise<void>;
    ids(): Promise<string[]>;
    find(): Promise<{ Id: string } | undefined>;
    anything(): Promise<ReturnType<typeof JSON.parse>>;
    opaque(): Promise<unknown>;
    rows(): Promise<{ Codes: number[] }[]>;
    nested: {
      approve(): Promise<{ Data: string } | { Result: true }>;
      listAll(): AsyncGenerator<{ Codes: number[] }, void, undefined>;
      get(): Promise<{ Id: string }>;
    };
  }>
>().toEqualTypeOf<'list' | 'anything' | 'opaque' | 'rows' | 'nested.approve' | 'nested.listAll'>();
