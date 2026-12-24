/**
 * Generate Form Export Tool
 *
 * Triggers server-side generation of a form record export file, filtered by the given
 * criteria. Returns the identifiers needed to download the generated file with
 * download-export-file — it does not return the file contents itself.
 */

import {
  withStandardDecorators,
  getApiClient,
  createToolResult,
  UmbracoApiError,
  CAPTURE_RAW_HTTP_RESPONSE,
  type ToolDefinition,
  type HttpResponse,
  type ProblemDetails,
} from "@umbraco-cms/mcp-server-sdk";
import type { getUmbracoFormsManagementAPI } from "../../../api/generated/umbracoFormsManagementApi.js";
import {
  postExportQueryParams,
  postExportResponse,
} from "../../../api/generated/umbracoFormsManagementApi.zod.js";

type ApiClient = ReturnType<typeof getUmbracoFormsManagementAPI>;

type ExportTypeItem = { alias: string; id: string };

/**
 * Finds the other identifier of the export type the caller named: its id if they gave the alias,
 * its alias if they gave the id. The endpoint has been seen rejecting the alias that
 * list-export-types returns, so the handler retries with whichever form it didn't try.
 */
async function resolveAlternateIdentifier(
  client: ApiClient,
  formId: string | undefined,
  exportType: string,
): Promise<string | undefined> {
  const response = (await client.getExportTypes(
    { formId },
    CAPTURE_RAW_HTTP_RESPONSE,
  )) as unknown as HttpResponse<ExportTypeItem[]>;
  if (response.status < 200 || response.status >= 300 || !Array.isArray(response.data)) {
    return undefined;
  }
  const wanted = exportType.toLowerCase();
  const match = response.data.find(
    (t) => t.alias.toLowerCase() === wanted || t.id.toLowerCase() === wanted,
  );
  if (!match) return undefined;
  return match.alias.toLowerCase() === wanted ? match.id : match.alias;
}

const inputSchema = {
  formId: postExportQueryParams.shape.formId.describe(
    "ID of the form whose submitted records to export.",
  ),
  exportType: postExportQueryParams.shape.exportType.describe(
    'Export format to generate: the alias (e.g. "csvSubmittedValues") or the id that list-export-types returns for it. Use list-export-types to see what is available for this form.',
  ),
  memberKey: postExportQueryParams.shape.memberKey.describe(
    "Restrict the export to records submitted by a specific member.",
  ),
  sortBy: postExportQueryParams.shape.sortBy.describe(
    "Field alias to sort exported records by.",
  ),
  sortOrder: postExportQueryParams.shape.sortOrder.describe(
    "Sort direction (Ascending or Descending) applied together with sortBy.",
  ),
  startDate: postExportQueryParams.shape.startDate.describe(
    "Only include records submitted on or after this ISO 8601 date-time.",
  ),
  endDate: postExportQueryParams.shape.endDate.describe(
    "Only include records submitted on or before this ISO 8601 date-time.",
  ),
  filter: postExportQueryParams.shape.filter.describe(
    "Free-text filter applied to record field values.",
  ),
  states: postExportQueryParams.shape.states.describe(
    "Restrict the export to records in these workflow states (e.g. Submitted, Approved, Rejected).",
  ),
  recordId: postExportQueryParams.shape.recordId.describe(
    "Restrict the export to a single specific record. Omit to export multiple records matching the other filters.",
  ),
  recordIds: postExportQueryParams.shape.recordIds.describe(
    "Restrict the export to a specific set of record IDs.",
  ),
};

const outputSchema = postExportResponse;

const GenerateFormExportTool = {
  name: "generate-form-export",
  description:
    "Generates an export file of a form's submitted records on the server, filtered by " +
    "date range, workflow state, member, free-text search, or specific record IDs, in the " +
    "given export format. Returns the formId and fileName of the generated file — pass " +
    "both to download-export-file to retrieve it afterward. This only starts generation " +
    "and returns file identifiers; it does not return the file's contents. Use " +
    "list-export-types first to find a valid exportType (alias or id) for the form.",
  inputSchema,
  outputSchema,
  slices: ["export"],
  annotations: {
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: false,
  },
  handler: async (params) => {
    const client = getApiClient<ApiClient>();
    const generate = async (exportType: string | undefined) =>
      (await client.postExport(
        { ...params, exportType },
        CAPTURE_RAW_HTTP_RESPONSE,
      )) as unknown as HttpResponse<{ formId: string; fileName: string } | ProblemDetails>;

    let response = await generate(params.exportType);

    if (response.status === 400 && params.exportType) {
      const alternate = await resolveAlternateIdentifier(client, params.formId, params.exportType);
      if (alternate) {
        const retry = await generate(alternate);
        if (retry.status >= 200 && retry.status < 300) response = retry;
      }
    }

    if (response.status < 200 || response.status >= 300) {
      throw new UmbracoApiError(
        (response.data as ProblemDetails) || { status: response.status, detail: response.statusText },
      );
    }
    return createToolResult(response.data as { formId: string; fileName: string });
  },
} satisfies ToolDefinition<typeof inputSchema, typeof outputSchema>;

export default withStandardDecorators(GenerateFormExportTool);
