import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { authorize } from "../middleware/authorize.middleware.js";
import { followUpState } from "../services/escalation.service.js";

const router = Router();
router.use(authenticate);

const updateSchema = z.object({
  description: z.string().trim().min(1).max(2000).optional(),
  status: z.enum(["COMPLETED", "CANCELLED"]).optional(),
});

// Admins see every follow-up; a sales rep sees only their own
const visibleTo = (user: { id: string; role: string }) =>
  user.role === "ADMIN" ? {} : { assignedToId: user.id };

router.get("/", async (req, res) => {
  const activities = await prisma.activity.findMany({
    where: { type: "FOLLOW_UP", ...visibleTo(req.user!) },
    include: {
      lead: { select: { firstName: true, lastName: true, phone: true, priority: true } },
      assignedTo: { select: { name: true } },
    },
    orderBy: { dueAt: "asc" },
  });

  // Overdue is worked out when read, so no scheduled job is needed
  res.json({
    status: "success",
    data: activities.map((a) => ({
      ...a,
      ...followUpState(a),
    })),
  });
});

// Manager's view: what is being neglected and what it is worth
router.get("/summary", authorize("ADMIN"), async (_req, res) => {
  const pending = await prisma.activity.findMany({
    where: { type: "FOLLOW_UP", status: "PENDING" },
    include: { lead: true },
  });

  const overdue = pending.filter((a) => followUpState(a).isOverdue);
  // A map keyed by lead id, so each lead is counted once
  const leads = [...new Map(overdue.map((a) => [a.leadId, a.lead])).values()];

  // Yearly rent and purchase price are different money, so keep them apart
  const total = (isSale: boolean) =>
    leads
      .filter((l) => (l.transactionType === "SALE") === isSale)
      .reduce((sum, l) => sum + Number(l.budgetMax ?? l.budgetMin ?? 0), 0);

  res.json({
    status: "success",
    data: {
      pending: pending.length,
      overdue: overdue.length,
      escalated: overdue.filter((a) => followUpState(a).isEscalated).length,
      rentAtRisk: total(false),
      saleAtRisk: total(true),
    },
  });
});

// Demo only: moves deadlines back so that a day appears to have passed
router.post("/skip-day", authorize("ADMIN"), async (_req, res) => {
  if (process.env.DEMO_MODE !== "true") {
    return res.status(403).json({ status: "error", message: "Demo mode is off" });
  }

  const moved = await prisma.$executeRaw`
    UPDATE "Activity" SET "dueAt" = "dueAt" - INTERVAL '24 hours'
    WHERE "type" = 'FOLLOW_UP' AND "status" = 'PENDING'`;

  res.json({ status: "success", data: { moved } });
});

router.patch("/:id", async (req, res) => {
  const validation = updateSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({ status: "error", errors: validation.error.issues });
  }

  const { description, status } = validation.data;

  const activity = await prisma.activity.findFirst({
    where: { id: String(req.params.id), type: "FOLLOW_UP", ...visibleTo(req.user!) },
  });

  if (!activity) {
    return res.status(404).json({ status: "error", message: "Follow-up not found" });
  }

  const data = await prisma.activity.update({
    where: { id: activity.id },
    data: {
      ...(description && { description }),
      ...(status && { status }),
      ...(status === "COMPLETED" && { completedAt: new Date() }),
    },
  });

  res.json({ status: "success", data });
});

export default router;
