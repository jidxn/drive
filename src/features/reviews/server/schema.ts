import { z } from "zod";

export const submitReviewSchema = z.object({
  productId: z.string().uuid(),
  rating: z.coerce.number().int().min(1, "Pick a rating from 1 to 5").max(5),
  title: z
    .string()
    .trim()
    .max(120)
    .optional()
    .transform((v) => v || null),
  body: z.string().trim().min(5, "Write at least a few words about this part").max(2000),
});

export type SubmitReviewInput = z.input<typeof submitReviewSchema>;
