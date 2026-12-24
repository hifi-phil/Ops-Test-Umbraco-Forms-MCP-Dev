import {
  setupTestEnvironment,
  createMockRequestHandlerExtra,
  validateToolResponse,
} from "./setup.js";
import { RecordTestFormHelper } from "../../record/__tests__/helpers/record-test-form-helper.js";
import { RecordEntryHelper } from "../../record/__tests__/helpers/record-entry-helper.js";
import { getUmbracoFormsManagementAPI } from "../../../api/generated/umbracoFormsManagementApi.js";
import generateFormExportTool from "../post/generate-form-export.js";

const NO_FILTERS = {
  memberKey: undefined,
  sortBy: undefined,
  sortOrder: undefined,
  startDate: undefined,
  endDate: undefined,
  filter: undefined,
  states: undefined,
  recordId: undefined,
  recordIds: undefined,
};

describe("generate-form-export", () => {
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

  it("should generate an export from the alias list-export-types returns", async () => {
    const context = createMockRequestHandlerExtra();
    const types = (await getUmbracoFormsManagementAPI().getExportTypes({ formId })) as unknown as {
      alias: string;
    }[];
    const alias = types.find((t) => t.alias === "csvSubmittedValues")?.alias;
    expect(alias).toBeDefined();

    const result = await generateFormExportTool.handler(
      { formId, exportType: alias, ...NO_FILTERS },
      context,
    );

    const data = validateToolResponse(generateFormExportTool, result);
    expect(data.formId).toBeTruthy();
    expect(data.fileName).toBeTruthy();
  });

  it("should generate an export from the export type id", async () => {
    const context = createMockRequestHandlerExtra();
    const types = (await getUmbracoFormsManagementAPI().getExportTypes({ formId })) as unknown as {
      alias: string;
      id: string;
    }[];
    const id = types.find((t) => t.alias === "csvSubmittedValues")?.id;
    expect(id).toBeDefined();

    const result = await generateFormExportTool.handler(
      { formId, exportType: id, ...NO_FILTERS },
      context,
    );

    const data = validateToolResponse(generateFormExportTool, result);
    expect(data.fileName).toBeTruthy();
  });

  it("should return error for an export type that does not exist", async () => {
    const context = createMockRequestHandlerExtra();

    const result = await generateFormExportTool.handler(
      { formId, exportType: "noSuchExportType", ...NO_FILTERS },
      context,
    );

    expect(result.isError).toBe(true);
  });

  it("should return error for a non-existent form", async () => {
    const context = createMockRequestHandlerExtra();

    const result = await generateFormExportTool.handler(
      {
        formId: "00000000-0000-0000-0000-000000000000",
        exportType: "csvSubmittedValues",
        ...NO_FILTERS,
      },
      context,
    );

    expect(result.isError).toBe(true);
  });

  it("should not offer skip, take or cursor inputs", () => {
    for (const key of ["skip", "take", "cursor"]) {
      expect(generateFormExportTool.inputSchema).not.toHaveProperty(key);
    }
  });
});
