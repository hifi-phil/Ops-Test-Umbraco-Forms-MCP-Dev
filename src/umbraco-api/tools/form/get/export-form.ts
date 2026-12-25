/**
 * Export Form Tool
 *
 * Exports a form definition, keyed by the form's own ID.
 */

import {
  withStandardDecorators,
  executeGetApiCall,
  CAPTURE_RAW_HTTP_RESPONSE,
  type ToolDefinition,
} from "@umbraco-cms/mcp-server-sdk";
import type { getUmbracoFormsManagementAPI } from "../../../api/generated/umbracoFormsManagementApi.js";
import {
  getFormExportQueryParams,
  getFormExportResponse,
} from "../../../api/generated/umbracoFormsManagementApi.zod.js";

type ApiClient = ReturnType<typeof getUmbracoFormsManagementAPI>;

const inputSchema = getFormExportQueryParams.shape;
const outputSchema = getFormExportResponse;

const ExportFormTool: ToolDefinition<typeof inputSchema, typeof outputSchema> = {
  name: "export-form",
  description:
    "Exports a form definition. Pass the form's own ID as `guid` (the same ID the backoffice export action uses). Returns the form definition the backoffice offers as a download, which can be saved and later imported.",
  inputSchema,
  outputSchema,
  slices: ["export"],
  annotations: {
    readOnlyHint: true,
  },
  handler: async ({ guid }) => {
    return executeGetApiCall<ReturnType<ApiClient["getFormExport"]>, ApiClient>(
      (client) => client.getFormExport({ guid }, CAPTURE_RAW_HTTP_RESPONSE),
    );
  },
};

export default withStandardDecorators(ExportFormTool);
