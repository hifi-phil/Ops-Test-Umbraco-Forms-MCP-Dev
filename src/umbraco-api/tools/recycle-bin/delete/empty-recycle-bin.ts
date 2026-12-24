/**
 * Empty Recycle Bin Tool
 *
 * Permanently deletes everything in the Forms recycle bin.
 */

import { z } from "zod";
import {
  withStandardDecorators,
  executeVoidApiCall,
  CAPTURE_RAW_HTTP_RESPONSE,
  type ToolDefinition,
} from "@umbraco-cms/mcp-server-sdk";
import type { getUmbracoFormsManagementAPI } from "../../../api/generated/umbracoFormsManagementApi.js";
import { withFormsFeature } from "../../shared/forms-version.js";

type ApiClient = ReturnType<typeof getUmbracoFormsManagementAPI>;

const inputSchema = {
  confirm: z
    .literal(true)
    .describe("Must be true. Pass it only after the user has agreed to this irreversible action."),
};

const EmptyRecycleBinTool: ToolDefinition<typeof inputSchema> = {
  name: "empty-recycle-bin",
  description:
    "Permanently deletes every form and folder in the Forms recycle bin, with their workflows and version history. " +
    "This cannot be undone. Nothing is deleted if the bin holds a form the current user has been denied access to. " +
    "List the contents with get-recycle-bin-root (and get-recycle-bin-children for trashed folders) and show the user what is in the bin. Ask them first, and pass confirm: true only after they agree. To remove a single " +
    "item use delete-form-permanently or delete-folder-permanently.",
  inputSchema,
  slices: ["delete"],
  annotations: {
    destructiveHint: true,
  },
  handler: async () => {
    return executeVoidApiCall<ApiClient>((client) =>
      client.deleteRecycleBinEmpty(CAPTURE_RAW_HTTP_RESPONSE),
    );
  },
};

export default withStandardDecorators(withFormsFeature("recycleBin", EmptyRecycleBinTool));
