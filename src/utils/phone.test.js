import { normalizeMobile } from "./phone";

test("normalizes the ways people type an Indian mobile number", () => {
  expect(normalizeMobile("98765 43210")).toBe("9876543210");
  expect(normalizeMobile("+91 98765-43210")).toBe("9876543210");
  expect(normalizeMobile("919876543210")).toBe("9876543210");
  expect(normalizeMobile("09876543210")).toBe("9876543210");
});

test("rejects numbers that are not mobile numbers", () => {
  expect(normalizeMobile("12345")).toBeNull();
  expect(normalizeMobile("1234567890")).toBeNull(); // must start with 6-9
  expect(normalizeMobile("")).toBeNull();
  expect(normalizeMobile(null)).toBeNull();
});
