import type { Row, SheetData } from "write-excel-file/node";
import { AGENCY_TIME_ZONE, nightsBetween } from "@/lib/bookings/dates";
import type { Database } from "@/types/database";
import { paymentTermsLabels } from "./booking-schema";
import { toCents } from "./format";

// Hoja de Excel con las reservas del panel (botón «Descargar Excel» del listado).
// Incluye el PIN: solo la descargan los administradores. Las fechas de estancia van
// como fechas de Excel (sin hora) y la de creación en hora de Colombia.

type BookingRow = Database["public"]["Tables"]["bookings"]["Row"];

export const EXPORT_COLUMNS =
  "booking_code, booking_pin, status, source, created_at, confirmed_at, user_name, companions, user_email, user_phone, user_country, locale, guests, apartment_name, city_name, check_in, check_out, total_amount, payment_terms, message, booking_payments(amount)";

export type ExportBooking = Pick<
  BookingRow,
  | "booking_code"
  | "booking_pin"
  | "status"
  | "source"
  | "created_at"
  | "confirmed_at"
  | "user_name"
  | "companions"
  | "user_email"
  | "user_phone"
  | "user_country"
  | "locale"
  | "guests"
  | "apartment_name"
  | "city_name"
  | "check_in"
  | "check_out"
  | "total_amount"
  | "payment_terms"
  | "message"
> & { booking_payments: { amount: number }[] };

const EUROS = '#,##0.00 "€"';
const DATE = "dd/mm/yyyy";
const DATE_TIME = "dd/mm/yyyy hh:mm";

const HEADERS: [label: string, width: number][] = [
  ["Localizador", 13],
  ["PIN", 7],
  ["Estado", 12],
  ["Origen", 8],
  ["Creada", 17],
  ["Confirmada", 17],
  ["Titular", 28],
  ["Acompañantes", 36],
  ["Correo", 30],
  ["Teléfono", 17],
  ["País", 14],
  ["Idioma", 9],
  ["Huéspedes", 10],
  ["Apartamento", 32],
  ["Ciudad", 16],
  ["Entrada", 12],
  ["Salida", 12],
  ["Noches", 8],
  ["Total", 13],
  ["Pagado", 13],
  ["Pendiente", 13],
  ["Si no hay pagos", 18],
  ["Mensaje", 40],
];

export const EXPORT_COLUMN_WIDTHS = HEADERS.map(([, width]) => ({ width }));

// Día de estancia (YYYY-MM-DD) como fecha de Excel.
function stayDate(value: string) {
  return { type: Date, value: new Date(`${value}T00:00:00Z`), format: DATE } as const;
}

// Momento (timestamp) en la hora de la agencia, como fecha y hora de Excel.
export function agencyDateTime(timestamp: string) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: AGENCY_TIME_ZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(new Date(timestamp))
      .map((part) => [part.type, part.value]),
  );
  return new Date(
    Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day), Number(parts.hour), Number(parts.minute)),
  );
}

function dateTimeCell(timestamp: string | null) {
  return timestamp ? ({ type: Date, value: agencyDateTime(timestamp), format: DATE_TIME } as const) : null;
}

function eurosCell(value: number | null) {
  return value == null ? null : ({ type: Number, value, format: EUROS } as const);
}

function text(value: string | null | undefined) {
  return value ? ({ type: String, value } as const) : null;
}

export function bookingsSheet(bookings: ExportBooking[]): SheetData {
  const header: Row = HEADERS.map(([label]) => ({
    type: String,
    value: label,
    fontWeight: "bold",
    backgroundColor: "#F3EDE4",
  }));

  const rows = bookings.map((booking): Row => {
    const paidCents = booking.booking_payments.reduce((sum, payment) => sum + toCents(payment.amount), 0);
    const totalCents = booking.total_amount == null ? null : toCents(booking.total_amount);
    return [
      text(booking.booking_code),
      text(booking.booking_pin),
      text(booking.status),
      text(booking.source === "web" ? "Web" : "Panel"),
      dateTimeCell(booking.created_at),
      dateTimeCell(booking.confirmed_at),
      text(booking.user_name),
      text(booking.companions.join(", ")),
      text(booking.user_email),
      text(booking.user_phone),
      text(booking.user_country),
      text(booking.locale === "en" ? "Inglés" : "Español"),
      { type: Number, value: booking.guests },
      text(booking.apartment_name),
      text(booking.city_name),
      stayDate(booking.check_in),
      stayDate(booking.check_out),
      { type: Number, value: nightsBetween(booking.check_in, booking.check_out) },
      eurosCell(totalCents == null ? null : totalCents / 100),
      eurosCell(paidCents / 100),
      eurosCell(totalCents == null ? null : Math.max(0, totalCents - paidCents) / 100),
      text(paymentTermsLabels[booking.payment_terms]),
      text(booking.message),
    ];
  });

  return [header, ...rows];
}

export function bookingsExportFileName(today: string) {
  return `reservas-euronest-${today}.xlsx`;
}
