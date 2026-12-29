const DAY = 24 * 60 * 60 * 1000;

interface FollowUp {
  status: string;
  dueAt: Date | null;
  lead: { priority: string | null };
}

// Worked out from the deadline when read, so nothing has to be stored
export function followUpState({ status, dueAt, lead }: FollowUp) {
  const lateBy = status === "PENDING" && dueAt ? Date.now() - dueAt.getTime() : 0;
  const isOverdue = lateBy > 0;

  // HIGH leads go to the manager at once, others after a full day late
  const isEscalated = isOverdue && (lead.priority === "HIGH" || lateBy >= DAY);

  return { isOverdue, isEscalated };
}
