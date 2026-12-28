import createDataSourceTool from "../post/create-data-source.js";
import getDataSourceTool from "../get/get-data-source.js";
import listDataSourcesTool from "../get/list-data-sources.js";

// The server registers only the SQL Database type out of the box; descriptions must not
// advertise types (or settings) that don't exist.
describe("data source tool descriptions", () => {
  const tools = [createDataSourceTool, getDataSourceTool, listDataSourcesTool];

  it.each(tools.map((t) => [t.name, t] as const))(
    "%s does not name Umbraco Members or XML as built-in types",
    (_name, tool) => {
      expect(tool.description).not.toContain("XML");
      expect(tool.description).not.toMatch(/Umbraco members/i);
    },
  );

  it("create-data-source names SQL Database and the real setting aliases", () => {
    expect(createDataSourceTool.description).toContain("SQL Database");
    const shape = createDataSourceTool.inputSchema as Record<string, { description?: string }>;
    expect(shape.formDataSourceTypeId.description).toContain("SQL Database");
    expect(shape.settings.description).toContain("Connection");
    expect(shape.settings.description).toContain("Table");
    expect(shape.settings.description).not.toMatch(/query/i);
  });
});
