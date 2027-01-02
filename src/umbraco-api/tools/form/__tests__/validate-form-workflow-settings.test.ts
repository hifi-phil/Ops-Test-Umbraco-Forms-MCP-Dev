import { setupTestEnvironment, createMockRequestHandlerExtra, createSnapshotResult } from "./setup.js";
import validateFormWorkflowSettingsTool from "../post/validate-form-workflow-settings.js";

// The built-in "Send email" workflow type — a fixed system definition that
// always exists on any Umbraco Forms instance.
const TEST_SEND_EMAIL_WORKFLOW_TYPE_ID = "e96badd7-05be-4978-b8d9-b3d733de70a5";

// Setting aliases for the "Send email" type; Email, Subject and Message are mandatory.
const VALID_SEND_EMAIL_SETTINGS = {
  Email: "recipient@example.com",
  Subject: "_Test Subject",
  Message: "_Test Message",
};

describe("validate-form-workflow-settings", () => {
  setupTestEnvironment();

  it("should validate a workflow's settings against a real workflow type", async () => {
    const context = createMockRequestHandlerExtra();

    const result = await validateFormWorkflowSettingsTool.handler(
      {
        id: TEST_SEND_EMAIL_WORKFLOW_TYPE_ID,
        name: "_Test Send Email Workflow",
        settings: {},
      },
      context,
    );

    expect(createSnapshotResult(result)).toMatchSnapshot();
  });

  it("should report no error for a complete, valid settings map", async () => {
    const context = createMockRequestHandlerExtra();

    const result = await validateFormWorkflowSettingsTool.handler(
      {
        id: TEST_SEND_EMAIL_WORKFLOW_TYPE_ID,
        name: "_Test Send Email Workflow",
        settings: VALID_SEND_EMAIL_SETTINGS,
      },
      context,
    );

    expect(result.isError).toBeFalsy();
    // A passing validation is an empty 2xx response: no error payload, no content.
    expect(result.structuredContent).toBeUndefined();
    expect(result.content).toEqual([{ type: "text", text: "" }]);
  });

  it("should name the one missing setting when a single required setting is omitted", async () => {
    const context = createMockRequestHandlerExtra();
    const { Subject: _omitted, ...settingsWithoutSubject } = VALID_SEND_EMAIL_SETTINGS;

    const result = await validateFormWorkflowSettingsTool.handler(
      {
        id: TEST_SEND_EMAIL_WORKFLOW_TYPE_ID,
        name: "_Test Send Email Workflow",
        settings: settingsWithoutSubject,
      },
      context,
    );

    expect(result.isError).toBe(true);
    const text = (result.content[0] as { type: "text"; text: string }).text;
    const payload = JSON.parse(text) as { errors: string[] };
    expect(payload.errors).toEqual(["'Subject' setting has not been set."]);
  });

  it("should return an error for a non-existent workflow type id", async () => {
    const context = createMockRequestHandlerExtra();

    const result = await validateFormWorkflowSettingsTool.handler(
      {
        id: "00000000-0000-0000-0000-000000000000",
        name: "_Test Send Email Workflow",
        settings: {},
      },
      context,
    );

    expect(result.isError).toBe(true);
  });
});
