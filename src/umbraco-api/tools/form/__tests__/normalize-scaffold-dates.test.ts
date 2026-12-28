/**
 * Unit tests for `normalizeScaffoldDates`.
 *
 * The scaffold endpoints return a never-persisted FormDesign whose `created`
 * and `updated` can be a C# default with no timezone. The helper rewrites them
 * so the MCP client's RFC 3339 date-time check passes. The integration tests
 * only see whatever the instance returns, so each branch is pinned here.
 */

import {
  jest,
  describe,
  it,
  expect,
  beforeEach,
  afterEach,
} from "@jest/globals";
import { normalizeScaffoldDates } from "../get/normalize-scaffold-dates.js";
import type { HttpResponse } from "@umbraco-cms/mcp-server-sdk";

const NOW = new Date("2026-12-28T10:00:00.000Z");

function response<T>(data: T, status = 200): HttpResponse<T> {
  return { status, data } as unknown as HttpResponse<T>;
}

function datesOf(input: {
  created?: unknown;
  updated?: unknown;
  [key: string]: unknown;
}) {
  const result = normalizeScaffoldDates(response(input));
  return result.data as { created: string; updated: string };
}

describe("normalizeScaffoldDates", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(NOW);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe("returns the response unchanged", () => {
    it.each([199, 300, 404, 500])("when the status is %d", (status) => {
      const res = response(
        { created: "0001-01-01T00:00:00", updated: "0001-01-01T00:00:00" },
        status,
      );
      expect(normalizeScaffoldDates(res)).toBe(res);
    });

    it.each([null, undefined, "text", 42])("when data is %p", (data) => {
      const res = response(data);
      expect(normalizeScaffoldDates(res)).toBe(res);
    });

    it("when created is missing", () => {
      const res = response({ updated: "0001-01-01T00:00:00" });
      expect(normalizeScaffoldDates(res)).toBe(res);
    });

    it("when updated is missing", () => {
      const res = response({ created: "0001-01-01T00:00:00" });
      expect(normalizeScaffoldDates(res)).toBe(res);
    });
  });

  describe("keeps a date that already has a timezone", () => {
    it.each([
      ["Z", "2026-12-28T10:00:00Z"],
      ["Z with fraction", "2026-12-28T10:00:00.123Z"],
      ["+hh:mm offset", "2026-12-28T10:00:00+01:00"],
      ["-hh:mm offset", "2026-12-28T10:00:00-05:00"],
      ["+hhmm offset", "2026-12-28T10:00:00+0100"],
      ["-hhmm offset", "2026-12-28T10:00:00-0500"],
    ])("%s", (_label, value) => {
      expect(datesOf({ created: value, updated: value })).toEqual({
        created: value,
        updated: value,
      });
    });

    it("even when it is before 1970", () => {
      const value = "1960-01-01T00:00:00Z";
      expect(datesOf({ created: value, updated: value }).created).toBe(value);
    });
  });

  describe("reads a date without a timezone as UTC", () => {
    it("returns an ISO string with milliseconds and Z", () => {
      expect(
        datesOf({
          created: "2026-12-28T10:00:00",
          updated: "2026-12-28T11:30:15",
        }),
      ).toEqual({
        created: "2026-12-28T10:00:00.000Z",
        updated: "2026-12-28T11:30:15.000Z",
      });
    });

    it("keeps a date exactly at 1970", () => {
      expect(
        datesOf({
          created: "1970-01-01T00:00:00",
          updated: "1970-01-01T00:00:00",
        }).created,
      ).toBe("1970-01-01T00:00:00.000Z");
    });
  });

  describe("falls back to the current time", () => {
    const NOW_ISO = NOW.toISOString();

    it("for the C# default date (year 0001)", () => {
      expect(
        datesOf({
          created: "0001-01-01T00:00:00",
          updated: "0001-01-01T00:00:00",
        }),
      ).toEqual({
        created: NOW_ISO,
        updated: NOW_ISO,
      });
    });

    it("for any date before 1970", () => {
      expect(
        datesOf({
          created: "1969-12-31T23:59:59",
          updated: "1969-12-31T23:59:59",
        }).created,
      ).toBe(NOW_ISO);
    });

    it("for an unparseable string", () => {
      expect(datesOf({ created: "not a date", updated: "also not" })).toEqual({
        created: NOW_ISO,
        updated: NOW_ISO,
      });
    });

    it("for an empty string", () => {
      expect(datesOf({ created: "", updated: "" })).toEqual({
        created: NOW_ISO,
        updated: NOW_ISO,
      });
    });

    it.each([null, 123, {}, true])("for a non-string (%p)", (value) => {
      expect(datesOf({ created: value, updated: value })).toEqual({
        created: NOW_ISO,
        updated: NOW_ISO,
      });
    });
  });

  it("normalizes created and updated independently", () => {
    expect(
      datesOf({
        created: "0001-01-01T00:00:00",
        updated: "2026-12-28T09:00:00+01:00",
      }),
    ).toEqual({
      created: NOW.toISOString(),
      updated: "2026-12-28T09:00:00+01:00",
    });
  });

  it("keeps every other field of data and of the response", () => {
    const res = {
      status: 200,
      statusText: "OK",
      data: {
        id: "abc",
        name: "Scaffold",
        created: "2026-12-28T10:00:00",
        updated: "2026-12-28T10:00:00",
        pages: [1],
      },
    };
    const result = normalizeScaffoldDates(
      res as unknown as HttpResponse<typeof res.data>,
    );
    expect(result).toEqual({
      ...res,
      data: {
        ...res.data,
        created: "2026-12-28T10:00:00.000Z",
        updated: "2026-12-28T10:00:00.000Z",
      },
    });
    expect(res.data.created).toBe("2026-12-28T10:00:00");
  });
});
