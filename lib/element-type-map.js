/**
 * Legacy `elementType` → Google stylesheet section + property targets.
 * @see https://developers.google.com/maps/documentation/javascript/style-reference
 */

/**
 * @typedef {'geometry' | 'label'} StyleSection
 * @typedef {{
 *   section: StyleSection,
 *   colorProps?: string[],
 *   opacityProps?: string[],
 *   widthProps?: string[],
 *   visibilityProp?: string,
 *   pinColorProps?: string[],
 * }} ElementTarget
 */

/** @type {Record<string, ElementTarget[]>} */
export const ELEMENT_TYPE_TARGETS = {
  all: [
    {
      section: "geometry",
      colorProps: ["fillColor", "strokeColor"],
      opacityProps: ["fillOpacity", "strokeOpacity"],
      widthProps: ["strokeWidth"],
      visibilityProp: "visible",
    },
    {
      section: "label",
      colorProps: ["textFillColor", "textStrokeColor", "pinFillColor"],
      opacityProps: ["textFillOpacity", "textStrokeOpacity"],
      visibilityProp: "visible",
    },
  ],
  geometry: [
    {
      section: "geometry",
      colorProps: ["fillColor", "strokeColor"],
      opacityProps: ["fillOpacity", "strokeOpacity"],
      widthProps: ["strokeWidth"],
      visibilityProp: "visible",
    },
  ],
  "geometry.fill": [
    {
      section: "geometry",
      colorProps: ["fillColor"],
      opacityProps: ["fillOpacity"],
      visibilityProp: "visible",
    },
  ],
  "geometry.stroke": [
    {
      section: "geometry",
      colorProps: ["strokeColor"],
      opacityProps: ["strokeOpacity"],
      widthProps: ["strokeWidth"],
      visibilityProp: "visible",
    },
  ],
  labels: [
    {
      section: "label",
      colorProps: ["textFillColor", "textStrokeColor", "pinFillColor"],
      opacityProps: ["textFillOpacity", "textStrokeOpacity"],
      visibilityProp: "visible",
    },
  ],
  "labels.icon": [
    {
      section: "label",
      pinColorProps: ["pinFillColor", "pinOutlineColor", "pinGlyphColor"],
    },
  ],
  "labels.text": [
    {
      section: "label",
      colorProps: ["textFillColor", "textStrokeColor"],
      opacityProps: ["textFillOpacity", "textStrokeOpacity"],
    },
  ],
  "labels.text.fill": [
    {
      section: "label",
      colorProps: ["textFillColor"],
      opacityProps: ["textFillOpacity"],
    },
  ],
  "labels.text.stroke": [
    {
      section: "label",
      colorProps: ["textStrokeColor"],
      opacityProps: ["textStrokeOpacity"],
    },
  ],
};

/**
 * @param {string | undefined} elementType
 * @returns {ElementTarget[]}
 */
export function resolveElementTargets(elementType) {
  const key = (elementType ?? "all").trim().toLowerCase();
  return ELEMENT_TYPE_TARGETS[key] ?? ELEMENT_TYPE_TARGETS.all;
}
