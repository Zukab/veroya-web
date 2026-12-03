"use client";

import { Download } from "lucide-react";
import { type ReactNode, useRef, useState } from "react";
import { buttonClasses } from "@/components/ui/button";
import { MAX_BULK_VOUCHERS } from "@/lib/voucher/file-names";

// Descarga en lote de vouchers: envuelve el listado de reservas, cuyas filas
// confirmadas llevan una casilla name="id". Pide el ZIP con fetch para poder
// mostrar «Generando…» (tarda unos segundos) y los errores.
export function BulkVouchers({ children }: { children: ReactNode }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [count, setCount] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const boxes = () => [...(formRef.current?.querySelectorAll<HTMLInputElement>('input[name="id"]') ?? [])];
  const update = () => setCount(boxes().filter((box) => box.checked).length);

  function toggleAll(checked: boolean) {
    for (const box of boxes()) box.checked = checked;
    update();
  }

  async function download(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const ids = boxes()
      .filter((box) => box.checked)
      .map((box) => box.value);
    if (ids.length === 0 || ids.length > MAX_BULK_VOUCHERS) return;

    setBusy(true);
    setError(null);
    try {
      const search = new URLSearchParams(ids.map((id) => ["id", id]));
      const response = await fetch(`/admin/reservas/vouchers?${search}`);
      if (!response.ok) {
        setError(await response.text());
        return;
      }
      const disposition = response.headers.get("Content-Disposition") ?? "";
      const encoded = /filename\*=UTF-8''([^;]+)/.exec(disposition)?.[1];
      const name = encoded ? decodeURIComponent(encoded) : "vouchers.zip";
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = name;
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      setError("No se pudo descargar. Revisa la conexión e inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  }

  const tooMany = count > MAX_BULK_VOUCHERS;

  return (
    <form ref={formRef} onChange={update} onSubmit={download}>
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-sand-200 bg-white px-4 py-3 text-sm">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            className="size-4 accent-terracotta-600"
            onChange={(event) => toggleAll(event.target.checked)}
          />
          Marcar las confirmadas de esta página
        </label>
        <span className="text-stone-500">{count === 1 ? "1 marcada" : `${count} marcadas`}</span>
        <button
          type="submit"
          disabled={busy || count === 0 || tooMany}
          className={buttonClasses({ variant: "secondary", className: "ml-auto" })}
        >
          <Download aria-hidden="true" className="size-4" />
          {busy ? `Generando ${count} vouchers…` : "Descargar vouchers (ZIP)"}
        </button>
        {tooMany && (
          <p className="w-full text-amber-800">
            Como máximo {MAX_BULK_VOUCHERS} vouchers por descarga: desmarca algunas.
          </p>
        )}
        {error && (
          <p role="alert" className="w-full text-red-700">
            {error}
          </p>
        )}
      </div>
      {children}
    </form>
  );
}
