import express from "express";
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
const schemaPath = resolve(__dirname, "google-schema.json");
const validIds = loadValidStyleIds(schemaPath);
const capabilities = loadSchemaCapabilities(schemaPath);

const app = express();
const port = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: "1mb" }));
app.use(express.static(resolve(__dirname, "public")));

/**
 * @param {unknown} body
 * @returns {unknown}
 */
function parseSnazzyInput(body) {
  if (Array.isArray(body)) return body;
  if (body && typeof body === "object" && "input" in body) {
    const raw = body.input;
    if (typeof raw === "string") return JSON.parse(raw);
    if (Array.isArray(raw)) return raw;
    if (raw && typeof raw === "object") return raw;
  }
  throw new Error("Request body must be a JSON array or { \"input\": \"...\" }.");
}

app.post("/api/convert", (req, res) => {
  try {
    const snazzy = parseSnazzyInput(req.body);
    const result = convertSnazzyToGoogle(snazzy, { validIds, capabilities });
    const stylesheet = buildStylesheet(result);
    const colorErrors = validateStylesheetColors(stylesheet);

    if (colorErrors.length > 0) {
      return res.status(422).json({
        ok: false,
        errors: colorErrors,
        warnings: result.warnings,
      });
    }

    res.json({
      ok: true,
      stylesheet,
      warnings: result.warnings,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Conversion failed.";
    res.status(400).json({ ok: false, errors: [message] });
  }
});

app.listen(port, () => {
  console.log(`Snazzy Maps converter running at http://localhost:${port}`);
});
