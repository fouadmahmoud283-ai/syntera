/*
  Warnings:

  - You are about to drop the column `sandboxURL` on the `Fragment` table. All the data in the column will be lost.
  - Added the required column `url` to the `Fragment` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "public"."Fragment" DROP COLUMN "sandboxURL",
ADD COLUMN     "summary" TEXT,
ADD COLUMN     "url" TEXT NOT NULL;
