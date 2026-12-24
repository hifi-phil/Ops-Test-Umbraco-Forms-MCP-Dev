import { parsePageNumber, resolvePageNumber } from "../shared/parse-page-number.js";

describe("parsePageNumber", () => {
  it.each([
    [3, 3],
    ["3", 3],
    ['"3"', 3],
    [" 3 ", 3],
  ])("gives the number for %j", (input, expected) => {
    expect(parsePageNumber(input)).toBe(expected);
  });

  it.each([[""], ["   "], ["abc"], [3.5], ["3.5"], [null], [undefined], [{}]])(
    "gives undefined for %j",
    (input) => {
      expect(parsePageNumber(input)).toBeUndefined();
    },
  );
});

describe("resolvePageNumber", () => {
  it.each([[null], [undefined], [""], ["  "]])("reports no page for %j", (input) => {
    expect(resolvePageNumber(input)).toEqual({ pageNumber: undefined });
  });

  it("returns the page number", () => {
    expect(resolvePageNumber('"4"')).toEqual({ pageNumber: 4 });
  });

  it.each([["abc"], [3.5], [{}]])("flags %j as an error", (input) => {
    expect(resolvePageNumber(input)).toEqual({ error: true });
  });
});
