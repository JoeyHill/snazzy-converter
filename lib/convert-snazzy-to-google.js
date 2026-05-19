import { readFileSync } from "node:fs";
import { isKnownFeatureType, resolveFeatureIds } from "./feature-type-map.js";
import { resolveElementTargets } from "./element-type-map.js";
import { filterAllowedProps } from "./schema-capabilities.js";

/** @typedef {Record<string, unknown>} StyleSection */
/** @typedef {{ id: string, geometry?: StyleSection, label?: StyleSection }} GoogleStyle */
/** @typedef {{ styles: GoogleStyle[], warnings: string[] }} ConvertResult */
/** @typedef {import('./schema-capabilities.js').StyleCapabilities} StyleCapabilities */

const LEGACY_ADJUSTMENT_STYLERS = new Set([
  "hue",
  "lightness",
  "saturation",
  "gamma",
  "invert_lightness",
]);

const COLOR_PATTERN = /^#([a-fA-F0-9]{6})$/;

/**
 * @param {string} schemaPath
 * @returns {Set<string>}
 */
export function loadValidStyleIds(schemaPath) {
  const text = readFileSync(schemaPath, "utf8");
  const ids = [...text.matchAll(/"const":\s*"([^"]+)"/g)].map((match) => match[1]);
  return new Set(ids);
}

/**
 * @param {string} color
 * @returns {string | null}
 */
export function normalizeColor(color) {
  if (typeof color !== "string") return null;

  let hex = color.trim();
  if (!hex.startsWith("#")) return null;

  hex = hex.slice(1);
  if (hex.length === 3) {
    hex = hex
      .split("")
      .map((ch) => ch + ch)
      .join("");
  } else if (hex.length === 8) {
    hex = hex.slice(2);
  }

  if (!/^[a-fA-F0-9]{6}$/.test(hex)) return null;
  return `#${hex.toUpperCase()}`;
}

/**
 * @param {string} visibility
 * @returns {boolean | undefined}
 */
export function convertVisibility(visibility) {
  switch (visibility) {
    case "on":
      return true;
    case "off":
      return false;
    case "simplified":
      return true;
    default:
      return undefined;
  }
}

/**
 * @param {number} weight
 * @returns {number | null}
 */
export function convertStrokeWidth(weight) {
  if (typeof weight !== "number" || Number.isNaN(weight)) return null;
  const clamped = Math.min(8, Math.max(0, weight));
  const snapped = Math.round(clamped / 0.125) * 0.125;
  return Number(snapped.toFixed(3));
}

/**
 * @param {StyleSection} section
 * @param {string} key
 * @param {unknown} value
 */
function setSectionValue(section, key, value) {
  section[key] = value;
}

/**
 * @param {GoogleStyle} style
 * @param {'geometry' | 'label'} sectionName
 * @returns {StyleSection}
 */
function getOrCreateSection(style, sectionName) {
  if (!style[sectionName]) style[sectionName] = {};
  return /** @type {StyleSection} */ (style[sectionName]);
}

/**
 * @param {import('./element-type-map.js').ElementTarget} target
 * @param {Record<string, unknown>} styler
 * @param {GoogleStyle} style
 * @param {string[]} warnings
 * @param {StyleCapabilities | undefined} capabilities
 * @param {{ featureType?: string, elementType?: string }} context
 */
/**
 * Legacy `labels.icon` visibility only hides icons, not text labels.
 * The Google schema has no separate pin visibility, so we never map this to `label.visible`.
 *
 * @param {StyleSection} section
 * @param {Record<string, unknown>} styler
 * @param {StyleCapabilities | undefined} capabilities
 * @param {import('./element-type-map.js').ElementTarget} target
 * @param {string[]} warnings
 * @param {string} rule
 */
function applyPinIconVisibility(section, styler, capabilities, target, warnings, rule) {
  if (!target.pinColorProps || !("visibility" in styler)) return;

  const visible = convertVisibility(String(styler.visibility));
  if (visible === undefined) {
    warnings.push(`Unknown visibility "${styler.visibility}" on ${rule}.`);
    return;
  }

  if (visible) return;

  const pinProps = filterAllowedProps(capabilities, target.section, target.pinColorProps);
  if (pinProps.length === 0) return;

  warnings.push(
    `Legacy labels.icon visibility "off" on ${rule} was not mapped to label.visible (text labels stay visible). Pin-only hiding is limited in the Google schema.`,
  );
}

function applyStylerToTarget(target, styler, style, warnings, capabilities, context) {
  const section = getOrCreateSection(style, target.section);
  const rule = `${context.featureType ?? "all"}/${context.elementType ?? "all"}`;

  applyPinIconVisibility(section, styler, capabilities, target, warnings, rule);

  for (const key of Object.keys(styler)) {
    if (LEGACY_ADJUSTMENT_STYLERS.has(key)) {
      warnings.push(
        `Skipped legacy styler "${key}" on ${rule}; use explicit colors/opacities in the Google stylesheet schema.`,
      );
    }
  }

  if ("color" in styler && target.colorProps?.length) {
    const color = normalizeColor(String(styler.color));
    if (!color) {
      warnings.push(`Invalid color "${styler.color}" on ${rule}.`);
    } else {
      const colorProps = filterAllowedProps(
        capabilities,
        target.section,
        target.colorProps,
      );
      for (const prop of colorProps) setSectionValue(section, prop, color);
    }
  }

  if ("visibility" in styler && target.pinColorProps) {
    // Handled above; do not map icon visibility to label.visible.
  } else if ("visibility" in styler && target.visibilityProp) {
    const visible = convertVisibility(String(styler.visibility));
    if (visible === undefined) {
      warnings.push(`Unknown visibility "${styler.visibility}" on ${rule}.`);
    } else if (
      filterAllowedProps(capabilities, target.section, [target.visibilityProp]).length === 0
    ) {
      warnings.push(
        `Skipped visibility on ${rule}; "${target.visibilityProp}" is not allowed for ${style.id}.`,
      );
    } else {
      setSectionValue(section, target.visibilityProp, visible);
      if (styler.visibility === "simplified") {
        warnings.push(
          `Mapped visibility "simplified" to visible:true on ${rule}; zoom-based simplification is not expressible in the Google schema.`,
        );
      }
    }
  }

  if ("weight" in styler && target.widthProps?.length) {
    const width = convertStrokeWidth(Number(styler.weight));
    if (width === null) {
      warnings.push(`Invalid weight "${styler.weight}" on ${rule}.`);
    } else {
      const widthProps = filterAllowedProps(
        capabilities,
        target.section,
        target.widthProps,
      );
      for (const prop of widthProps) setSectionValue(section, prop, width);
    }
  }

  // Legacy 0–100 lightness/saturation without a base color cannot be translated faithfully.
  if (
    ("lightness" in styler || "saturation" in styler) &&
    !("color" in styler) &&
    target.opacityProps?.length
  ) {
    warnings.push(
      `Skipped lightness/saturation without color on ${rule}; provide "color" for deterministic output.`,
    );
  }
}

/**
 * @param {unknown} input
 * @param {{ validIds?: Set<string>, capabilities?: Map<string, StyleCapabilities> }} [options]
 * @returns {ConvertResult}
 */
export function convertSnazzyToGoogle(input, options = {}) {
  const warnings = [];
  const rules = Array.isArray(input) ? input : [input];
  /** @type {Map<string, GoogleStyle>} */
  const stylesById = new Map();

  for (const rule of rules) {
    if (!rule || typeof rule !== "object") {
      warnings.push("Skipped invalid rule (not an object).");
      continue;
    }

    const featureType =
      "featureType" in rule && typeof rule.featureType === "string"
        ? rule.featureType
        : undefined;
    const elementType =
      "elementType" in rule && typeof rule.elementType === "string"
        ? rule.elementType
        : undefined;
    const stylers = "stylers" in rule && Array.isArray(rule.stylers) ? rule.stylers : [];

    if (!isKnownFeatureType(featureType)) {
      warnings.push(
        `No Google schema mapping for featureType "${featureType ?? "all"}".`,
      );
      continue;
    }

    const featureIds = resolveFeatureIds(featureType);
    if (featureIds.length === 0) {
      warnings.push(
        `featureType "${featureType ?? "all"}" is not supported in the Google schema.`,
      );
      continue;
    }

    const targets = resolveElementTargets(elementType);

    for (const id of featureIds) {
      if (options.validIds && !options.validIds.has(id)) {
        warnings.push(`Style id "${id}" is not defined in google-schema.json.`);
        continue;
      }

      let style = stylesById.get(id);
      if (!style) {
        style = { id };
        stylesById.set(id, style);
      }

      const capabilities = options.capabilities?.get(id);

      for (const styler of stylers) {
        if (!styler || typeof styler !== "object") continue;
        for (const target of targets) {
          applyStylerToTarget(target, styler, style, warnings, capabilities, {
            featureType,
            elementType,
          });
        }
      }
    }
  }

  const styles = [...stylesById.values()].map((style) => pruneEmptySections(style));

  return { styles, warnings: [...new Set(warnings)] };
}

/**
 * @param {GoogleStyle} style
 * @returns {GoogleStyle}
 */
function pruneEmptySections(style) {
  const output = { id: style.id };
  if (style.geometry && Object.keys(style.geometry).length > 0) {
    output.geometry = style.geometry;
  }
  if (style.label && Object.keys(style.label).length > 0) {
    output.label = style.label;
  }
  return output;
}

/**
 * @param {ConvertResult} result
 * @param {{ variant?: string, backgroundColor?: string, monochrome?: boolean, metadata?: Record<string, unknown> }} [root]
 */
export function buildStylesheet(result, root = {}) {
  return {
    ...root,
    styles: result.styles,
  };
}

/**
 * @param {unknown} stylesheet
 * @returns {string[]}
 */
export function validateStylesheetColors(stylesheet) {
  const errors = [];

  /** @param {unknown} value @param {string} path */
  function walk(value, path) {
    if (typeof value === "string" && path.endsWith("Color")) {
      if (!COLOR_PATTERN.test(value)) {
        errors.push(`${path} must match #RRGGBB, got "${value}".`);
      }
      return;
    }
    if (!value || typeof value !== "object") return;
    if (Array.isArray(value)) {
      value.forEach((item, index) => walk(item, `${path}[${index}]`));
      return;
    }
    for (const [key, child] of Object.entries(value)) {
      walk(child, path ? `${path}.${key}` : key);
    }
  }

  walk(stylesheet, "");
  return errors;
}
