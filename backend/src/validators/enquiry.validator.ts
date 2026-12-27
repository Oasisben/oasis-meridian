import { z } from "zod";
import { optionalEmail } from "./lead.validator.js";

export const createEnquirySchema = z.object({
  firstName: z.string().trim().min(1, "First name is required").max(50),
  lastName: z.string().trim().min(1, "Last name is required").max(50),
  phone: z.string().trim().min(10, "Enter a valid phone number").max(20),
  email: optionalEmail,
  message: z.string().trim().min(10, "Tell us a bit more").max(2000),
});