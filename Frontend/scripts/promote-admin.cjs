const path = require("node:path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env.local") });

const { PrismaClient } = require("@prisma/client");

async function main() {
  const email = process.argv[2]?.trim().toLowerCase();
  if (!email) throw new Error("Usage: npm run db:promote-admin -- user@example.com");
  const prisma = new PrismaClient();
  try {
    await prisma.user.update({
      where: { email },
      data: { user_role_id: 2, role_name: "admin" },
    });
    console.log("Administrator role granted.");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error("Could not grant administrator role:", error);
  process.exitCode = 1;
});
