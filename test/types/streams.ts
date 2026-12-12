// Type-level checks: `npm run typecheck` (`tsc --noEmit` over `test/`) compiles this file and
// vitest does not run it, so each check is a typed fixture, an `expectTypeOf` or an expected
// type error.
// Each fixture is what the API sends, shaped from the PHP cited next to it, assigned to the SDK
// type: a field the type lacks, a required field the API leaves out, or a value outside a union
// fails the typecheck.
import type { Stream } from '../../src/types/streams.js';

// Streams
// updatePosition() of a stream whose tab was deleted and whose profile the API user may no longer
// use (StreamController.php:250-261, Monitor.php:178-241)
{
  const moved: Stream = {
    Id: '00F000000000001',
    Created: '2026-12-07 09:30:00',
    Name: 'Mentions',
    Network: 'Twitter',
    Type: 'tw.mention',
    StreamTabId: null,
    CredentialId: null,
    Position: 2,
  };

  void moved;
}
