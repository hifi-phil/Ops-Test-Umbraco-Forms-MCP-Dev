/**
 * Execute Record Action Tool
 *
 * Runs a bulk record-set action (e.g. approve, reject; packages can add others) against one
 * or more submitted records for a form.
 */

import {
  withStandardDecorators,
  executeVoidApiCall,
  CAPTURE_RAW_HTTP_RESPONSE,
  type ToolDefinition,
} from "@umbraco-cms/mcp-server-sdk";
import { z } from "zod";
import type { getUmbracoFormsManagementAPI } from "../../../api/generated/umbracoFormsManagementApi.js";
import { postFormByFormIdRecordActionsByActionIdExecuteParams } from "../../../api/generated/umbracoFormsManagementApi.zod.js";

type ApiClient = ReturnType<typeof getUmbracoFormsManagementAPI>;

const inputSchema = {
  formId: postFormByFormIdRecordActionsByActionIdExecuteParams.shape.formId.describe(
    "ID of the form the records belong to.",
  ),
  actionId: postFormByFormIdRecordActionsByActionIdExecuteParams.shape.actionId.describe(
    "ID of the record-set action to run, from get-record-set-actions (e.g. approve " +
      "or reject). Check that action's needsConfirm/confirmMessage before calling.",
  ),
  recordKeys: z
    .array(z.guid())
    .min(1)
    .describe("IDs of the existing records to run the action against."),
  confirm: z
    .literal(true)
    .describe("Must be true. Pass it only after the user has agreed to running this action."),
};

const ExecuteRecordActionTool = {
  name: "execute-record-action",
  description:
    "Executes a record-set action (such as approve or reject; packages can add others — see " +
    "get-record-set-actions for the available actions and their IDs) against one or more " +
    "existing records of a form. To delete entries use delete-record instead. Some actions may be " +
    "destructive or irreversible. " +
    "Always ask the user first, for every action including approve and reject, and pass " +
    "confirm: true only after they agree. Check the action's needsConfirm and confirmMessage " +
    "from get-record-set-actions and show the user the confirmMessage. " +
    "The endpoint does not check that the record keys exist: unknown keys are skipped and " +
    "the call still succeeds, so confirm the records exist (for example with the record " +
    "tools) before reporting the action as done. " +
    "Not idempotent — running " +
    "the same action twice re-applies it and may error if the records are no longer in a " +
    "valid state for it.",
  inputSchema,
  slices: ["action"],
  annotations: {
    destructiveHint: true,
    idempotentHint: false,
  },
  handler: async ({ formId, actionId, recordKeys }) => {
    return executeVoidApiCall<ApiClient>((client) =>
      client.postFormByFormIdRecordActionsByActionIdExecute(
        formId,
        actionId,
        { recordKeys },
        CAPTURE_RAW_HTTP_RESPONSE,
      ),
    );
  },
} satisfies ToolDefinition<typeof inputSchema>;

export default withStandardDecorators(ExecuteRecordActionTool);
