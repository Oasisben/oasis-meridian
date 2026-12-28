import { prisma } from "../lib/prisma.js";

// Made-up reps for the demo. They cannot log in
const reps = [
  { name: "Aisha Musa", email: "aisha@example.com", coverageAreas: ["Gwarinpa", "Kubwa"], propertyTypes: ["RESIDENTIAL" as const] },
  { name: "Emeka Obi", email: "emeka@example.com", coverageAreas: ["Jabi", "Wuse"], propertyTypes: ["RESIDENTIAL" as const, "COMMERCIAL" as const] },
  { name: "Tunde Bakare", email: "tunde@example.com", coverageAreas: ["Maitama", "Asokoro", "Lugbe"], propertyTypes: ["RESIDENTIAL" as const, "LAND" as const] },
];

for (const rep of reps) {
  await prisma.user.upsert({
    where: { email: rep.email },
    update: rep,
    create: { ...rep, passwordHash: "login-disabled" },
  });
}

// Keep the earlier test account from receiving demo leads
await prisma.user.updateMany({
  where: { email: "rep@example.com" },
  data: { isActive: false },
});

console.log(`Seeded ${reps.length} sales reps`);
await prisma.$disconnect();
