import { prisma } from "../lib/prisma.js";

// Chooses a rep for a lead by rule and records why
export async function assignLead(leadId: string) {
  const lead = await prisma.lead.findUniqueOrThrow({
    where: { id: leadId },
    include: { assignments: { where: { isPrimary: true, endedAt: null } } },
  });

  // Never replace an existing owner
  if (lead.assignments.length > 0) return;

  const reps = await prisma.user.findMany({
    where: { role: "SALES_REP", isActive: true },
    include: {
      leadAssignments: {
        where: {
          isPrimary: true,
          endedAt: null,
          lead: { status: { notIn: ["CONVERTED", "LOST"] } },
        },
      },
    },
  });

  const location = lead.preferredLocation?.toLowerCase() ?? "";

  const ranked = reps
    .map((rep) => {
      const area = rep.coverageAreas.find((a) => location.includes(a.toLowerCase()));
      const type =
        lead.propertyType !== null && rep.propertyTypes.includes(lead.propertyType);

      return {
        rep,
        area,
        type,
        matches: Number(Boolean(area)) + Number(type),
        openLeads: rep.leadAssignments.length,
      };
    })
    // Most matches first, then the least busy
    .sort((a, b) => b.matches - a.matches || a.openLeads - b.openLeads);

  const best = ranked[0];
  if (!best) {
    console.warn(`No active sales rep for lead ${leadId}`);
    return;
  }

  const covers = [
    best.area && `covers ${best.area}`,
    best.type && `handles ${lead.propertyType!.toLowerCase()} property`,
  ].filter(Boolean);

  const reason = covers.length
    ? `${best.rep.name} ${covers.join(" and ")}`
    : `No coverage match, so ${best.rep.name} was chosen as the least busy`;

  await prisma.leadAssignment.create({
    data: {
      leadId,
      userId: best.rep.id,
      assignedById: lead.createdById,
      isPrimary: true,
      reason,
    },
  });
}
