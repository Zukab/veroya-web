import writeXlsxFile from "write-excel-file/node";
import { applyBookingFilters, parseBookingFilters } from "@/lib/admin/booking-filters";
import {
  EXPORT_COLUMNS,
  EXPORT_COLUMN_WIDTHS,
  type ExportBooking,
  bookingsExportFileName,
  bookingsSheet,
} from "@/lib/admin/bookings-export";
import { requireAdmin } from "@/lib/auth/admin";
import { todayInAgency } from "@/lib/bookings/dates";

// PostgREST devuelve como mucho 1000 filas por petición: se leen por bloques.
const BATCH = 1000;

// Descarga en Excel de las reservas del listado del panel, con sus mismos filtros
// (estado y búsqueda) y todas las páginas. Solo administradores.
export async function GET(request: Request) {
  const { supabase } = await requireAdmin();
  const params = new URL(request.url).searchParams;
  const filters = parseBookingFilters({ estado: params.get("estado"), q: params.get("q") });

  const bookings: ExportBooking[] = [];
  for (let from = 0; ; from += BATCH) {
    const { data, error } = await applyBookingFilters(supabase.from("bookings").select(EXPORT_COLUMNS), filters)
      .order("created_at", { ascending: false })
      .order("id")
      .range(from, from + BATCH - 1);
    if (error) {
      console.error("Panel: error al exportar reservas", error);
      return new Response("No se pudieron leer las reservas.", {
        status: 500,
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      });
    }
    bookings.push(...data);
    if (data.length < BATCH) break;
  }

  const file = await writeXlsxFile(bookingsSheet(bookings), {
    sheet: "Reservas",
    columns: EXPORT_COLUMN_WIDTHS,
    stickyRowsCount: 1,
  }).toBuffer();

  return new Response(new Uint8Array(file), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${bookingsExportFileName(todayInAgency())}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
