/**
 * Import Form Tool
 *
 * Creates a new form from a form export file uploaded as a CMS temporary file.
 */

import { z } from "zod";
import {
  withStandardDecorators,
  createToolResult,
  getApiClient,
  UmbracoApiError,
  CAPTURE_RAW_HTTP_RESPONSE,
  type ToolDefinition,
  type HttpResponse,
  toProblemDetails,
} from "@umbraco-cms/mcp-server-sdk";
import type { getUmbracoFormsManagementAPI } from "../../../api/generated/umbracoFormsManagementApi.js";
import { postFormImportBody } from "../../../api/generated/umbracoFormsManagementApi.zod.js";

type ApiClient = ReturnType<typeof getUmbracoFormsManagementAPI>;

const inputSchema = postFormImportBody.shape;

const outputSchema = z.object({
  id: z.string().describe("The ID of the newly created form."),
});

const ImportFormTool: ToolDefinition<typeof inputSchema, typeof outputSchema> = {
  name: "import-form",
  description:
    "Creates a new form by importing a form export file. Requires a fileKey: upload the .uform file as a CMS temporary file first (POST /umbraco/management/api/v1/temporary-file, multipart body with an Id GUID and the File), then pass that Id as fileKey. This tool cannot import a form design object directly, use create-form for that. Optionally places the imported form in a folder via folderId. Returns the new form's ID.",
  inputSchema,
  outputSchema,
  slices: ["import"],
  annotations: {
    destructiveHint: false,
    idempotentHint: false,
  },
  handler: async ({ fileKey, folderId }) => {
    const client = getApiClient<ApiClient>();
    const response = (await client.postFormImport(
      { fileKey, folderId },
      CAPTURE_RAW_HTTP_RESPONSE,
    )) as unknown as HttpResponse<string>;

    if (response.status >= 200 && response.status < 300) {
      return createToolResult({ id: response.data });
    }

    throw new UmbracoApiError(toProblemDetails(response));
  },
};

export default withStandardDecorators(ImportFormTool);
