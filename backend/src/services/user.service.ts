import { hash } from "bcryptjs";
import { prisma } from "../lib/prisma.js";

export async function createSalesRep(
  name: string,
  email: string,
  password: string
) {
  const passwordHash = await hash(password, 12);

  const user = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      role: "SALES_REP",
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      createdAt: true,
    },
  });

  return user;
}