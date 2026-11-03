import writeXlsxFile from "write-excel-file/node";
import { describe, expect, it } from "vitest";
import {
  EXPORT_COLUMN_WIDTHS,
  type ExportBooking,
  agencyDateTime,
  bookingsSheet,
} from "@/lib/admin/bookings-export";

const SAMPLE: ExportBooking[] = [
  {
    booking_code: "ENA-AB12C",
    booking_pin: "4821",
    status: "Confirmada",
    source: "panel",
    created_at: "2026-11-03T02:30:00+00:00",
    confirmed_at: "2026-11-03T15:00:00+00:00",
    user_name: "Ana López García",
    companions: ["Pedro Ruiz", "Lucía Gómez"],
    user_email: "ana@example.com",
    user_phone: "+57 300 000 0000",
    user_country: "Colombia",
    locale: "es",
    guests: 3,
    apartment_name: "Gran Central Suites",
    city_name: "Madrid",
    check_in: "2026-11-20",
    check_out: "2026-11-23",
    total_amount: 441,
    payment_terms: "pendiente",
    message: null,
    booking_payments: [{ amount: 200 }, { amount: 41.5 }],
  },
  {
    booking_code: "ENA-ZZ99X",
    booking_pin: "0007",
    status: "Pendiente",
    source: "web",
    created_at: "2026-11-01T12:00:00+00:00",
    confirmed_at: null,
    user_name: "John Smith",
    companions: [],
    user_email: "john@example.com",
    user_phone: "+44 7000 000000",
    user_country: "Reino Unido",
    locale: "en",
    guests: 1,
    apartment_name: "",
    city_name: "Lisboa",
    check_in: "2026-12-01",
    check_out: "2026-12-31",
    total_amount: null,
    payment_terms: "al_llegar",
    message: "Llego tarde",
    booking_payments: [],
  },
];

describe("Excel de reservas", () => {
  const [header, first, second] = bookingsSheet(SAMPLE);
  const value = (row: typeof header, index: number) => {
    const cell = row[index];
    return cell && typeof cell === "object" && "value" in cell ? cell.value : cell;
  };

  it("una columna por cabecera y el PIN incluido", () => {
    expect(header).toHaveLength(EXPORT_COLUMN_WIDTHS.length);
    expect(first).toHaveLength(header.length);
    expect(value(header, 1)).toBe("PIN");
    expect(value(first, 1)).toBe("4821");
    expect(value(second, 1)).toBe("0007");
  });

  it("importes, noches y acompañantes", () => {
    expect(value(first, 7)).toBe("Pedro Ruiz, Lucía Gómez");
    expect(value(first, 17)).toBe(3);
    expect(value(first, 18)).toBe(441);
    expect(value(first, 19)).toBe(241.5);
    expect(value(first, 20)).toBe(199.5);
    // Sin total definido: total y pendiente vacíos.
    expect(value(second, 18)).toBeNull();
    expect(value(second, 20)).toBeNull();
    expect(value(second, 21)).toBe("Pago al llegar");
  });

  it("creación en hora de Colombia (UTC−5)", () => {
    expect(agencyDateTime("2026-11-03T02:30:00+00:00").toISOString()).toBe("2026-11-02T21:30:00.000Z");
  });

  it("genera un .xlsx válido", async () => {
    const file = await writeXlsxFile(bookingsSheet(SAMPLE), { columns: EXPORT_COLUMN_WIDTHS }).toBuffer();
    expect(file.subarray(0, 2).toString()).toBe("PK");
  });
});
