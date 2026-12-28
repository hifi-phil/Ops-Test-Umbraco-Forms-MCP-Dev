import { setupTestEnvironment, createMockRequestHandlerExtra } from "./setup.js";
import getFormScaffoldByTemplateTool from "../get/get-form-scaffold-by-template.js";

describe("get-form-scaffold-by-template", () => {
  setupTestEnvironment();

  it("should return a scaffold with a page and a field for the contactform template", async () => {
    const context = createMockRequestHandlerExtra();

    const result = await getFormScaffoldByTemplateTool.handler({ template: "contactform" }, context);

    expect(result.isError).not.toBe(true);
    const scaffold = result.structuredContent as { pages: { fieldSets: { containers: { fields: unknown[] }[] }[] }[] };
    expect(scaffold.pages.length).toBeGreaterThanOrEqual(1);
    const fields = scaffold.pages.flatMap((p) => p.fieldSets.flatMap((fs) => fs.containers.flatMap((c) => c.fields)));
    expect(fields.length).toBeGreaterThanOrEqual(1);
  });

  it("documents the template parameter as an alias from list-form-templates", () => {
    expect(getFormScaffoldByTemplateTool.inputSchema!.template.description).toMatch(/alias/i);
    expect(getFormScaffoldByTemplateTool.description).toMatch(/alias/i);
    expect(getFormScaffoldByTemplateTool.description).not.toMatch(/Contact us|Newsletter signup/);
  });

  it("should return an error for a non-existent template name", async () => {
    const context = createMockRequestHandlerExtra();

    const result = await getFormScaffoldByTemplateTool.handler(
      { template: "_this-template-does-not-exist_" },
      context,
    );

    expect(result.isError).toBe(true);
  });
});
