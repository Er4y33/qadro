import Link from "next/link";
import { Clock, MapPin, UserCheck } from "lucide-react";
import type { Match } from "@/lib/types";
import { ProgressBar, cn } from "./ui";

export function MatchCard({ match }: { match: Match }) {
  const missing = match.capacity - match.joined;
  const urgent = match.tag === "acil";

  return (
    <Link
      href={`/mac/${match.id}`}
      className={cn(
        "block rounded-2xl border bg-surface p-4 transition hover:-translate-y-0.5",
        urgent ? "border-warning/30" : "border-success/40",
      )}
    >
      <span
        className={cn(
          "inline-block rounded-md px-2 py-0.5 text-[11px] font-semibold",
          match.started ? "bg-info/15 text-info" : urgent ? "bg-warning/15 text-warning" : "bg-success/15 text-success",
        )}
      >
        {match.started ? "Başladı" : urgent ? "Acil" : "Yeni"}
      </span>
      {match.requiresApproval && (
        <span className="ml-2 inline-flex items-center gap-1 rounded-md bg-info/15 px-2 py-0.5 text-[11px] font-semibold text-info">
          <UserCheck size={12} /> Onaylı katılım
        </span>
      )}

      <h3 className="mt-2 font-bold">
        {match.title} ({match.format})
      </h3>

      <div className="mt-2 space-y-1 text-xs text-muted">
        <p className="flex items-center gap-1.5">
          <MapPin size={13} /> {match.venue}
        </p>
        <p className="flex items-center gap-1.5 font-medium text-fg">
          <Clock size={13} className="text-muted" /> {match.dayLabel}, {match.time}
        </p>
      </div>

      <div className="mt-4 mb-2 flex items-center justify-between text-xs font-semibold">
        <span>
          {match.joined} / {match.capacity} Oyuncu
        </span>
        {missing > 0 && !match.started && <span className="text-danger">{missing} Eksik</span>}
      </div>
      <ProgressBar value={match.joined} max={match.capacity} tone={urgent ? "warning" : "primary"} />
    </Link>
  );
}
