-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Employee" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "email" TEXT,
    "inviteDigest" TEXT,
    "inviteExpires" DATETIME,
    "role" TEXT NOT NULL DEFAULT 'employee',
    "employment" TEXT NOT NULL DEFAULT '在职',
    "passwordHash" TEXT
);
INSERT INTO "new_Employee" ("email", "employment", "id", "name", "passwordHash", "role") SELECT "email", "employment", "id", "name", "passwordHash", "role" FROM "Employee";
DROP TABLE "Employee";
ALTER TABLE "new_Employee" RENAME TO "Employee";
CREATE UNIQUE INDEX "Employee_email_key" ON "Employee"("email");
CREATE UNIQUE INDEX "Employee_inviteDigest_key" ON "Employee"("inviteDigest");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

