import { prisma } from "../lib/prisma.js";

// Permanently deletes ALL leads and their history. Users are kept
if (process.env.DEMO_MODE !== "true" || !process.argv.includes("--yes")) {
  console.log("Nothing deleted. Needs DEMO_MODE=true and the --yes flag.");
} else {
  // Records that point at a lead go first, the leads last, all or nothing
  const results = await prisma.$transaction([
    prisma.activity.deleteMany(),
    prisma.leadNote.deleteMany(),
    prisma.leadStatusHistory.deleteMany(),
    prisma.leadAssignment.deleteMany(),
    prisma.enquiry.deleteMany(),
    prisma.lead.deleteMany(),
  ]);

  console.log(`Deleted ${results.at(-1)!.count} leads`);
}

await prisma.$disconnect();
