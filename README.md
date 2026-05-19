# Snazzy Maps → Google Stylesheet Converter

Convert legacy [Snazzy Maps](https://snazzymaps.com/) JSON style arrays into the [Google Maps Platform stylesheet](https://developers.google.com/maps/documentation/javascript/cloud-customization) format defined in `google-schema.json`.

## Quick start

Clone repository:

```bash
git clone https://github.com/JoeyHill/snazzy-converter.git
```

```bash
npm install
npm start
```

Open [http://localhost:3000](http://localhost:3000), paste your Snazzy Maps JSON, click **Convert**, then **Copy** the result.

Use a different port:

```bash
PORT=4000 npm start
```

## CLI

Convert a file from the command line:

```bash
npm run convert
# equivalent to:
node convert.mjs snazzy-maps.json google-output.json
```

Convert any input file:

```bash
node convert.mjs path/to/input.json path/to/output.json
```

## Project layout

| Path | Description |
|------|-------------|
| `server.js` | Express app and `/api/convert` endpoint |
| `public/` | Web UI (paste, convert, copy) |
| `lib/convert-snazzy-to-google.js` | Core conversion logic |
| `lib/feature-type-map.js` | Legacy `featureType` → Google `id` mapping |
| `lib/element-type-map.js` | Legacy `elementType` → geometry/label properties |
| `lib/schema-capabilities.js` | Per-feature allowed properties from the schema |
| `google-schema.json` | JSON Schema source of truth for output shape |
| `snazzy-maps.json` | Sample legacy input |

## API

`POST /api/convert`

Request body:

```json
{
  "input": "[{ \"featureType\": \"water\", ... }]"
}
```

Success response:

```json
{
  "ok": true,
  "stylesheet": { "styles": [ ... ] },
  "warnings": [ "..." ]
}
```

Error response (`400` or `422`):

```json
{
  "ok": false,
  "errors": [ "..." ],
  "warnings": []
}
```

## Limitations

Legacy stylers such as `lightness`, `saturation`, `hue`, and `gamma` are not represented in the Google stylesheet schema. The converter skips them and reports warnings. Use explicit `#RRGGBB` colors and opacity fields where possible.

See [Google’s legacy → new feature mapping](https://developers.google.com/maps/documentation/javascript/cloud-customization/update-old2-leg) for how familiar map features map to the new hierarchy.

## Scripts

| Command | Description |
|---------|-------------|
| `npm start` | Run the web UI server |
| `npm run convert` | CLI: convert `snazzy-maps.json` → `google-output.json` |
| `npm run extract-ids` | List all style `id` values from `google-schema.json` |
