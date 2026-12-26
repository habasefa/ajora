import type { ZodType, ZodTypeDef } from "zod";
import { zodToJsonSchema } from "zod-to-json-schema";

/**
 * What a tool takes, or a card shows: a schema of Zod 3 or 4, or of any other
 * library with Standard Schema and Standard JSON Schema (standardschema.dev).
 */
export type AjoraSchema<T> = ZodType<T, ZodTypeDef, any> | StandardSchema<T>;

/** The value that a schema returns, after its defaults and transforms. */
export type SchemaOutput<S> =
  S extends StandardSchema<infer T>
    ? T
    : S extends ZodType<infer T, any, any>
      ? T
      : never;

interface StandardSchema<T> {
  readonly "~standard": {
    readonly version: 1;
    readonly vendor: string;
    readonly validate: (
      value: unknown,
    ) => StandardResult<T> | Promise<StandardResult<T>>;
    readonly types?: { readonly input: unknown; readonly output: T };
  };
}

type StandardResult<T> =
  | { readonly value: T; readonly issues?: undefined }
  | { readonly issues: ReadonlyArray<SchemaIssue> };

interface SchemaIssue {
  readonly message: string;
  readonly path?: ReadonlyArray<PropertyKey | { readonly key: PropertyKey }>;
}

export type SchemaResult<T> =
  | { success: true; value: T }
  | { success: false; reason: string };

/** Synchronous for schemas without asynchronous parts. */
export function validate<T>(
  schema: AjoraSchema<T>,
  value: unknown,
): SchemaResult<T> | Promise<SchemaResult<T>> {
  // Missing in Zod before 3.24, which an app may still have.
  if (!("~standard" in schema)) {
    return (schema as ZodType<T>).safeParseAsync(value).then((result) =>
      result.success
        ? { success: true, value: result.data }
        : { success: false, reason: describe(result.error.issues) },
    );
  }
  const result = (schema as StandardSchema<T>)["~standard"].validate(value);
  return result instanceof Promise ? result.then(toResult) : toResult(result);
}

const toResult = <T>(result: StandardResult<T>): SchemaResult<T> =>
  result.issues
    ? { success: false, reason: describe(result.issues) }
    : { success: true, value: result.value };

const describe = (issues: ReadonlyArray<SchemaIssue>): string =>
  issues
    .map(({ path = [], message }) => {
      const keys = path.map((part) =>
        String(typeof part === "object" ? part.key : part),
      );
      return `${keys.join(".") || "(root)"}: ${message}`;
    })
    .join("; ");

/** Describes to a model what to send. Undefined if the schema cannot tell. */
export function toJsonSchema(
  schema: AjoraSchema<any>,
): Record<string, unknown> | undefined {
  const { jsonSchema, vendor } = ((schema as any)["~standard"] ?? {}) as {
    vendor?: string;
    jsonSchema?: {
      input: (options: { target: string }) => Record<string, unknown>;
    };
  };
  if (jsonSchema) return jsonSchema.input({ target: "draft-07" });
  const isZod4 = "_zod" in schema;
  if (!isZod4 && (vendor ?? "zod") === "zod") {
    return zodToJsonSchema(schema as ZodType, {
      $refStrategy: "none",
    }) as Record<string, unknown>;
  }
  return undefined;
}
