import { z } from "zod";
import {
  setupTestEnvironment,
  createMockRequestHandlerExtra,
  validateToolResponse,
} from "./setup.js";
import { RecordTestFormHelper } from "../../record/__tests__/helpers/record-test-form-helper.js";
import { RecordEntryHelper } from "../../record/__tests__/helpers/record-entry-helper.js";
import downloadExportFileTool from "../get/download-export-file.js";
import generateFormExportTool from "../post/generate-form-export.js";

describe("download-export-file", () => {
  setupTestEnvironment();

  let formId: string;

  beforeAll(async () => {
    formId = await RecordTestFormHelper.createTestForm();
    const [fieldId] = await RecordTestFormHelper.getFieldIds(formId);
    await RecordEntryHelper.createEntry(formId, fieldId, "true");
  });

  afterAll(async () => {
    await RecordTestFormHelper.deleteTestForm(formId);
  });

  it("should download a generated export as a non-empty CSV file", async () => {
    const context = createMockRequestHandlerExtra();

    const generateResult = await generateFormExportTool.handler(
      {
        formId,
        exportType: "csvSubmittedValues",
        memberKey: undefined,
        sortBy: undefined,
        sortOrder: undefined,
        startDate: undefined,
        endDate: undefined,
        filter: undefined,
        states: undefined,
        recordId: undefined,
        recordIds: undefined,
      },
      context,
    );
    const generated = validateToolResponse(generateFormExportTool, generateResult);

    const result = await downloadExportFileTool.handler(
      { formId: generated.formId, fileName: generated.fileName },
      context,
    );

    const data = validateToolResponse(downloadExportFileTool, result);
    expect(data.success).toBe(true);
    // The endpoint serves the file as a generic download (application/octet-stream), so the
    // CSV-ness is checked on the file name; the size check proves the file isn't empty.
    expect(data.fileName).toMatch(/\.csv$/i);
    expect(data.contentType).toBeDefined();
    expect(data.sizeBytes).toBeGreaterThan(0);
  });

  it("should return error for a fileName that was never generated", async () => {
    const context = createMockRequestHandlerExtra();

    const result = await downloadExportFileTool.handler(
      { formId, fileName: "_test-does-not-exist.csv" },
      context,
    );

    expect(result.isError).toBe(true);
    const error = JSON.parse((result.content[0] as { text: string }).text);
    expect(error.status).toBe(404);
    expect(error.title).toBe("Export not found");
    expect(error.detail).toContain("No export could be found for this form");
    expect(error.detail).toContain("generate-form-export");
  });

  it("should reject input without a fileName or formId", () => {
    const schema = z.object(downloadExportFileTool.inputSchema);
    expect(schema.safeParse({ formId }).success).toBe(false);
    expect(schema.safeParse({ fileName: "x.csv" }).success).toBe(false);
  });
});
