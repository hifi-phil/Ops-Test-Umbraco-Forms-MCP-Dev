import {
  setupTestEnvironment,
  createMockRequestHandlerExtra,
  createSnapshotResult,
} from "./setup.js";
import listPrevalueSourceTypesTool from "../get/list-prevalue-source-types.js";

describe("list-prevalue-source-types", () => {
  setupTestEnvironment();

  it("should list built-in prevalue source types", async () => {
    const context = createMockRequestHandlerExtra();

    const result = await listPrevalueSourceTypesTool.handler({}, context);

    expect(createSnapshotResult(result)).toMatchSnapshot();
  });

  it("should only cite example names the response contains", async () => {
    const context = createMockRequestHandlerExtra();

    const result = await listPrevalueSourceTypesTool.handler({}, context);

    const names = (result.structuredContent as { items: { name: string }[] }).items.map(
      (item) => item.name,
    );
    const cited = ["Get values from textfile", "Umbraco Documents", "SQL Database"];
    for (const name of cited) {
      expect(listPrevalueSourceTypesTool.description).toContain(name);
      expect(names).toContain(name);
    }
  });
});
