import { describe, expect, expectTypeOf, it } from "vitest";
import { z as zod3 } from "zod";
import { z as zod4 } from "zod4";
import { defineToolCallRenderer } from "../../native/types";
import { toJsonSchema, validate, type AjoraSchema } from "../schema";

const trip3 = zod3.object({
  city: zod3.string().describe("Where to"),
  days: zod3.number().default(2),
});
const trip4 = zod4.object({
  city: zod4.string().describe("Where to"),
  days: zod4.number().default(2),
});

describe.each<[string, AjoraSchema<{ city: string; days: number }>]>([
  ["Zod 3", trip3],
  ["Zod 4", trip4],
])("a schema of %s", (_version, schema) => {
  it("tells the model what to send", () => {
    expect(toJsonSchema(schema)).toMatchObject({
      type: "object",
      properties: {
        city: { type: "string", description: "Where to" },
        days: { type: "number", default: 2 },
      },
      // The default is filled in here, so the model may leave it out.
      required: ["city"],
    });
  });

  it("returns what it made of the value", async () => {
    expect(await validate(schema, { city: "Lalibela", x: 1 })).toEqual({
      success: true,
      value: { city: "Lalibela", days: 2 },
    });
  });

  it("names what is wrong", async () => {
    expect(await validate(schema, { city: 3 })).toEqual({
      success: false,
      reason: expect.stringMatching(/^city: .*string/),
    });
  });
});

it("knows the type of the arguments in both versions", () => {
  defineToolCallRenderer({
    name: "three",
    args: trip3,
    render: ({ args }) => {
      expectTypeOf(args.city).toEqualTypeOf<string | undefined>();
      return <></>;
    },
  });
  defineToolCallRenderer({
    name: "four",
    args: trip4,
    render: ({ args }) => {
      expectTypeOf(args.days).toEqualTypeOf<number | undefined>();
      return <></>;
    },
  });
});

it("says when a schema cannot be described", () => {
  const { jsonSchema: _, ...older } = trip4["~standard"] as any;
  const zod40 = { _zod: {}, "~standard": older } as any;

  expect(toJsonSchema(zod40)).toBeUndefined();
});
