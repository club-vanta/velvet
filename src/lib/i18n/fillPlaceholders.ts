/**
 * A message with its `{0}`, `{1}`... replaced by `values`, in one pass, so
 * a value that contains a placeholder (an alias typed by the public) is
 * never filled in turn. A placeholder without a value stays as it is.
 */
export function fillPlaceholders(message: string, values: string[]): string {
  return message.replace(/\{(\d+)\}/g, (placeholder, index: string) => {
    return values[Number(index)] ?? placeholder;
  });
}
