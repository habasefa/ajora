const parse = (version) => {
  const [numbers, tag] = version.replace(/^[v=]/, "").split("+")[0].split(/-(.*)/);
  const [major = 0, minor = 0, patch = 0] = numbers.split(".").map(Number);
  return { parts: [major, minor, patch], tag };
};

const compare = (a, b) => {
  for (let i = 0; i < 3; i++) {
    if (a.parts[i] !== b.parts[i]) return a.parts[i] - b.parts[i];
  }
  // 1.0.0-beta comes before 1.0.0.
  return Number(!a.tag) - Number(!b.tag);
};

/**
 * Whether `version` fits `range`, for the ranges that Expo and this package
 * use: `*`, `1.2.3`, `^1.2.3`, `~1.2.3`, `>=1.2.3` and those joined by ` || `.
 */
export function satisfies(version, range) {
  return range.split("||").some((part) => {
    const [, operator, wanted] = /^\s*(\^|~|>=)?\s*(.*?)\s*$/.exec(part);
    if (wanted === "*" || wanted === "") return true;
    const have = parse(version);
    const from = parse(wanted);
    if (!operator) return compare(have, from) === 0;
    if (compare(have, from) < 0) return false;
    if (operator === ">=") return true;
    // ^ keeps the first number that is not 0, and ~ the first two.
    const first = from.parts.findIndex((number) => number > 0);
    const kept = operator === "~" ? 2 : (first === -1 ? 2 : first) + 1;
    return from.parts.slice(0, kept).every((n, i) => n === have.parts[i]);
  });
}
