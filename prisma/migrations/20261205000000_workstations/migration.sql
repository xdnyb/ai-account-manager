CREATE TABLE "Workstation" ("device" TEXT NOT NULL PRIMARY KEY, "seat" INTEGER NOT NULL);
CREATE UNIQUE INDEX "Workstation_seat_key" ON "Workstation"("seat");
