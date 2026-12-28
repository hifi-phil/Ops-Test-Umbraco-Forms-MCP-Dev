import {
  setupTestEnvironment,
  createMockRequestHandlerExtra,
  createSnapshotResult,
  DataSourceTypeTestHelper,
} from "./setup.js";
import listDataSourceTypesTool, {
  DATA_SOURCE_TYPE_EXAMPLES,
} from "../get/list-data-source-types.js";

describe("list-data-source-types", () => {
  setupTestEnvironment();

  it("should list registered data source types", async () => {
    const context = createMockRequestHandlerExtra();

    const result = await listDataSourceTypesTool.handler({}, context);

    expect(
      DataSourceTypeTestHelper.normalizeSettingDefaults(
        createSnapshotResult(result),
      ),
    ).toMatchSnapshot();
  });

  it("should list every type named in the description examples", async () => {
    const context = createMockRequestHandlerExtra();

    const result = await listDataSourceTypesTool.handler({}, context);
    const names = (
      result.structuredContent as { items: { name: string }[] }
    ).items.map((item) => item.name);

    for (const example of DATA_SOURCE_TYPE_EXAMPLES) {
      expect(names).toContain(example);
      expect(listDataSourceTypesTool.description).toContain(example);
    }
  });
});
