import { describe, expect, it } from "vitest";
import { editMentions, mentionQuery, replaceRange } from "../mention-edit";
import { formatMention, parseMentions } from "../mentions";
import { toPlainMentions } from "../message-text";

const editValue = (...args: Parameters<typeof editMentions>) => editMentions(...args).value;
const first = "{@}[Geometry](chapter_7)";
const second = "{@}[Geometry](topic_42)";
const caret = (start: number) => ({ start, end: start });

describe("mention storage and display", () => {
  it("recovers double-wrapped references from history and legacy callbacks", () => {
    const legacy = "{@}[Geometry](" + first + ")";
    expect(formatMention("Geometry", first)).toBe(first);
    expect(toPlainMentions("Explain " + legacy)).toBe("Explain @Geometry");
    expect(parseMentions(legacy)[0].value).toBe(first);
  });

  it("round trips punctuation in labels and IDs", () => {
    const name = "Domain [0, 1] (A ∩ B)";
    const id = "item(12)";
    const token = formatMention(name, id);
    expect(parseMentions(token)[0].mention).toEqual({ name, id });
    expect(toPlainMentions(token)).toBe("@" + name);
  });

  it("leaves ordinary text, email, links and incomplete markup alone", () => {
    const text = "ask @Ada a@b.co [web](https://x.y) {@}[unfinished]";
    expect(toPlainMentions(text)).toBe(text);
  });
});

describe("editing mentions", () => {
  it("deletes a whole mention with or without a final separator", () => {
    expect(editValue(parseMentions(first), "@Geometr")).toBe("");
    expect(editValue(parseMentions(first + " "), "@Geometry")).toBe("");
    expect(editValue(parseMentions("Try " + first + " \nnext"), "Try @Geometry\nnext")).toBe("Try \nnext");
  });

  it("removes just the touched reference, even with equal labels", () => {
    const parts = parseMentions(first + " " + second);
    expect(editValue(parts, "@Geometr @Geometry", caret(9))).toBe(" " + second);
    expect(editValue(parts, "@Geometry @Geometr", caret(19))).toBe(first + " ");
    expect(editValue(parts, "@Geometry", { start: 0, end: 10 })).toBe(second);
    expect(editValue(parts, "@Geometry", { start: 9, end: 19 })).toBe(first);
  });

  it("keeps the caret at the removed reference when backspacing inside it", () => {
    const parts = parseMentions("Compare " + first + " with " + second);
    expect(editMentions(parts, "Compare @Geomtry with @Geometry", caret(14))).toEqual({
      value: "Compare  with " + second,
      caret: 8,
    });
  });

  it("preserves text and IDs outside a selection or paste", () => {
    const parts = parseMentions("A " + first + " and " + second + "!");
    expect(editValue(parts, "A @GeXYZtry!", { start: 5, end: 22 })).toBe("A XYZ!");
    expect(editValue(parts, "A @Geometry or @Geometry!")).toBe("A " + first + " or " + second + "!");
    expect(editValue(parts, "A @Geometry and @Geometry")).toBe("A " + first + " and " + second);
  });

  it("uses native UTF-16 offsets even with a custom icon", () => {
    const prefix = "\uf1a6\u00a0";
    const parts = parseMentions("🙂 " + first + " ", prefix);
    expect(editValue(parts, "🙂 " + prefix + "Geometry")).toBe("🙂 ");
    expect(editValue(parts, "🙂 " + prefix + "Geometry x")).toBe("🙂 " + first + " x");
    expect(editValue(parts, "🙂 " + prefix + "GeometXry ")).toBe("🙂 " + first + "X ");
  });

  it("does not turn typing or erasing an unfinished @query into an atomic edit", () => {
    expect(editValue(parseMentions("why @geo"), "why @ge")).toBe("why @ge");
    expect(editValue(parseMentions(first + " @geo"), "@Geometry @ge")).toBe(first + " @ge");
  });

  it("recognizes a multi-word query in the middle without disturbing either side", () => {
    const parts = parseMentions(first + " @solid geometry please");
    const query = mentionQuery(parts, caret(25));
    expect(query?.keyword).toBe("solid geometry");
    expect(replaceRange(parts, query!, second)).toBe(first + " " + second + " please");
    expect(mentionQuery(parts, caret(9))).toBeUndefined();
    expect(mentionQuery(parts, { start: 10, end: 15 })).toBeUndefined();
    expect(mentionQuery(parseMentions("a@b.co"), caret(6))).toBeUndefined();
  });
});
