import { createToolResultError } from "@umbraco-cms/mcp-server-sdk";

export const DELIVERY_AUTH_HINT =
  "Set UMBRACO_FORMS_API_KEY to the site's FormsApiKey and enable the Forms Delivery API " +
  "(Umbraco:Forms:Options:EnableFormsApi). See the README's \"Forms Delivery API\" section.";

/**
 * Builds an error result for a failed Delivery API call that keeps the server's
 * ProblemDetails (or plain body), so a model can see e.g. which field failed validation.
 * 401/403 also get a hint about the API key.
 */
export function createDeliveryErrorResult(action: string, status: number, body: unknown) {
  const result: Record<string, unknown> = {
    error: `${action} failed with status ${status}`,
    status,
  };
  if (body !== undefined && body !== null && body !== "") {
    result.details = body;
  }
  if (status === 401 || status === 403) {
    result.hint = DELIVERY_AUTH_HINT;
  }
  return createToolResultError(result);
}
