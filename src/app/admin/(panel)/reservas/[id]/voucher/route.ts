import { requireAdmin } from "@/lib/auth/admin";
import { loadVoucherData } from "@/lib/voucher/data";
import { voucherFileName } from "@/lib/voucher/file-names";
import { pdfResponse, textResponse } from "@/lib/voucher/pdf-response";
import { renderVoucherPdf } from "@/lib/voucher/render";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Descarga del voucher en PDF desde la ficha de la reserva (solo administradores
// y solo reservas confirmadas).
export async function GET(_request: Request, { params }: RouteContext<"/admin/reservas/[id]/voucher">) {
  await requireAdmin();
  const { id } = await params;
  if (!UUID.test(id)) return textResponse("Reserva no encontrada.", 404);

  const data = await loadVoucherData(id);
  if (!data) return textResponse("Reserva no encontrada.", 404);
  if (data.status !== "Confirmada") {
    return textResponse("Solo se puede descargar el voucher de una reserva confirmada.", 409);
  }

  return pdfResponse(await renderVoucherPdf(data), voucherFileName(data.code, data.guest.fullName));
}
