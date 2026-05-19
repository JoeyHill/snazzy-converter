#!/usr/bin/env node
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  buildStylesheet,
  convertSnazzyToGoogle,
  loadValidStyleIds,
  validateStylesheetColors,
} from "./lib/convert-snazzy-to-google.js";
import { loadSchemaCapabilities } from "./lib/schema-capabilities.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

function usage() {
  console.log(`Usage: node convert.mjs <input.json> [output.json]

Converts legacy Snazzy Maps / Google JSON style arrays into a
Google Maps Platform stylesheet object (see google-schema.json).
`);
}

const inputPath = process.argv[2];
const outputPath = process.argv[3];

if (!inputPath) {
  usage();
  process.exit(1);
}

const schemaPath = resolve(__dirname, "google-schema.json");
const validIds = loadValidStyleIds(schemaPath);
const capabilities = loadSchemaCapabilities(schemaPath);
const snazzy = JSON.parse(readFileSync(resolve(inputPath), "utf8"));
const result = convertSnazzyToGoogle(snazzy, { validIds, capabilities });
const stylesheet = buildStylesheet(result);
const colorErrors = validateStylesheetColors(stylesheet);

if (result.warnings.length > 0) {
  console.error("Warnings:");
  for (const warning of result.warnings) console.error(`  - ${warning}`);
}

if (colorErrors.length > 0) {
  console.error("Color validation errors:");
  for (const error of colorErrors) console.error(`  - ${error}`);
  process.exit(2);
}

const json = `${JSON.stringify(stylesheet, null, 2)}\n`;

if (outputPath) {
  writeFileSync(resolve(outputPath), json, "utf8");
  console.log(`Wrote ${outputPath}`);
} else {
  process.stdout.write(json);
}
