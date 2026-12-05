const { PrismaClient } = require("@prisma/client");
const { randomBytes, scryptSync } = require("node:crypto");
const fs = require("node:fs");
const db = new PrismaClient();
async function setup() {
  const users = [
    ["admin", "管理员", "admin"],
    ["lin", "林晓", "employee"],
    ["zhou", "周宁", "employee"],
  ];
  for (const [login, name, role] of users) {
    const email = login + "@team.local";
    if (await db.employee.findUnique({ where: { email } })) continue;
    const password = randomBytes(18).toString("base64url"),
      salt = randomBytes(16).toString("hex");
    const passwordHash =
      salt + ":" + scryptSync(password, salt, 64).toString("hex");
    fs.appendFileSync(".local-logins", email + "  " + password + "\n", {
      mode: 0o600,
    });
    await db.employee.create({ data: { email, name, role, passwordHash } });
  }
  for (const [code, platform, label, feeCents, due, owner, device] of [
    [
      "GPT-01",
      "ChatGPT",
      "Team",
      20000,
      "2026-12-15",
      "lin",
      "LT-018 · MacBook Air",
    ],
    [
      "CLD-01",
      "Claude",
      "Pro",
      12000,
      "2026-12-05",
      "zhou",
      "LT-012 · ThinkPad T14",
    ],
    [
      "CDX-01",
      "Codex",
      "Team",
      20000,
      "2026-12-18",
      "lin",
      "LT-018 · MacBook Air",
    ],
    ["GPT-02", "ChatGPT", "Plus", 14000, "2026-12-22", "", ""],
  ]) {
    const person =
      owner &&
      (await db.employee.findUnique({
        where: { email: owner + "@team.local" },
      }));
    await db.aiAccount.upsert({
      where: { code },
      update: {},
      create: {
        code,
        platform,
        label,
        feeCents,
        due,
        employeeId: person ? person.id : null,
        provider: platform === "Claude" ? "Anthropic" : "OpenAI",
        ...(device && person
          ? { logins: { create: { employeeId: person.id, label: device } } }
          : {}),
      },
    });
  }
}
setup()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
