-- CreateTable
CREATE TABLE "Payment" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "accountId" INTEGER NOT NULL,
    "code" TEXT NOT NULL,
    "tool" TEXT NOT NULL,
    "owner" TEXT NOT NULL,
    "employeeId" INTEGER,
    "cents" INTEGER NOT NULL,
    "paidOn" TEXT NOT NULL,
    "cycle" TEXT NOT NULL
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Employee" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'employee',
    "employment" TEXT NOT NULL DEFAULT '在职',
    "passwordHash" TEXT
);
INSERT INTO "new_Employee" ("email", "id", "name", "passwordHash", "role") SELECT "email", "id", "name", "passwordHash", "role" FROM "Employee";
DROP TABLE "Employee";
ALTER TABLE "new_Employee" RENAME TO "Employee";
CREATE UNIQUE INDEX "Employee_email_key" ON "Employee"("email");
CREATE TABLE "new_AiAccount" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "code" TEXT,
    "feeCents" INTEGER NOT NULL DEFAULT 0,
    "due" TEXT NOT NULL DEFAULT '',
    "provider" TEXT NOT NULL DEFAULT '',
    "device" TEXT NOT NULL DEFAULT '',
    "platform" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "employeeId" INTEGER,
    CONSTRAINT "AiAccount_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_AiAccount" ("employeeId", "id", "label", "platform") SELECT "employeeId", "id", "label", "platform" FROM "AiAccount";
DROP TABLE "AiAccount";
ALTER TABLE "new_AiAccount" RENAME TO "AiAccount";
CREATE UNIQUE INDEX "AiAccount_code_key" ON "AiAccount"("code");
CREATE TABLE "new_Handoff" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "kind" TEXT NOT NULL DEFAULT 'general',
    "title" TEXT NOT NULL,
    "account" TEXT NOT NULL,
    "employeeId" INTEGER NOT NULL,
    "state" TEXT NOT NULL DEFAULT '待处理',
    "result" TEXT NOT NULL DEFAULT '',
    "review" TEXT NOT NULL DEFAULT '',
    "version" INTEGER NOT NULL DEFAULT 0,
    "created" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdBy" TEXT NOT NULL,
    "reviewedBy" TEXT NOT NULL DEFAULT '',
    CONSTRAINT "Handoff_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Handoff" ("account", "created", "createdBy", "employeeId", "id", "result", "review", "reviewedBy", "state", "title", "version") SELECT "account", "created", "createdBy", "employeeId", "id", "result", "review", "reviewedBy", "state", "title", "version" FROM "Handoff";
DROP TABLE "Handoff";
ALTER TABLE "new_Handoff" RENAME TO "Handoff";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "Payment_paidOn_idx" ON "Payment"("paidOn");

-- CreateIndex
CREATE UNIQUE INDEX "Payment_accountId_cycle_key" ON "Payment"("accountId", "cycle");

