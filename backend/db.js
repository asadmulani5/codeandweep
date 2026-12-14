import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "./generated/prisma/client.ts";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
export const prisma = new PrismaClient({ adapter });

// Keep the Problem table in step with problems.js (the source of truth).
export async function syncProblems(problems) {
  for (const [id, { title, difficulty, description }] of Object.entries(problems)) {
    await prisma.problem.upsert({
      where: { id },
      create: { id, title, difficulty, description },
      update: { title, difficulty, description },
    });
  }
}
