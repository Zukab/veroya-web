import { describe, expect, it } from "vitest";
import {
  attachmentDisposition,
  receiptFileName,
  uniqueFileName,
  voucherFileName,
} from "@/lib/voucher/file-names";

describe("nombres de los PDF", () => {
  it("localizador y nombre del titular", () => {
    expect(voucherFileName("ENA-N5RA3", "BRAYAN STIVEN HERRERA")).toBe("Voucher ENA-N5RA3 - BRAYAN STIVEN HERRERA.pdf");
    expect(receiptFileName("ENA-N5RA3", "Ana López", "es")).toBe("Comprobante de pago ENA-N5RA3 - Ana López.pdf");
    expect(receiptFileName("ENA-N5RA3", "Ana López", "en")).toBe("Payment receipt ENA-N5RA3 - Ana López.pdf");
  });

  it("quita caracteres no válidos y espacios de más", () => {
    expect(voucherFileName("ENA-A1B2C", '  Ana / "Pepa"  López\n ')).toBe("Voucher ENA-A1B2C - Ana Pepa López.pdf");
    expect(voucherFileName("ENA-A1B2C", "  ")).toBe("Voucher ENA-A1B2C.pdf");
  });

  it("no repite nombres dentro del ZIP", () => {
    const used = new Set<string>();
    expect(uniqueFileName("Voucher X.pdf", used)).toBe("Voucher X.pdf");
    expect(uniqueFileName("Voucher X.pdf", used)).toBe("Voucher X (2).pdf");
    expect(uniqueFileName("voucher x.pdf", used)).toBe("voucher x (3).pdf");
  });

  it("cabecera de descarga con acentos", () => {
    expect(attachmentDisposition("Voucher ENA-1 - Ana López.pdf")).toBe(
      `attachment; filename="Voucher ENA-1 - Ana Lopez.pdf"; filename*=UTF-8''Voucher%20ENA-1%20-%20Ana%20L%C3%B3pez.pdf`,
    );
  });
});
