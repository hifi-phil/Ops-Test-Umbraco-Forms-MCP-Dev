// Stubbed tests (no Umbraco / Delivery API key needed): fetch is replaced, so these
// cover the error mapping of both Delivery API tools.
import { jest } from "@jest/globals";
import getFormDefinitionTool from "../get/get-form-definition.js";
import submitFormEntryTool from "../post/submit-form-entry.js";
import { createMockRequestHandlerExtra } from "./setup.js";
import { DELIVERY_AUTH_HINT } from "../shared/delivery-error.js";

const FORM_ID = "11111111-1111-4111-8111-111111111111";

function stubFetch(status: number, body: unknown) {
  const isJson = typeof body === "object";
  global.fetch = jest.fn<typeof fetch>().mockResolvedValue({
    status,
    statusText: "stub",
    headers: new Headers(isJson ? { "content-type": "application/problem+json" } : {}),
    json: async () => body,
    text: async () => (isJson ? JSON.stringify(body) : String(body ?? "")),
  } as unknown as Response);
}

function textOf(result: { content: Array<{ type: string; text?: string }> }) {
  return result.content.map((c) => c.text ?? "").join("");
}

describe("Delivery API error mapping", () => {
  const originalFetch = global.fetch;
  afterEach(() => {
    global.fetch = originalFetch;
  });

  const submit = () =>
    submitFormEntryTool.handler(
      { formId: FORM_ID, values: { name: "x" }, culture: undefined, contentId: undefined, additionalData: undefined },
      createMockRequestHandlerExtra()
    );
  const definition = () =>
    getFormDefinitionTool.handler(
      { id: FORM_ID, contentId: undefined, culture: undefined, additionalData: undefined },
      createMockRequestHandlerExtra()
    );

  it("submit-form-entry returns the ProblemDetails for a validation failure", async () => {
    stubFetch(400, { title: "Validation failed", errors: { email: ["Email is required"] } });
    const result = await submit();
    expect(result.isError).toBe(true);
    expect(textOf(result)).toContain("Email is required");
    expect(textOf(result)).not.toContain(DELIVERY_AUTH_HINT);
  });

  it.each([401, 403])("submit-form-entry adds the API key hint on %i", async (status) => {
    stubFetch(status, { title: "Unauthorized" });
    const result = await submit();
    expect(result.isError).toBe(true);
    expect(textOf(result)).toContain("UMBRACO_FORMS_API_KEY");
  });

  it("get-form-definition returns the body for a missing form", async () => {
    stubFetch(404, { title: "Form not found" });
    const result = await definition();
    expect(result.isError).toBe(true);
    expect(textOf(result)).toContain("Form not found");
  });

  it.each([401, 403])("get-form-definition adds the API key hint on %i", async (status) => {
    stubFetch(status, "Forbidden");
    const result = await definition();
    expect(result.isError).toBe(true);
    expect(textOf(result)).toContain("UMBRACO_FORMS_API_KEY");
    expect(textOf(result)).toContain("Forbidden");
  });

  it("get-form-definition leaves a successful response unchanged", async () => {
    stubFetch(200, { id: FORM_ID, name: "F" });
    const result = await definition();
    expect(result.isError).toBeFalsy();
    expect(textOf(result)).toContain(FORM_ID);
  });
});
