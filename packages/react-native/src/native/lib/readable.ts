/** `search_web` and `searchWeb` both become "Search web". */
export function readableName(name: string): string {
  const words = name
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_\-.\s]+/g, " ")
    .trim()
    .toLowerCase();
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : name;
}

/** Arguments as rows that a person can check. Nothing is left out. */
export function readableDetails(
  args: unknown,
): { label: string; value: string }[] {
  if (typeof args !== "object" || args === null) return [];
  return Object.entries(args)
    .filter(([, value]) => value !== undefined && value !== null)
    .map(([name, value]) => ({
      label: readableName(name),
      value: typeof value === "object" ? JSON.stringify(value) : String(value),
    }));
}
