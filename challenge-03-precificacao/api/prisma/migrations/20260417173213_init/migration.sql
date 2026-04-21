-- CreateTable
CREATE TABLE "Proposal" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "clientName" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "startDate" DATETIME NOT NULL,
    "endDate" DATETIME NOT NULL,
    "status" TEXT NOT NULL,
    "totalCostCents" INTEGER NOT NULL,
    "totalSellCents" INTEGER NOT NULL,
    "grossMarginPct" REAL NOT NULL,
    "minimumMargin" REAL NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Professional" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "proposalId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "seniority" TEXT NOT NULL,
    "estimatedHours" INTEGER NOT NULL,
    "costCents" INTEGER NOT NULL,
    "sellCents" INTEGER NOT NULL,
    CONSTRAINT "Professional_proposalId_fkey" FOREIGN KEY ("proposalId") REFERENCES "Proposal" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Approval" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "proposalId" TEXT NOT NULL,
    "approverLevel" TEXT NOT NULL,
    "approverName" TEXT NOT NULL,
    "discountApplied" REAL NOT NULL,
    "accumulatedDiscount" REAL NOT NULL,
    "appliedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Approval_proposalId_fkey" FOREIGN KEY ("proposalId") REFERENCES "Proposal" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "Proposal_status_idx" ON "Proposal"("status");

-- CreateIndex
CREATE INDEX "Proposal_clientName_idx" ON "Proposal"("clientName");

-- CreateIndex
CREATE INDEX "Proposal_startDate_endDate_idx" ON "Proposal"("startDate", "endDate");

-- CreateIndex
CREATE INDEX "Proposal_status_clientName_startDate_idx" ON "Proposal"("status", "clientName", "startDate");

-- CreateIndex
CREATE INDEX "Professional_proposalId_idx" ON "Professional"("proposalId");

-- CreateIndex
CREATE INDEX "Approval_proposalId_idx" ON "Approval"("proposalId");
