import { zipSync } from "fflate";
import { requireAdmin } from "@/lib/auth/admin";
import { todayInAgency } from "@/lib/bookings/dates";
import { loadVoucherData } from "@/lib/voucher/data";
import {
  MAX_BULK_VOUCHERS,
  attachmentDisposition,
  uniqueFileName,
  voucherFileName,
  vouchersZipFileName,
} from "@/lib/voucher/file-names";
import { textResponse } from "@/lib/voucher/pdf-response";
import { renderVoucherPdf } from "@/lib/voucher/render";

// Descarga en lote de vouchers (pedido del cliente, 2026-12-02): un ZIP con un PDF
// por cada reserva confirmada marcada en el listado del panel. Como máximo
// MAX_BULK_VOUCHERS por descarga: generar cada voucher lleva un momento.

const PARALLEL = 3;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const maxDuration = 120;

export async function GET(request: Request) {
  await requireAdmin();
  const ids = [...new Set(new URL(request.url).searchParams.getAll("id"))].filter((id) => UUID.test(id));
  if (ids.length === 0) return textResponse("No has marcado ninguna reserva.", 400);
  if (ids.length > MAX_BULK_VOUCHERS) {
    return textResponse(`Como máximo ${MAX_BULK_VOUCHERS} vouchers por descarga (has marcado ${ids.length}).`, 400);
  }

  // Se generan de PARALLEL en PARALLEL y se guardan en el orden del listado.
  const pdfs: ({ name: string; pdf: Uint8Array } | null)[] = new Array(ids.length).fill(null);
  for (let start = 0; start < ids.length; start += PARALLEL) {
    await Promise.all(
      ids.slice(start, start + PARALLEL).map(async (id, offset) => {
        const data = await loadVoucherData(id);
        if (!data || data.status !== "Confirmada") return;
        pdfs[start + offset] = {
          name: voucherFileName(data.code, data.guest.fullName),
          pdf: new Uint8Array(await renderVoucherPdf(data)),
        };
      }),
    );
  }

  const used = new Set<string>();
  const files: Record<string, [Uint8Array, { level: 0 }]> = {};
  for (const item of pdfs) {
    // Los PDF ya van comprimidos: se guardan sin volver a comprimir (más rápido).
    if (item) files[uniqueFileName(item.name, used)] = [item.pdf, { level: 0 }];
  }
  if (used.size === 0) return textResponse("Ninguna de las reservas marcadas está confirmada.", 409);

  return new Response(new Uint8Array(zipSync(files)), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": attachmentDisposition(vouchersZipFileName(todayInAgency())),
      "Cache-Control": "private, no-store",
    },
  });
}
