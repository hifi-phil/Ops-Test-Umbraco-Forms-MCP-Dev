import {
  setupTestEnvironment,
  createMockRequestHandlerExtra,
  FormBuilder,
} from "./setup.js";
import exportFormTool from "../get/export-form.js";

const TEST_NAME = "_Test Export Form";

describe("export-form", () => {
  setupTestEnvironment();

  let builder: FormBuilder;

  afterEach(async () => {
    if (builder) await builder.delete();
  });

  it("should export a form by its own ID", async () => {
    const context = createMockRequestHandlerExtra();
    builder = await new FormBuilder().withName(TEST_NAME).create();

    const result = await exportFormTool.handler({ guid: builder.getId() }, context);

    expect(result.isError).not.toBe(true);
    expect(JSON.stringify(result.structuredContent ?? result.content)).toContain(TEST_NAME);
  });

  it("should return an error for an unknown GUID", async () => {
    const context = createMockRequestHandlerExtra();

    const result = await exportFormTool.handler(
      { guid: "00000000-0000-0000-0000-000000000000" },
      context,
    );

    expect(result.isError).toBe(true);
  });
});
