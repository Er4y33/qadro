"use client";

import { useEffect, useRef } from "react";

/**
 * Geri alınamayan işlemlerden önce açılan onay penceresi.
 * Tarayıcının confirm() kutusu yerine kullanılır: oradaki düğmeler hep "Tamam / İptal" yazar, "Maçı iptal et" sorusunda
 * "İptal"in ne yapacağı belirsiz kalır. Burada düğme, yapacağı işin adını taşır.
 * ReportDialog gibi yerleşik <dialog> kullanır: odak yönetimi ve Esc ile vazgeçme hazır gelir.
 */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  description: string;
  /** Onay düğmesinde yazan iş, ör. "Maçı İptal Et" */
  confirmLabel: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="confirm-title"
      aria-describedby="confirm-description"
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-3xl border border-line bg-surface p-0 text-fg backdrop:bg-black/70"
    >
      <div className="p-6 text-center">
        <h2 id="confirm-title" className="text-lg font-bold">
          {title}
        </h2>
        <p id="confirm-description" className="mt-2 text-sm text-muted">
          {description}
        </p>
        <div className="mt-6 flex gap-3">
          {/* Pencere açılınca odak güvenli seçenektedir; Enter'a basmak işlemi başlatmaz */}
          <button type="button" autoFocus onClick={onClose} className="flex-1 rounded-xl border border-line py-3 text-sm font-semibold">
            Vazgeç
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onConfirm();
            }}
            className="flex-1 rounded-xl bg-danger py-3 text-sm font-semibold text-white"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}
