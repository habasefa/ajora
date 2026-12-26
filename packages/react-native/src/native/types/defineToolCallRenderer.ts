import React from "react";
import { z } from "zod";
import type { ReactToolCallRenderer } from "./react-tool-call-renderer";
import type { AjoraSchema, ToolCallStatus } from "../../core";
import type { SchemaOutput } from "../../core/schema";

type RenderProps<T> =
  | {
      name: string;
      args: Partial<T>;
      status: ToolCallStatus.InProgress;
      result: undefined;
    }
  | {
      name: string;
      args: T;
      status: ToolCallStatus.Executing;
      result: undefined;
    }
  | {
      name: string;
      args: T;
      status: ToolCallStatus.Complete;
      result: string;
    };

/**
 * A renderer whose `args` have the type of the schema. The name "*" is for all
 * tools without a renderer of their own.
 */
export function defineToolCallRenderer(def: {
  name: "*";
  render: (props: RenderProps<any>) => React.ReactElement;
  agentId?: string;
}): ReactToolCallRenderer<any>;

export function defineToolCallRenderer<S extends AjoraSchema<any>>(def: {
  name: string;
  args: S;
  render: (props: RenderProps<SchemaOutput<S>>) => React.ReactElement;
  agentId?: string;
}): ReactToolCallRenderer<SchemaOutput<S>>;

export function defineToolCallRenderer<S extends AjoraSchema<any>>(def: {
  name: string;
  args?: S;
  render: (props: any) => React.ReactElement;
  agentId?: string;
}): ReactToolCallRenderer<any> {
  const argsSchema = def.name === "*" && !def.args ? z.any() : def.args;

  return {
    name: def.name,
    args: argsSchema as any,
    render: def.render as React.ComponentType<any>,
    ...(def.agentId ? { agentId: def.agentId } : {}),
  };
}
