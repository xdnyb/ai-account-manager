CREATE TABLE "Employee" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'employee'
);

CREATE UNIQUE INDEX "Employee_email_key" ON "Employee"("email");

CREATE TABLE "AiAccount" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "platform" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "employeeId" INTEGER,
    CONSTRAINT "AiAccount_employeeId_fkey" FOREIGN KEY ("employeeId")
        REFERENCES "Employee" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
