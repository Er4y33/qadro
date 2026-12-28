"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import type { RewardSummary } from "@/lib/rewards";
import { BadgeUnlocked } from "./BadgeUnlocked";
import { LevelUpDialog } from "./LevelUpDialog";
import { XpToast } from "./XpToast";

/** S.O.S ve değerlendirme API'lerinin 201 yanıtındaki ödül alanları (src/lib/rewards.ts) */
export type Reward = RewardSummary & { xp: number };

type Step = { kind: "xp" } | { kind: "level" } | { kind: "badge"; badge: Reward["newBadges"][number] };

/** Gösterim sırası: önce XP, seviye atlandıysa seviye, sonra yeni rozetler. Kazanılmayan adım atlanır. */
export function rewardSteps(reward: Reward): Step[] {
  return [
    ...(reward.xp > 0 ? [{ kind: "xp" } as const] : []),
    ...(reward.levelUp ? [{ kind: "level" } as const] : []),
    ...reward.newBadges.map((badge) => ({ kind: "badge", badge }) as const),
  ];
}

/** Arkasından pencere açılacaksa XP bildirimi daha kısa kalır */
const SHORT_TOAST_MS = 1600;

/**
 * İşlem → puan → rozet geri bildirimi. Adımlar aynı anda değil sırayla gösterilir: açılan pencere sayfayı
 * kararttığı için XP bildirimi altında kalırdı.
 * Doğrudan body'ye çizilir; içinde bulunduğu listenin ya da kartın düzenini etkilemez.
 */
export function RewardFeedback({ reward, reason }: { reward: Reward; reason: string }) {
  const [index, setIndex] = useState(0);
  const steps = rewardSteps(reward);
  const step = steps[index];
  if (!step) return null;
  const next = () => setIndex((i) => i + 1);

  return createPortal(
    step.kind === "xp" ? (
      <XpToast amount={reward.xp} reason={reason} onClose={next} duration={steps.length > 1 ? SHORT_TOAST_MS : undefined} />
    ) : step.kind === "level" ? (
      <LevelUpDialog open totalXp={reward.totalXp} onClose={next} />
    ) : (
      <BadgeUnlocked key={step.badge.id} open badge={step.badge} onClose={next} />
    ),
    document.body,
  );
}
