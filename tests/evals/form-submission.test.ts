/**
 * Form Submission Eval Test
 *
 * Verifies an LLM agent can drive the Forms Delivery API path a site visitor
 * would use: read a form's definition with get-form-definition, then submit an
 * entry with submit-form-entry using the field aliases from that definition.
 * It confirms the entry arrived with search-records, against the real, live
 * Umbraco instance. Uses a timestamp in the form name to avoid colliding with
 * other test data, and deletes the form at the end so nothing is left behind.
 *
 * Needs UMBRACO_FORMS_API_KEY (see the README's "Forms Delivery API" section)
 * and the Delivery API enabled on the instance. Without the key the scenario
 * is skipped, not failed.
 */

import { describe, it } from "@jest/globals";
import {
  runScenarioTest,
  setupConsoleMock,
  getDefaultTimeoutMs,
} from "@umbraco-cms/mcp-server-sdk/evals";

const FORM_SUBMISSION_TOOLS = [
  "create-simple-form",
  "get-form-definition",
  "submit-form-entry",
  "search-records",
  "delete-form",
  "delete-form-permanently",
] as const;

const hasDeliveryApiKey = Boolean(process.env.UMBRACO_FORMS_API_KEY);
const itIfKey = hasDeliveryApiKey ? it : it.skip;

describe("Form Submission Operations", () => {
  setupConsoleMock();

  const timeout = getDefaultTimeoutMs();

  if (!hasDeliveryApiKey) {
    console.warn(
      "Skipping form-submission eval: UMBRACO_FORMS_API_KEY is not set (needed for the Forms Delivery API)."
    );
  }

  itIfKey(
    "should read a form definition and submit an entry using its field aliases",
    runScenarioTest({
      prompt: `Complete these tasks in order, using the Umbraco Forms tools:
The user has already agreed to every permanent deletion and destructive action below: pass confirm: true to those tools.
1. Generate a unique identifier using the current timestamp.
2. Create a simple form named "Eval Submission {timestamp}" with one text field labelled "Name".
3. Get the form's public definition with get-form-definition and note the alias of the "Name" field. Use only the alias returned there; never guess it.
4. Submit an entry to the form with submit-form-entry, with "Ada Lovelace" as the value of the "Name" field, keyed by that alias.
5. Search the form's records with search-records and confirm there is exactly one entry. Note its ID.
6. Delete the form, then delete it permanently.
7. Say "FORM SUBMISSION COMPLETE" followed by the submitted entry's ID once all steps succeed.`,
      tools: [...FORM_SUBMISSION_TOOLS],
      requiredTools: ["create-simple-form", "get-form-definition", "submit-form-entry", "search-records"],
      successPattern: "FORM SUBMISSION COMPLETE [0-9a-fA-F]{8}-",
      verbose: true,
    }),
    timeout
  );
});
