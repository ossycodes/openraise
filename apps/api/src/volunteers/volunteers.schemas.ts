import { z } from 'zod';

export const opportunityInputSchema = z
  .object({
    role: z.string().trim().min(2).max(120),
    description: z.string().trim().max(2000).default(''),
    date: z.iso.date(),
    location: z.string().trim().min(2).max(100),
    slots: z.coerce.number().int().min(1).max(1000),
  })
  .strict();
export type OpportunityInput = z.infer<typeof opportunityInputSchema>;

export const opportunityStatusSchema = z
  .object({ status: z.enum(['OPEN', 'CLOSED']) })
  .strict();

export const signupInputSchema = z
  .object({
    name: z.string().trim().min(2).max(100),
    email: z.string().trim().toLowerCase().email().max(254),
    phone: z
      .string()
      .trim()
      .max(30)
      .transform((value) => value || null)
      .optional(),
    message: z.string().trim().max(1000).default(''),
    consent: z.literal(true),
  })
  .strict();
export type SignupInput = z.infer<typeof signupInputSchema>;
