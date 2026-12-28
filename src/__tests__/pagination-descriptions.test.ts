import { collections } from "../collections.js";

// The SDK replaces skip/take with a `cursor` input on paginated tools, so the model
// never sees skip/take. A description that tells it to pass them sends it looking for
// parameters that don't exist.
type AnyTool = { name: string; description: string; inputSchema?: Record<string, unknown> };

const tools = collections.flatMap((c) => c.tools({}) as unknown as AnyTool[]);
const paginated = tools.filter((t) => "cursor" in (t.inputSchema ?? {}));

describe("paginated tool descriptions", () => {
  it("finds the paginated tools", () => {
    expect(paginated.map((t) => t.name)).toEqual(
      expect.arrayContaining(["list-forms", "search-forms", "get-form-referenced-by", "get-form-referenced-descendants"]),
    );
  });

  it.each(paginated.map((t) => [t.name, t.description]))("%s does not mention skip/take", (_name, description) => {
    expect(description).not.toMatch(/\b(skip|take)\b/i);
  });

  // Without this the model gets one page and has no way to know there are more.
  it.each(paginated.map((t) => [t.name, t.description]))("%s tells the model to page with nextCursor", (_name, description) => {
    expect(description).toContain("nextCursor");
  });
});
