# Versioning

`oktopost` follows [semantic versioning](https://semver.org). This page says what that means for a package that describes an API it does not control. The [changelog](../CHANGELOG.md) is the record of what each version changed.

The version of the package is not the version of the API. The README's [API Coverage](../README.md#api-coverage) section names the last API version the package covers.

## What is breaking

A change that can stop working code from compiling, or make it do something else, waits for a major version:

- removing or renaming an export, a method or an entry point;
- removing or renaming a field of an exported type;
- making a parameter, an option or a field of a parameter type required;
- narrowing a parameter: its type, or the values the SDK accepts;
- changing what a method returns or a field holds in a way that stops code from compiling, such as adding `null` or `undefined` to it;
- changing what the same call does: what it sends, when it is sent again, which error class it throws, or a default;
- raising the Node.js version the package needs.

A minor version adds: an export, a method, an optional parameter, a field in a result, or a wider type for a parameter. A patch fixes behaviour that was wrong.

The text of an error message is not part of the contract: check the error's class, `codes` or `limit`.

## Type fixes

There is one exception. The types describe what the API sends and reads, and some of that can only be learned from its answers. When a type was wrong about the API, the fix ships in a minor or patch version, also when it stops code from compiling: a field the API never sent is removed, a field it leaves out becomes optional, a parameter it never read goes away. No working code can depend on what never arrived, and waiting for a major would leave everyone with a wrong type until then. The same goes for a value the API has started to send, such as a new member of `SocialNetwork`.

These changes are listed under their own heading in the changelog, **Fixed (type change)**. If a minor version stops your build, look there first.

## How it is enforced

`npm run check:package` runs on every change and on every release. It packs the package, installs it as a consumer would, and compares it with the records in `scripts/check-package/`:

- `exports.json`, the name of every export of every entry point;
- `declarations/`, the public declarations, without their comments;
- `engines.json`, the Node.js version the package needs.

A removed export, a removed field, a parameter that became required, a changed return type or another Node.js version shows up as a difference, and the check fails until the records are updated with `npm run check:package -- --update-exports`. The diff of the records is then part of the review, next to the changelog entry that says what changed. The check also compiles the examples, the README and the [migration guide](migrating-to-3.md) against the packed package.

The records show that something changed, not whether the change is breaking: the author and the reviewer decide that by the list above. They do not show a change that leaves the types as they were: a new default, a value the SDK starts to refuse, another error class, a request that is sent differently. The unit tests pin those where the request leaves the SDK, so a change to what a test expects is a sign to look at this page again.
