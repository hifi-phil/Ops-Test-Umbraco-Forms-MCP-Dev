import {
  setupTestEnvironment,
  createMockRequestHandlerExtra,
  createSnapshotResult,
} from "./setup.js";
import listFieldTypeValidationPatternsTool from "../get/list-field-type-validation-patterns.js";

describe("list-field-type-validation-patterns", () => {
  setupTestEnvironment();

  it("should list built-in validation patterns", async () => {
    const context = createMockRequestHandlerExtra();

    const result = await listFieldTypeValidationPatternsTool.handler({}, context);

    expect(createSnapshotResult(result)).toMatchSnapshot();
  });

  it("should identify patterns by labelKey", async () => {
    const context = createMockRequestHandlerExtra();

    const result = await listFieldTypeValidationPatternsTool.handler({}, context);

    const items = (result.structuredContent as { items: { labelKey: string }[] }).items;
    const labelKeys = items.map((item) => item.labelKey);
    expect(labelKeys).toEqual(
      expect.arrayContaining([
        "validation_validateAsEmail",
        "validation_validateAsNumber",
        "validation_validateAsUrl",
      ])
    );
  });

  it("should describe patterns by labelKey and pattern, not by name", () => {
    const { description } = listFieldTypeValidationPatternsTool;

    expect(description).not.toContain("pattern name");
    expect(description).not.toMatch(/postcode/i);
    expect(description).toContain("labelKey");
  });
});
