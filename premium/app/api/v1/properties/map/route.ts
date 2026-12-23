import { route, json } from "@/lib/http";
import { mapSearch } from "@/lib/mapsearch";
/** GET /api/v1/properties/map — markers within bounds or a drawn polygon, plus a page of cards. */
export const GET = route("public", async ({ q }) => json(await mapSearch(q)));
