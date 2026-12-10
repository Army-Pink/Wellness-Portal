import calmMediaData from "./en/calm-media.json";
import { calmMediaListSchema } from "./schemas/calm-media";

export const calmMedia = calmMediaListSchema.parse(calmMediaData);
