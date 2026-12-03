// Nombres de los PDF del voucher y del comprobante: localizador y nombre del
// titular, para encontrarlos fácilmente en descargas y correos (pedido del cliente,
// 2026-12-02). Ejemplo: "Voucher ENA-N5RA3 - Brayan Herrera.pdf".

// Quita lo que no admiten los nombres de archivo (Windows incluido) y acorta.
function safeName(value: string) {
  return value
    .replace(/[\\/:*?"<>|\p{Cc}]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80)
    .trim();
}

function withGuest(prefix: string, code: string, guestName: string) {
  const name = safeName(guestName);
  return `${prefix} ${code}${name ? ` - ${name}` : ""}.pdf`;
}

export function voucherFileName(code: string, guestName: string) {
  return withGuest("Voucher", code, guestName);
}

export function receiptFileName(code: string, guestName: string, locale: "es" | "en") {
  return withGuest(locale === "en" ? "Payment receipt" : "Comprobante de pago", code, guestName);
}

// Máximo de vouchers por descarga en lote (generar cada uno lleva un momento).
export const MAX_BULK_VOUCHERS = 30;

// Nombre sin repetir dentro de un ZIP: añade " (2)", " (3)"… antes de ".pdf".
export function uniqueFileName(fileName: string, used: Set<string>) {
  let candidate = fileName;
  for (let copy = 2; used.has(candidate.toLowerCase()); copy++) {
    candidate = fileName.replace(/\.pdf$/, ` (${copy}).pdf`);
  }
  used.add(candidate.toLowerCase());
  return candidate;
}

export function vouchersZipFileName(today: string) {
  return `Vouchers Euronest ${today}.zip`;
}

// Cabecera Content-Disposition con el nombre en UTF-8 (acentos, ñ) y una versión
// sin acentos para navegadores antiguos.
export function attachmentDisposition(fileName: string) {
  const ascii = fileName
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\x20-\x7e]/g, "_")
    .replace(/["\\]/g, "_");
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(fileName)}`;
}
