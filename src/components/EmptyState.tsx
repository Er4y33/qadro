import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { cn } from "./ui";

/** Düğme ya bir sayfaya götürür (href) ya da bulunduğu ekranda bir iş yapar (onClick) */
type EmptyStateAction = { label: string; href: string } | { label: string; onClick: () => void };

const actionClass =
  "mt-4 inline-flex rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-on-primary outline-offset-2 focus-visible:outline-2 focus-visible:outline-primary";

/**
 * Liste boşken gösterilen kutu: ikon, başlık, kısa açıklama ve isteğe bağlı düğme.
 * Amaç: kullanıcı boş ekranda kalmasın, sıradaki adımı görsün (docs/rakip-analizi.md, "Boş ekran sorunu").
 *
 * Örnek: <EmptyState icon={CalendarX} title="Henüz oynanmış maçın yok" action={{ label: "Maç Bul", href: "/" }} />
 *
 * Kendi durumu (state) yoktur; hem sunucu hem istemci bileşenlerinde kullanılabilir.
 * onClick yalnızca istemci bileşenlerinden verilebilir.
 */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: EmptyStateAction;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center rounded-2xl border border-dashed border-line p-6 text-center", className)}>
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
        <Icon size={22} aria-hidden />
      </span>
      <p className="mt-3 font-semibold">{title}</p>
      {description && <p className="mt-1 max-w-xs text-sm text-muted">{description}</p>}
      {action &&
        ("href" in action ? (
          <Link href={action.href} className={actionClass}>
            {action.label}
          </Link>
        ) : (
          <button type="button" onClick={action.onClick} className={actionClass}>
            {action.label}
          </button>
        ))}
    </div>
  );
}
