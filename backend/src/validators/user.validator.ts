import { z } from "zod";

export const createUserSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters"),
  email: z.email().trim().toLowerCase(),
  password: z.string().min(12, "Password must be at least 12 characters"),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;