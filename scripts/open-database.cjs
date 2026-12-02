// Opening the configured SQLite database creates its file before migrations run.
const { PrismaClient } = require("@prisma/client");

async function openDatabase() {
  const client = new PrismaClient();
  try {
    await client.$connect();
  } finally {
    await client.$disconnect();
  }
}

openDatabase().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
