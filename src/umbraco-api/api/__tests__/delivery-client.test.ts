import { serializeParams } from "../delivery-client.js";

describe("serializeParams", () => {
  it("serialises a plain object as deepObject key[sub]=value", () => {
    expect(serializeParams({ additionalData: { a: "b", "c d": "e&f" } })).toBe(
      "?additionalData%5Ba%5D=b&additionalData%5Bc%20d%5D=e%26f"
    );
  });

  it("keeps scalars, arrays, undefined and null unchanged", () => {
    expect(serializeParams({ page: 2, name: "x y", tags: ["a", "b"], u: undefined, n: null })).toBe(
      "?page=2&name=x%20y&tags=a&tags=b"
    );
  });

  it("returns an empty string with no params", () => {
    expect(serializeParams(undefined)).toBe("");
    expect(serializeParams({ additionalData: {} })).toBe("");
  });
});
