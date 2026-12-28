import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { authenticate } from "../middleware/auth.middleware.js";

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

  const now = new Date();

  // Overdue is worked out when read, so no scheduled job is needed
  res.json({
    status: "success",
    data: activities.map((a) => ({
      ...a,
      isOverdue: a.status === "PENDING" && a.dueAt !== null && a.dueAt < now,
    })),
  });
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
