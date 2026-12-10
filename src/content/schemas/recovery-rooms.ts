import { z } from "zod";

export const recoveryRoomSchema = z.object({
  slug: z.string(),
  forWhen: z.string(),
  stage: z.number().int().min(1).max(6),
  name: z.string(),
  blurb: z.string(),
  color: z.string(),
});

export const recoveryRoomsSchema = z.array(recoveryRoomSchema);
