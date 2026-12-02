import { z } from "zod";

export const calmMediaSchema = z.object({
  id: z.string(),
  kind: z.enum(["Breathing", "Grounding", "Video", "Guided audio"]),
  title: z.string(),
  length: z.string(),
});

export const calmMediaListSchema = z.array(calmMediaSchema);
