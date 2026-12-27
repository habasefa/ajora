import { describe, expect, it } from "vitest";
// @ts-expect-error A script has no types.
import { problemsWith } from "../scripts/check-readmes.mjs";

const readme = `# @ajora/thing\n\nimport { x } from "@ajora/thing";\n${"Text. ".repeat(200)}`;

describe("the README of a package", () => {
  it("passes when it is there and about the package", () => {
    expect(problemsWith("@ajora/thing", readme)).toEqual([]);
  });

  it("fails when it is missing, empty, a stub or about something else", () => {
    expect(problemsWith("@ajora/thing", undefined)).toHaveLength(1);
    expect(problemsWith("@ajora/thing", "").length).toBeGreaterThan(0);
    expect(
      problemsWith("@ajora/thing", "# @ajora/thing\n\nTemporary placeholder")
        .length,
    ).toBeGreaterThan(0);
    expect(problemsWith("@ajora/other", readme)).toHaveLength(2);
  });
});
