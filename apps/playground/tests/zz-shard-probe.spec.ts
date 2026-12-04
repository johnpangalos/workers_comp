import { expect, test } from "@playwright/test";

// Temporary: fails on purpose, so CI shows the `figma` check goes red when one shard fails.
test("a failing test in one shard fails the figma check", () => {
  expect(1, "planted failure").toBe(2);
});
