/** Presence (never values) of map keys, for the integration health report. */
export const mapsKey = {
  get browser() { return !!process.env.NEXT_PUBLIC_MAPS_KEY; },
  get server() { return !!process.env.GOOGLE_MAPS_SERVER_KEY; },
  get mapId() { return !!process.env.NEXT_PUBLIC_MAPS_MAP_ID; },
};
