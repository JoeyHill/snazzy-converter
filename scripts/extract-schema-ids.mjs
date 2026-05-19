import { readFileSync } from "node:fs";

const text = readFileSync(
  new URL("../google-schema.json", import.meta.url),
  "utf8",
);
const ids = [
  ...text.matchAll(/"const":\s*"([^"]+)"/g),
].map((match) => match[1]);

console.log(JSON.stringify([...new Set(ids)].sort(), null, 2));
