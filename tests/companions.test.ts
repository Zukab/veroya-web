import { describe, expect, it } from "vitest";
import { adminBookingSchema } from "@/lib/admin/booking-schema";
import { guestFields } from "@/lib/bookings/schema";

const parseCompanions = (value: string) => adminBookingSchema.shape.companions.safeParse(value);

describe("acompañantes (panel)", () => {
  it("un nombre por línea, sin espacios ni líneas vacías", () => {
    expect(parseCompanions("  Ana López \r\n\nPedro Ruiz\n").data).toEqual(["Ana López", "Pedro Ruiz"]);
    expect(parseCompanions("").data).toEqual([]);
  });

  it("rechaza más de 20 o nombres demasiado largos", () => {
    expect(parseCompanions(Array.from({ length: 21 }, (_, i) => `Huésped ${i}`).join("\n")).success).toBe(false);
    expect(parseCompanions("a".repeat(121)).success).toBe(false);
  });
});

describe("acompañantes (formulario público)", () => {
  const parse = (value: unknown) => guestFields.companions.safeParse(value);

  it("opcional y un nombre por línea", () => {
    expect(parse(undefined).data).toEqual([]);
    expect(parse("Ana López\n\n Pedro Ruiz ").data).toEqual(["Ana López", "Pedro Ruiz"]);
  });

  it("errores como claves traducibles", () => {
    const many = parse(Array.from({ length: 21 }, (_, i) => `Huésped ${i}`).join("\n"));
    expect(many.error?.issues[0]?.message).toBe("tooManyCompanions");
  });
});
