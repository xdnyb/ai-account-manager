ALTER TABLE "ToolRequest" ADD COLUMN "kind" TEXT NOT NULL DEFAULT 'account';
ALTER TABLE "ToolRequest" ADD COLUMN "state" TEXT NOT NULL DEFAULT '待处理';
ALTER TABLE "ToolRequest" ADD COLUMN "outcome" TEXT NOT NULL DEFAULT '';
ALTER TABLE "ToolRequest" ADD COLUMN "deviceTag" TEXT;
CREATE UNIQUE INDEX "ToolRequest_deviceTag_key" ON "ToolRequest"("deviceTag");
