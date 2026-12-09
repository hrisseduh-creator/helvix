-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "payout_id" TEXT;

-- CreateTable
CREATE TABLE "karyawan_payouts" (
    "id" TEXT NOT NULL,
    "slip_no" TEXT NOT NULL,
    "employee_id" TEXT NOT NULL,
    "item_count" INTEGER NOT NULL,
    "rate_per_item" INTEGER NOT NULL DEFAULT 15000,
    "total_amount" INTEGER NOT NULL,
    "period_label" TEXT NOT NULL,
    "paid_by_name" TEXT NOT NULL,
    "notes" TEXT,
    "paid_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "karyawan_payouts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "karyawan_payouts_slip_no_key" ON "karyawan_payouts"("slip_no");

-- CreateIndex
CREATE INDEX "karyawan_payouts_employee_id_paid_at_idx" ON "karyawan_payouts"("employee_id", "paid_at");

-- CreateIndex
CREATE INDEX "orders_payout_id_idx" ON "orders"("payout_id");

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_payout_id_fkey" FOREIGN KEY ("payout_id") REFERENCES "karyawan_payouts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "karyawan_payouts" ADD CONSTRAINT "karyawan_payouts_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "admins"("id") ON DELETE CASCADE ON UPDATE CASCADE;
