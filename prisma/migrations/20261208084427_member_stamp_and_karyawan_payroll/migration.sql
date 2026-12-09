-- AlterTable
ALTER TABLE "admins" ADD COLUMN     "role" TEXT NOT NULL DEFAULT 'admin';

-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "assigned_admin_id" TEXT,
ADD COLUMN     "assigned_at" TIMESTAMP(3),
ADD COLUMN     "free_stamps_used" INTEGER NOT NULL DEFAULT 0;

-- CreateIndex
CREATE INDEX "orders_assigned_admin_id_idx" ON "orders"("assigned_admin_id");

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_assigned_admin_id_fkey" FOREIGN KEY ("assigned_admin_id") REFERENCES "admins"("id") ON DELETE SET NULL ON UPDATE CASCADE;
