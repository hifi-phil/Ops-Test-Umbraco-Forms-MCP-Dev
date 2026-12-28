import { z } from "zod";
import addFormFieldsTool from "../put/add-form-fields.js";
import { simpleFieldSchema } from "../shared/build-form-design.js";

function groupDescription(schema: z.ZodTypeAny): string | undefined {
  const json = z.toJSONSchema(schema, { io: "input", unrepresentable: "any" }) as {
    properties?: { group?: { description?: string } };
  };
  return json.properties?.group?.description;
}

describe("add-form-fields input schema", () => {
  it("says a field without a group goes into the last fieldset", () => {
    const fields = z.toJSONSchema(z.object(addFormFieldsTool.inputSchema), {
      io: "input",
      unrepresentable: "any",
    }) as unknown as { properties: { fields: { items: { properties: { group: { description: string } } } } } };

    expect(fields.properties.fields.items.properties.group.description).toMatch(/last fieldset/i);
  });

  it("leaves the shared schema's group text unchanged for whole-design tools", () => {
    expect(groupDescription(simpleFieldSchema)).toBe(
      "Fieldset caption to group this field under. Consecutive fields sharing a group land in the same fieldset; omit for an ungrouped fieldset.",
    );
  });
});
