import { prisma } from "../lib/prisma.js";
import { ai } from "./ai/index.js";

// Hours allowed to reply, by priority. Unscored leads get the LOW deadline
const REPLY_HOURS = { HIGH: 2, MEDIUM: 24, LOW: 72 };

export async function createFollowUp(leadId: string, message: string) {
  const lead = await prisma.lead.findUniqueOrThrow({
    where: { id: leadId },
    include: {
      assignments: {
        where: { isPrimary: true, endedAt: null },
        include: { user: true },
      },
    },
  });

  const rep = lead.assignments[0]?.user;
  const hours = REPLY_HOURS[lead.priority ?? "LOW"];

  // Saved before drafting, so the deadline exists even if the AI fails
  const activity = await prisma.activity.create({
    data: {
      leadId,
      createdById: lead.createdById,
      assignedToId: rep?.id ?? null,
      type: "FOLLOW_UP",
      title: `Reply to ${lead.firstName} ${lead.lastName}`,
      dueAt: new Date(lead.createdAt.getTime() + hours * 60 * 60 * 1000),
    },
  });

  const description = await ai.draftReply({
    customerName: lead.firstName,
    repName: rep?.name ?? "our team",
    message,
  });

  await prisma.activity.update({
    where: { id: activity.id },
    data: { description },
  });
}
