
import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { createLeadSchema } from "../validators/lead.validator.js";
import { authenticate } from "../middleware/auth.middleware.js";

const router = Router();

// Get all leads
router.get("/", authenticate, async (req, res) => {
  try {
    const leads = await prisma.lead.findMany({
      orderBy: {
        createdAt: "desc",
      },
    });

    return res.status(200).json({
      status: "success",
      results: leads.length,
      data: leads,
    });
  } catch (error) {
    console.error("Failed to fetch leads:", error);

    return res.status(500).json({
      status: "error",
      message: "Failed to retrieve leads",
    });
  }
});

// Create a new lead
router.post("/", authenticate, async (req, res) => {
  try {
    const validation = createLeadSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        status: "error",
        message: "Invalid lead information",
        errors: validation.error.issues,
      });
    }

    const lead = await prisma.lead.create({
      data: {
        ...validation.data,
        createdById: req.user!.id,
      },
    });

    return res.status(201).json({
      status: "success",
      message: "Lead created successfully",
      data: lead,
    });
  } catch (error) {
    console.error("Failed to create lead:", error);

    return res.status(500).json({
      status: "error",
      message: "Failed to create lead",
    });
  }
});

export default router;
