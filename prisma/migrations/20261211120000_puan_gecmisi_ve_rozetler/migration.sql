-- Hafta 11: oyunlaştırma verisinin veritabanına taşınması için tablolar.
-- xp_transactions: kazanılan her XP bir satır (puan geçmişi). Toplam, haftalık ve sezonluk sıralama buradan hesaplanır.
-- badges: rozet tanımları (yönetici panelinden düzenlenecek). user_badges: kazanılan rozetler.
-- players.role: oyuncu / yönetici rolü.
-- Bu migration'ı `prisma migrate diff` üretti; CHECK kısıtları ve RLS elle eklendi (Prisma şemada gösteremez).

-- CreateEnum
CREATE TYPE "role" AS ENUM ('PLAYER', 'ADMIN');

-- AlterTable
ALTER TABLE "players" ADD COLUMN     "role" "role" NOT NULL DEFAULT 'PLAYER';

-- CreateTable
CREATE TABLE "xp_transactions" (
    "id" BIGSERIAL NOT NULL,
    "player_id" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "match_id" TEXT,
    "ref_key" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "xp_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "badges" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "icon" TEXT NOT NULL,
    "hexad" TEXT NOT NULL,
    "stat" TEXT NOT NULL,
    "target" INTEGER NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "badges_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_badges" (
    "player_id" TEXT NOT NULL,
    "badge_id" TEXT NOT NULL,
    "earned_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_badges_pkey" PRIMARY KEY ("player_id","badge_id")
);

-- CreateIndex
CREATE INDEX "xp_transactions_player_idx" ON "xp_transactions"("player_id", "created_at");

-- CreateIndex
CREATE INDEX "xp_transactions_created_at_idx" ON "xp_transactions"("created_at");

-- CreateIndex
CREATE UNIQUE INDEX "xp_transactions_once_idx" ON "xp_transactions"("player_id", "action", "ref_key");

-- AddForeignKey
ALTER TABLE "xp_transactions" ADD CONSTRAINT "xp_transactions_player_id_fkey" FOREIGN KEY ("player_id") REFERENCES "players"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "xp_transactions" ADD CONSTRAINT "xp_transactions_match_id_fkey" FOREIGN KEY ("match_id") REFERENCES "matches"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_badges" ADD CONSTRAINT "user_badges_player_id_fkey" FOREIGN KEY ("player_id") REFERENCES "players"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_badges" ADD CONSTRAINT "user_badges_badge_id_fkey" FOREIGN KEY ("badge_id") REFERENCES "badges"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Kurallar (CHECK): XP kaydı sıfır olamaz; rozet hedefi en az 1; geçerli bir istatistiğe bağlı olmalı.
ALTER TABLE "xp_transactions" ADD CONSTRAINT "xp_transactions_amount_check" CHECK ("amount" <> 0);
ALTER TABLE "xp_transactions" ADD CONSTRAINT "xp_transactions_action_check"
  CHECK ("action" IN ('matchAttended', 'onTime', 'ratedOthers', 'sosAnswered', 'mvp', 'adjustment'));
ALTER TABLE "badges" ADD CONSTRAINT "badges_target_check" CHECK ("target" >= 1);
ALTER TABLE "badges" ADD CONSTRAINT "badges_stat_check"
  CHECK ("stat" IN ('matchesPlayed', 'onTimeStreak', 'sosAnswered', 'ratingsGiven', 'matchesOrganized', 'venuesVisited', 'sportsPlayed', 'mvpAwards'));

-- Supabase'in Data API'si üzerinden doğrudan erişimi kapatmak için (diğer tablolarla aynı)
ALTER TABLE "xp_transactions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "badges" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "user_badges" ENABLE ROW LEVEL SECURITY;
