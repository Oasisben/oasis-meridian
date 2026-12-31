
import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { followUpState } from "../services/escalation.service.js";
import { createLeadSchema } from "../validators/lead.validator.js";
import { authenticate } from "../middleware/auth.middleware.js";

const router = Router();

// Get all leads
router.get("/", authenticate, async (req, res) => {
  try {
    const user = req.user!;

    const leads = await prisma.lead.findMany({
      // Admins see every lead; a sales rep sees only the ones assigned to them
      where:
        user.role === "ADMIN"
          ? {}
          : { assignments: { some: { userId: user.id, endedAt: null } } },
      include: {
        assignments: {
          where: { isPrimary: true, endedAt: null },
          select: { user: { select: { name: true } } },
        },
        enquiries: { orderBy: { createdAt: "desc" }, take: 1, select: { message: true } },
        activities: {
          where: { type: "FOLLOW_UP", status: "PENDING" },
          orderBy: { dueAt: "asc" },
          take: 1,
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const data = leads.map(({ assignments, activities, enquiries, ...lead }) => {
      const next = activities[0];

      return {
        ...lead,
        repName: assignments[0]?.user.name ?? null,
        dueAt: next?.dueAt ?? null,
        message: enquiries[0]?.message ?? null,
        followUpId: next?.id ?? null,
        reply: next?.description ?? null,
        ...(next
          ? followUpState({ ...next, lead })
          : { isOverdue: false, isEscalated: false }),
      };
    });

    return res.status(200).json({
      status: "success",
      results: data.length,
      data,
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
