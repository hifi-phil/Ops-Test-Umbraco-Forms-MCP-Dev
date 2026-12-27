/**
 * Get Prevalue Source Ancestors Tool
 *
 * Returns the chain from the root of the prevalue source tree down to,
 * and including, the given prevalue source. Prevalue sources aren't in
 * folders, so the list holds the source itself. Use this to build breadcrumbs.
 */

import {
  withStandardDecorators,
  executeGetItemsApiCall,
  CAPTURE_RAW_HTTP_RESPONSE,
  type ToolDefinition,
} from "@umbraco-cms/mcp-server-sdk";
import { z } from "zod";
import type { getUmbracoFormsManagementAPI } from "../../../api/generated/umbracoFormsManagementApi.js";
import { getTreePrevalueSourceAncestorsResponseItem } from "../../../api/generated/umbracoFormsManagementApi.zod.js";
import { withFormsFeature } from "../../shared/forms-version.js";

type ApiClient = ReturnType<typeof getUmbracoFormsManagementAPI>;

const inputSchema = {
  descendantId: z
    .uuid()
    .optional()
    .describe("ID of the prevalue source or folder to get ancestors for. Omit to get the ancestors of the tree root (an empty list)."),
};

const outputSchema = z.object({ items: z.array(getTreePrevalueSourceAncestorsResponseItem) });

const getPrevalueSourceAncestorsTool: ToolDefinition<typeof inputSchema, typeof outputSchema> = {
  name: "get-prevalue-source-ancestors",
  description:
    "Gets the chain from the root of the prevalue source tree down to the given prevalue " +
    "source. Prevalue sources aren't in folders, so the list holds the prevalue source " +
    "itself. Use this for breadcrumbs. Use get-prevalue-source-tree-root to browse the " +
    "tree itself.",
  inputSchema,
  outputSchema,
  slices: ["tree"],
  annotations: {
    readOnlyHint: true,
  },
  handler: async ({ descendantId }) => {
    return executeGetItemsApiCall<ReturnType<ApiClient["getTreePrevalueSourceAncestors"]>, ApiClient>(
      (client) => client.getTreePrevalueSourceAncestors({ descendantId }, CAPTURE_RAW_HTTP_RESPONSE),
    );
  },
};

export default withStandardDecorators(withFormsFeature("treeAncestors", getPrevalueSourceAncestorsTool));
