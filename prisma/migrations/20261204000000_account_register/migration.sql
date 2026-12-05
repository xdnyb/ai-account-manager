-- CreateTable
CREATE TABLE "DeviceLogin" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "accountId" INTEGER NOT NULL,
    "employeeId" INTEGER,
    "label" TEXT NOT NULL,
    CONSTRAINT "DeviceLogin_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "AiAccount" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "DeviceLogin_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

ALTER TABLE AiAccount ADD COLUMN registrant TEXT NOT NULL DEFAULT '';
ALTER TABLE AiAccount ADD COLUMN payer TEXT NOT NULL DEFAULT '';
ALTER TABLE AiAccount ADD COLUMN billing TEXT NOT NULL DEFAULT 'active';
ALTER TABLE AiAccount ADD COLUMN reviewKey TEXT NOT NULL DEFAULT '';
-- CreateIndex
CREATE UNIQUE INDEX "DeviceLogin_accountId_employeeId_label_key" ON "DeviceLogin"("accountId", "employeeId", "label");

INSERT INTO DeviceLogin(accountId,employeeId,label) SELECT id,employeeId,trim(device) FROM AiAccount WHERE trim(device)<>'';

ALTER TABLE Employee ADD COLUMN departedOn TEXT NOT NULL DEFAULT '';
ALTER TABLE AiAccount ADD COLUMN returnedFromId INTEGER;
ALTER TABLE AiAccount ADD COLUMN departurePayment TEXT NOT NULL DEFAULT '';
UPDATE AiAccount SET device='' WHERE device<>'';
