import {
  setupTestEnvironment,
  createMockRequestHandlerExtra,
  createSnapshotResult,
  RecordTestFormHelper,
} from "./setup.js";
import { RecordEntryHelper } from "./helpers/record-entry-helper.js";
import searchRecordsTool from "../get/search-records.js";

/**
 * This Umbraco instance has no forms with real submitted records (records can only be
 * created through Umbraco Forms' public front-end submission flow, not the Management
 * API this MCP wraps — see the record-test-form-helper.ts doc comment). The happy-path
 * test below therefore exercises the real search flow against a real, empty form: an
 * empty result page is a genuine, valid response for search-records, not a fabricated one.
 */
describe("search-records", () => {
  setupTestEnvironment();

  let formId: string;

  beforeAll(async () => {
    formId = await RecordTestFormHelper.createTestForm();
  });

  afterAll(async () => {
    await RecordTestFormHelper.deleteTestForm(formId);
  });

  it("should search records for a form with no submissions", async () => {
    const context = createMockRequestHandlerExtra();

    const result = await searchRecordsTool.handler(
      {
        formId,
        cursor: undefined,
        memberKey: undefined,
        sortBy: undefined,
        sortOrder: undefined,
        startDate: undefined,
        endDate: undefined,
        filter: undefined,
        states: undefined,
        recordId: undefined,
        recordIds: undefined,
      },
      context,
    );

    // The schema's "dataConsent" entry has a freshly server-generated GUID `id` on every
    // scaffolded form — normalize it before snapshotting (see normalizeSchemaIds doc comment).
    expect(RecordTestFormHelper.normalizeSchemaIds(createSnapshotResult(result, formId))).toMatchSnapshot();
  });

  it("should page through every entry with nextCursor", async () => {
    const pageSize = 50;
    const total = pageSize + 3;
    const pagedFormId = await RecordTestFormHelper.createTestForm();
    try {
      const [fieldId] = await RecordTestFormHelper.getFieldIds(pagedFormId);
      for (let i = 0; i < total; i++) {
        await RecordEntryHelper.createEntry(pagedFormId, fieldId, "true");
      }

      const context = createMockRequestHandlerExtra();
      const search = (cursor?: string) =>
        searchRecordsTool.handler(
          {
            formId: pagedFormId,
            cursor,
            memberKey: undefined,
            sortBy: undefined,
            sortOrder: undefined,
            startDate: undefined,
            endDate: undefined,
            filter: undefined,
            states: undefined,
            recordId: undefined,
            recordIds: undefined,
          },
          context,
        );

      const first = await search();
      expect(first.isError).not.toBe(true);
      const page1 = first.structuredContent as { results: { uniqueId: string }[]; totalNumberOfResults: number; nextCursor?: string };
      expect(page1.totalNumberOfResults).toBe(total);
      expect(page1.results).toHaveLength(pageSize);
      expect(page1.nextCursor).toEqual(expect.any(String));
      // The text content (when the SDK emits any: it is empty in structured-only mode) carries it too.
      const text = (first.content[0] as { text?: string } | undefined)?.text;
      if (text) expect(JSON.parse(text).nextCursor).toBe(page1.nextCursor);

      const second = await search(page1.nextCursor);
      expect(second.isError).not.toBe(true);
      const page2 = second.structuredContent as typeof page1;
      expect(page2.results).toHaveLength(total - pageSize);
      expect(page2.nextCursor).toBeUndefined();

      const ids1 = page1.results.map((r) => r.uniqueId);
      const ids2 = page2.results.map((r) => r.uniqueId);
      expect(ids2.some((id) => ids1.includes(id))).toBe(false);
      expect(new Set([...ids1, ...ids2]).size).toBe(total);
    } finally {
      await RecordTestFormHelper.deleteTestForm(pagedFormId);
    }
  }, 120000);

  it("should return error for a non-existent form", async () => {
    const context = createMockRequestHandlerExtra();

    const result = await searchRecordsTool.handler(
      {
        formId: "00000000-0000-0000-0000-000000000000",
        cursor: undefined,
        memberKey: undefined,
        sortBy: undefined,
        sortOrder: undefined,
        startDate: undefined,
        endDate: undefined,
        filter: undefined,
        states: undefined,
        recordId: undefined,
        recordIds: undefined,
      },
      context,
    );

    expect(result.isError).toBe(true);
  });
});
