import { problems } from "../problems.js";
import { prisma, syncProblems } from "../db.js";

await syncProblems(problems);
console.log(`Seeded ${Object.keys(problems).length} problems`);
await prisma.$disconnect();
