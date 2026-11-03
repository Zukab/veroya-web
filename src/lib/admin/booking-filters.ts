import { BOOKING_STATUSES } from "./booking-schema";

// Filtros del listado de reservas del panel (estado y búsqueda), compartidos con la
// descarga en Excel para que exporte exactamente lo que se está viendo.

type Status = (typeof BOOKING_STATUSES)[number];

export type BookingFilters = { status: Status | null; query: string };

// Texto de búsqueda seguro para el filtro "or" de PostgREST (sin comas ni paréntesis).
function cleanQuery(value: unknown) {
  return typeof value === "string" ? value.replace(/[^\p{L}\p{N}@.\-_ ]/gu, "").trim().slice(0, 80) : "";
}

export function parseBookingFilters(params: { estado?: unknown; q?: unknown }): BookingFilters {
  const status = BOOKING_STATUSES.includes(params.estado as Status) ? (params.estado as Status) : null;
  return { status, query: cleanQuery(params.q) };
}

// "?estado=…&q=…" (vacío si no hay filtros).
export function bookingFiltersQuery({ status, query }: BookingFilters, extra: Record<string, string> = {}) {
  const search = new URLSearchParams();
  if (status) search.set("estado", status);
  if (query) search.set("q", query);
  for (const [key, value] of Object.entries(extra)) search.set(key, value);
  const text = search.toString();
  return text ? `?${text}` : "";
}

// Aplica los filtros a una consulta de reservas.
interface Filterable<Query> {
  eq(column: "status", value: Status): Query;
  or(filters: string): Query;
}

export function applyBookingFilters<Query extends Filterable<Query>>(request: Query, { status, query }: BookingFilters) {
  let filtered = request;
  if (status) filtered = filtered.eq("status", status);
  if (query) {
    filtered = filtered.or(`booking_code.ilike.%${query}%,user_name.ilike.%${query}%,user_email.ilike.%${query}%`);
  }
  return filtered;
}
