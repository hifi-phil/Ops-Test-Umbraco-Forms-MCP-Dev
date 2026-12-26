import {
  setupTestEnvironment,
  createMockRequestHandlerExtra,
  createSnapshotResult,
  validateToolResponse,
} from "./setup.js";
import listFormTemplatesTool from "../get/list-form-templates.js";

describe("list-form-templates", () => {
  setupTestEnvironment();

  // The demo site copies the Forms template files to disk at build
  // (CopyFormsTemplates in demo-site.csproj), where Forms reads them from.
  it("should list form templates", async () => {
    const context = createMockRequestHandlerExtra();

    const result = await listFormTemplatesTool.handler({}, context);

    const data = validateToolResponse(listFormTemplatesTool, result);
    expect(data.items.map((item) => item.alias)).toContain("contactform");

    // Forms enumerates the template directory unsorted; sort so the snapshot
    // doesn't depend on the file system.
    const sorted = {
      ...result,
      structuredContent: {
        ...data,
        items: [...data.items].sort((a, b) => a.alias.localeCompare(b.alias)),
      },
    };
    expect(createSnapshotResult(sorted)).toMatchSnapshot();
  });
});
