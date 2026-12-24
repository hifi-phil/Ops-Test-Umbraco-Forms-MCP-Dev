/**
 * Parses the body of the record page-number endpoint.
 *
 * The endpoint answers with a bare number. The SDK client only parses application/json
 * bodies, so any other content type (text/plain) arrives as the string "3" (possibly
 * quoted or padded), not a number.
 */
export const parsePageNumber = (data: unknown): number | undefined => {
  if (typeof data === "number") return Number.isInteger(data) ? data : undefined;
  if (typeof data !== "string") return undefined;
  const text = data.trim().replace(/^"(.*)"$/, "$1");
  return /^\d+$/.test(text) ? Number(text) : undefined;
};

/**
 * `pageNumber: undefined` means the server found no page for the record (a JSON null or an
 * empty/blank body); `error: true` means the body was present but not a page number.
 */
export const resolvePageNumber = (
  data: unknown,
): { pageNumber: number | undefined; error?: false } | { error: true } => {
  const pageNumber = parsePageNumber(data);
  if (pageNumber !== undefined) return { pageNumber };
  const noPage = data == null || (typeof data === "string" && data.trim() === "");
  return noPage ? { pageNumber: undefined } : { error: true };
};
