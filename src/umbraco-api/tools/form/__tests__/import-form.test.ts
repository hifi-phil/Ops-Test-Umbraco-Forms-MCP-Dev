import { randomUUID } from "node:crypto";
import { FormData, fetch } from "undici";
import {
  setupTestEnvironment,
  createMockRequestHandlerExtra,
  validateToolResponse,
  getStructuredContent,
  FormBuilder,
  FormTestHelper,
} from "./setup.js";
import exportFormTool from "../get/export-form.js";
import importFormTool from "../post/import-form.js";
import { purgeForm } from "../../../../testing/purge.js";

const TEST_FORM_NAME = "_Test Import Form";

/**
 * Uploads `content` as a CMS temporary file (the fileKey import-form needs):
 * POST /umbraco/management/api/v1/temporary-file, multipart `Id` + `File`.
 * Returns the Id, which is the fileKey.
 *
 * Uses fetch directly (undici fetch + FormData, matching jest.setup.ts) with a client-credentials token: the Forms API client
 * only sends JSON bodies, and this endpoint belongs to the CMS Management API.
 */
async function uploadTemporaryFile(content: string, fileName: string): Promise<string> {
  const baseUrl = process.env.UMBRACO_BASE_URL!;

  const tokenResponse = await fetch(`${baseUrl}/umbraco/management/api/v1/security/back-office/token`, {
    method: "POST",
    body: new URLSearchParams({
      grant_type: "client_credentials",
      client_id: process.env.UMBRACO_CLIENT_ID!,
      client_secret: process.env.UMBRACO_CLIENT_SECRET!,
    }),
  });
  if (!tokenResponse.ok) {
    throw new Error(`Token request failed: HTTP ${tokenResponse.status}`);
  }
  const { access_token: accessToken } = (await tokenResponse.json()) as { access_token: string };

  const id = randomUUID();
  const body = new FormData();
  body.append("Id", id);
  body.append("File", new Blob([content], { type: "application/json" }), fileName);

  const response = await fetch(`${baseUrl}/umbraco/management/api/v1/temporary-file`, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}` },
    body,
  });
  if (!response.ok) {
    throw new Error(`Temporary file upload failed: HTTP ${response.status}`);
  }
  return id;
}

describe("import-form", () => {
  setupTestEnvironment();

  let sourceFormId: string | undefined;
  let importedFormId: string | undefined;

  afterEach(async () => {
    if (sourceFormId) await purgeForm(sourceFormId);
    if (importedFormId && importedFormId !== sourceFormId) await purgeForm(importedFormId);
    sourceFormId = undefined;
    importedFormId = undefined;
    await FormTestHelper.cleanup(TEST_FORM_NAME);
  });

  it("should import a form exported with export-form and uploaded as a CMS temporary file", async () => {
    const context = createMockRequestHandlerExtra();

    const builder = await new FormBuilder().withName(TEST_FORM_NAME).create();
    sourceFormId = builder.getId();

    // export-form's guid is the form's own ID; the response body is the form export.
    const exportResult = await exportFormTool.handler({ guid: sourceFormId }, context);
    expect(exportResult.isError).not.toBe(true);
    // The export body is the form's JSON, returned as text.
    const exported = getStructuredContent(exportResult);
    expect(typeof exported).toBe("string");

    const fileKey = await uploadTemporaryFile(exported as unknown as string, `form-${sourceFormId}.uform`);

    // The export carries the form's ID, so remove the source first: the import must then
    // create the form rather than find it already there.
    await purgeForm(sourceFormId);
    expect(await FormTestHelper.findByName(TEST_FORM_NAME)).toBeUndefined();

    const importResult = await importFormTool.handler({ fileKey, folderId: undefined }, context);
    const data = validateToolResponse(importFormTool, importResult);
    importedFormId = data.id;

    const imported = await FormTestHelper.findByName(TEST_FORM_NAME);
    expect(imported).toBeDefined();
    expect(imported?.id).toBe(importedFormId);
  });

  it("should return an error for a fileKey that was never uploaded", async () => {
    const context = createMockRequestHandlerExtra();

    const result = await importFormTool.handler(
      { fileKey: "00000000-0000-0000-0000-000000000000", folderId: undefined },
      context,
    );

    expect(result.isError).toBe(true);
  });
});
