/**
 * Tests for the error rewrite in withFormsFeature.
 *
 * The manifest lookup is stubbed with MSW, so each test picks the installed Forms
 * version. MSW is started here because src/mocks/jest-setup.ts starts it only
 * when USE_MOCK_API=true.
 */

import { http, HttpResponse } from "msw";
import { UmbracoApiError, initializeUmbracoFetch, type ToolDefinition } from "@umbraco-cms/mcp-server-sdk";
import { server } from "../../../../mocks/server.js";
import { getFormsVersion, withFormsFeature } from "../forms-version.js";

type Handler = (args: Record<string, unknown>, context: unknown) => Promise<unknown>;

const BASE_URL = "http://localhost:9999";
const MANIFEST_URL = `${BASE_URL}/umbraco/management/api/v1/manifest/manifest`;
const TOKEN_URL = `${BASE_URL}/umbraco/management/api/v1/security/back-office/token`;

let manifestHits = 0;

function stubManifest(respond: () => Response) {
  server.use(
    http.post(TOKEN_URL, () => HttpResponse.json({ access_token: "test-token", token_type: "Bearer", expires_in: 3600 })),
    http.get(MANIFEST_URL, () => {
      manifestHits++;
      return respond();
    }),
  );
}

function stubVersion(version: string) {
  // Another package comes first with a different version, so the tests also check that the
  // Umbraco.Forms entry is the one read.
  stubManifest(() =>
    HttpResponse.json([
      { id: "Umbraco.Cms", version: "17.0.0" },
      { id: "Umbraco.Forms", version },
    ]),
  );
}

function probe(error: unknown, feature: "recycleBin" | "analytics" = "recycleBin", alternative?: string) {
  const tool = withFormsFeature(
    feature,
    {
      name: "probe-tool",
      description: "probe",
      inputSchema: {},
      handler: (async () => {
        throw error;
      }) as ToolDefinition<{}>["handler"],
    } as ToolDefinition<{}>,
    alternative,
  );
  return (tool.handler as Handler)({}, {});
}

async function rejection(promise: Promise<unknown>): Promise<UmbracoApiError> {
  const error = await promise.then(
    () => undefined,
    (e: unknown) => e,
  );
  expect(error).toBeInstanceOf(UmbracoApiError);
  return error as UmbracoApiError;
}

describe("withFormsFeature version-gate rewrite (stubbed manifest)", () => {
  beforeAll(() => {
    server.listen({ onUnhandledRequest: "error" });
    initializeUmbracoFetch({ baseUrl: BASE_URL, clientId: "test-client", clientSecret: "test-secret" });
  });
  afterEach(() => {
    server.resetHandlers();
    manifestHits = 0;
  });
  afterAll(() => server.close());

  it("should read the stubbed version", async () => {
    stubVersion("18.1.0");
    expect(await getFormsVersion()).toBe("18.1.0");
  });

  it.each([404, 405])("should rewrite a %i on a version that predates the feature", async (status) => {
    stubVersion("18.1.0");
    const error = await rejection(probe(new UmbracoApiError({ status, detail: "Not Found" })));
    const details = error.problemDetails as { status?: number; title?: string; detail?: string };
    expect(details.status).toBe(404);
    expect(details.title).toBe("Not available on this Umbraco Forms version");
    expect(details.detail).toContain("probe-tool");
    expect(details.detail).toContain("18.2 or later on Umbraco 18");
    expect(details.detail).toContain("18.1.0");
  });

  it("should end the detail after the version when no alternative is given", async () => {
    stubVersion("18.1.0");
    const error = await rejection(probe(new UmbracoApiError({ status: 404, detail: "Not Found" })));
    expect((error.problemDetails as { detail?: string }).detail).toBe(
      "probe-tool needs Umbraco Forms 18.2 or later on Umbraco 18; this site runs Umbraco Forms 18.1.0.",
    );
  });

  it("should append the alternative to the detail", async () => {
    stubVersion("18.1.0");
    const error = await rejection(
      probe(new UmbracoApiError({ status: 404, detail: "Not Found" }), "recycleBin", "Use the other tool instead."),
    );
    expect((error.problemDetails as { detail?: string }).detail).toBe(
      "probe-tool needs Umbraco Forms 18.2 or later on Umbraco 18; this site runs Umbraco Forms 18.1.0. Use the other tool instead.",
    );
  });

  it("should rethrow the same error for a 404 on a version that has the feature", async () => {
    stubVersion("19.0.1");
    const notFound = new UmbracoApiError({ status: 404, detail: "Form not found" });
    await expect(probe(notFound)).rejects.toBe(notFound);
    expect(manifestHits).toBe(1);
  });

  it.each([
    ["the request fails at the network level", () => HttpResponse.error()],
    ["the manifest answers 404", () => new HttpResponse(null, { status: 404 })],
  ])("should rethrow the original error when %s", async (_name, respond) => {
    stubManifest(respond);
    const notFound = new UmbracoApiError({ status: 404, detail: "Not Found" });
    await expect(probe(notFound)).rejects.toBe(notFound);
    expect(manifestHits).toBe(1);
  });

  it("should rethrow the original error when the manifest has no Umbraco.Forms entry", async () => {
    // A package whose version would trigger the rewrite if it were mistaken for Forms.
    stubManifest(() => HttpResponse.json([{ id: "Umbraco.Cms", version: "18.1.0" }]));
    const notFound = new UmbracoApiError({ status: 404, detail: "Not Found" });
    await expect(probe(notFound)).rejects.toBe(notFound);
    expect(manifestHits).toBe(1);
  });

  it("should name a newer release for a major that is not in the table", async () => {
    stubVersion("16.5.0");
    const error = await rejection(probe(new UmbracoApiError({ status: 404, detail: "Not Found" })));
    expect((error.problemDetails as { detail?: string }).detail).toBe(
      "probe-tool needs Umbraco Forms a newer release; this site runs Umbraco Forms 16.5.0.",
    );
  });

  it("should not look up the version for a 400", async () => {
    stubVersion("18.1.0");
    const badRequest = new UmbracoApiError({ status: 400, detail: "Bad Request" });
    await expect(probe(badRequest)).rejects.toBe(badRequest);
    expect(manifestHits).toBe(0);
  });
});
