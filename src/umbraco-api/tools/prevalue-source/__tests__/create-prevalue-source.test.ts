import { configureApiClient } from "@umbraco-cms/mcp-server-sdk";
import { getStructuredContent } from "@umbraco-cms/mcp-server-sdk/testing";
import {
  setupTestEnvironment,
  createMockRequestHandlerExtra,
  createSnapshotResult,
  PrevalueSourceTestHelper,
} from "./setup.js";
import createPrevalueSourceTool from "../post/create-prevalue-source.js";
import { getUmbracoFormsManagementAPI } from "../../../api/generated/umbracoFormsManagementApi.js";
import getPrevalueSourceTool from "../get/get-prevalue-source.js";
import listPrevalueSourceTypesTool from "../../prevalue-source-type/get/list-prevalue-source-types.js";

const TEST_NAME = "_Test Create Prevalue Source";
const EMPTY_GUID = "00000000-0000-0000-0000-000000000000";

describe("create-prevalue-source", () => {
  setupTestEnvironment();

  afterEach(async () => {
    await PrevalueSourceTestHelper.cleanup(TEST_NAME);
  });

  it("should create a prevalue source", async () => {
    const context = createMockRequestHandlerExtra();

    // "dataSource" declares no settings, so it needs no external infrastructure.
    const typesResult = await listPrevalueSourceTypesTool.handler({}, context);
    const { items } = getStructuredContent(typesResult) as {
      items: Array<{ id: string; alias: string }>;
    };
    const providerType = items.find((t) => t.alias === "dataSource");
    expect(providerType).toBeDefined();

    const result = await createPrevalueSourceTool.handler(
      {
        name: TEST_NAME,
        fieldPreValueSourceTypeId: providerType!.id,
        settings: undefined,
        cachePrevaluesFor: undefined,
      },
      context,
    );

    const data = getStructuredContent(result) as { success: boolean; id?: string };
    expect(data.success).toBe(true);
    expect(data.id).toBeDefined();
    expect(data.id).not.toBe(EMPTY_GUID);

    const getResult = await getPrevalueSourceTool.handler({ id: data.id! }, context);
    expect(getResult.isError).not.toBe(true);
    expect(getStructuredContent(getResult)).toMatchObject({ name: TEST_NAME });

    expect(createSnapshotResult(result, data.id)).toMatchSnapshot();
  });

  it("should return error for non-existent provider type id", async () => {
    const context = createMockRequestHandlerExtra();

    const result = await createPrevalueSourceTool.handler(
      {
        name: TEST_NAME,
        fieldPreValueSourceTypeId: "00000000-0000-0000-0000-000000000000",
        settings: undefined,
        cachePrevaluesFor: undefined,
      },
      context,
    );

    expect(result.isError).toBe(true);
  });

  describe("when the create response has no Location header", () => {
    afterEach(() => {
      configureApiClient(() => getUmbracoFormsManagementAPI());
    });

    it("should return an error instead of the scaffold's empty id", async () => {
      const context = createMockRequestHandlerExtra();
      const typesResult = await listPrevalueSourceTypesTool.handler({}, context);
      const { items } = getStructuredContent(typesResult) as {
        items: Array<{ id: string; alias: string }>;
      };
      const providerType = items.find((t) => t.alias === "dataSource");
      expect(providerType).toBeDefined();

      const realClient = getUmbracoFormsManagementAPI();
      configureApiClient(
        () =>
          ({
            ...realClient,
            // Never reaches the server, so nothing is created.
            postPrevalueSource: async () => ({
              status: 201,
              statusText: "Created",
              headers: {},
              data: undefined,
            }),
          }) as unknown as ReturnType<typeof getUmbracoFormsManagementAPI>,
      );

      const result = await createPrevalueSourceTool.handler(
        {
          name: TEST_NAME,
          fieldPreValueSourceTypeId: providerType!.id,
          settings: undefined,
          cachePrevaluesFor: undefined,
        },
        context,
      );

      expect(result.isError).toBe(true);
      expect(JSON.stringify(result.content)).toContain("no Location header");
    });
  });
});
