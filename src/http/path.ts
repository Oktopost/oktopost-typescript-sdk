/**
 * Builds a request path from a template, as in path`/campaign/${id}`: the one place where every
 * resource path is built.
 */
export function path(strings: TemplateStringsArray, ...values: string[]): string {
  return strings.reduce((built, part, index) => `${built}${values[index - 1]}${part}`);
}
