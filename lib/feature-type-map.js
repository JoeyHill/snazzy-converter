/**
 * Legacy Snazzy Maps / JSON style `featureType` → Google Platform stylesheet `id`.
 * @see https://developers.google.com/maps/documentation/javascript/cloud-customization/update-old2-leg
 */

/** @type {Record<string, string | string[] | null>} */
export const FEATURE_TYPE_MAP = {
  all: ["infrastructure", "natural", "pointOfInterest", "political"],

  administrative: "political",
  "administrative.country": "political.countryOrRegion",
  "administrative.land_parcel": "political.landParcel",
  "administrative.locality": "political.city",
  "administrative.neighborhood": "political.neighborhood",
  "administrative.province": "political.stateOrProvince",

  landscape: "natural.land",
  "landscape.man_made": "infrastructure",
  "landscape.natural": "natural.land",
  "landscape.natural.landcover": "natural.land.landCover",
  "landscape.natural.terrain": null,

  poi: "pointOfInterest",
  "poi.attraction": "pointOfInterest.entertainment",
  "poi.business": "pointOfInterest.retail",
  "poi.government": "pointOfInterest.other.government",
  "poi.medical": "pointOfInterest.emergency",
  "poi.park": "pointOfInterest.recreation.park",
  "poi.place_of_worship": "pointOfInterest.other.placeOfWorship",
  "poi.school": "pointOfInterest.other.school",
  "poi.sports_complex": "pointOfInterest.recreation.sportsComplex",

  road: "infrastructure.roadNetwork",
  "road.arterial": "infrastructure.roadNetwork.road.arterial",
  "road.highway": "infrastructure.roadNetwork.road.highway",
  "road.local": "infrastructure.roadNetwork.road.local",

  transit: "infrastructure.transitStation",
  "transit.line": "infrastructure.railwayTrack",
  "transit.station": "infrastructure.transitStation",
  "transit.station.airport": "pointOfInterest.transit.airport",
  "transit.station.bus": "infrastructure.transitStation.busStation",
  "transit.station.rail": "infrastructure.transitStation.railStation",

  water: "natural.water",
};

/**
 * @param {string | undefined} featureType
 * @returns {string[]}
 */
export function resolveFeatureIds(featureType) {
  const key = (featureType ?? "all").trim().toLowerCase();
  const mapped = FEATURE_TYPE_MAP[key];

  if (mapped === null) return [];
  if (mapped === undefined) return [];
  if (Array.isArray(mapped)) return mapped;
  return [mapped];
}

/**
 * @param {string | undefined} featureType
 * @returns {boolean}
 */
export function isKnownFeatureType(featureType) {
  const key = (featureType ?? "all").trim().toLowerCase();
  return Object.prototype.hasOwnProperty.call(FEATURE_TYPE_MAP, key);
}
