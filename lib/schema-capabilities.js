import { readFileSync } from "node:fs";

/**
 * @typedef {{
 *   geometry: Set<string>,
 *   label: Set<string>,
 * }} StyleCapabilities
 */

/**
 * @param {string} schemaPath
 * @returns {Map<string, StyleCapabilities>}
 */
export function loadSchemaCapabilities(schemaPath) {
  const schema = JSON.parse(readFileSync(schemaPath, "utf8"));
  /** @type {Map<string, StyleCapabilities>} */
  const capabilities = new Map();

  const styleVariants = schema?.properties?.styles?.items?.oneOf;
  if (!Array.isArray(styleVariants)) return capabilities;

  for (const variant of styleVariants) {
    const id = variant?.properties?.id?.const;
    if (typeof id !== "string") continue;

    capabilities.set(id, {
      geometry: new Set(Object.keys(variant?.properties?.geometry?.properties ?? {})),
      label: new Set(Object.keys(variant?.properties?.label?.properties ?? {})),
    });
  }

  return capabilities;
}

/**
 * @param {StyleCapabilities | undefined} caps
 * @param {'geometry' | 'label'} section
 * @param {string[]} props
 * @returns {string[]}
 */
export function filterAllowedProps(caps, section, props) {
  if (!caps) return props;
  const allowed = section === "geometry" ? caps.geometry : caps.label;
  return props.filter((prop) => allowed.has(prop));
}
