import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { processEnquiry } from "../services/extraction.service.js";
import { createEnquirySchema } from "../validators/enquiry.validator.js";

const router = Router();

// Public: a prospect has no account, so there is no authenticate here
router.post("/", async (req, res) => {
  try {
    const validation = createEnquirySchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        status: "error",
        message: "Invalid enquiry",
        errors: validation.error.issues,
      });
    }

    const { message, ...contact } = validation.data;

    // The system user that "owns" public leads; created on first use
    const intakeUser = await prisma.user.upsert({
      where: { email: "intake@oasis-meridian.local" },
      update: {},
      create: {
        name: "Website intake",
        email: "intake@oasis-meridian.local",
        passwordHash: "login-disabled",
        isActive: false,
      },
    });

    // One nested write: the lead and enquiry are saved together or not at all
    const lead = await prisma.lead.create({
      data: {
        ...contact,
        source: "WEBSITE",
        createdById: intakeUser.id,
        enquiries: { create: { message } },
      },
      include: { enquiries: true },
    });

    // Not awaited: the visitor gets a reply without waiting for the AI
    void processEnquiry(lead.enquiries[0]!.id);

    return res.status(201).json({
      status: "success",
      message: "Thank you. We have received your enquiry.",
    });
  } catch (error) {
    console.error("Failed to save enquiry:", error);

    return res.status(500).json({
      status: "error",
      message: "Failed to submit enquiry",
    });
  }
});

export default router;