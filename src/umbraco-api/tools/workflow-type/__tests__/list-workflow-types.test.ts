import {
  setupTestEnvironment,
  createMockRequestHandlerExtra,
  createSnapshotResult,
} from "./setup.js";
import listWorkflowTypesTool from "../get/list-workflow-types.js";

describe("list-workflow-types", () => {
  setupTestEnvironment();

  it("should list registered workflow types", async () => {
    const context = createMockRequestHandlerExtra();

    const result = await listWorkflowTypesTool.handler({}, context);

    expect(createSnapshotResult(result)).toMatchSnapshot();
  });

  it("should return every example workflow type named in the description", async () => {
    const context = createMockRequestHandlerExtra();

    const result = await listWorkflowTypesTool.handler({}, context);

    const items = (result.structuredContent as { items: { name: string }[] }).items;
    const names = items.map((item) => item.name);
    const description = listWorkflowTypesTool.description;
    const examples = description.match(/like (.+?), plus any/)?.[1].split(/, (?:or )?/) ?? [];

    expect(examples.length).toBeGreaterThan(0);
    for (const example of examples) {
      expect(names).toContain(example);
    }
  });
});
