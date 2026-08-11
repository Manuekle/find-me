import { describe, expect, it } from "vitest";
import { reportCaseSchema, salvoSchema, evidenceSchema, registroSchema } from "@/lib/validators";

describe("validadores", () => {
  it("reporte válido pasa", () => {
    const r = reportCaseSchema.safeParse({
      type: "missing",
      person_name: "Juan Pérez",
      municipality: "Cali",
      department: "Valle del Cauca",
      reporter_name: "María",
      public_share: true,
      photos_public: true,
    });
    expect(r.success).toBe(true);
  });

  it("menor de edad exige relación con el menor", () => {
    const r = reportCaseSchema.safeParse({
      type: "missing",
      person_name: "Niño",
      is_minor: true,
      municipality: "Cali",
      department: "Valle del Cauca",
      reporter_name: "María",
    });
    expect(r.success).toBe(false);
    if (!r.success) {
      expect(r.error.issues.some((i) => i.path.includes("reporter_relation"))).toBe(true);
    }
  });

  it("nombre vacío rechazado", () => {
    const r = reportCaseSchema.safeParse({
      type: "missing",
      person_name: "",
      municipality: "Cali",
      department: "Valle",
      reporter_name: "M",
    });
    expect(r.success).toBe(false);
  });

  it("token de salvo solo alfanumérico sin ambiguos", () => {
    expect(salvoSchema.safeParse({ case_token: "8F42KQ9X", person_name: "Juan" }).success).toBe(true);
    expect(salvoSchema.safeParse({ case_token: "hola!", person_name: "Juan" }).success).toBe(false);
    expect(salvoSchema.safeParse({ case_token: "123", person_name: "Juan" }).success).toBe(false);
  });

  it("evidencia con descripción mínima", () => {
    expect(evidenceSchema.safeParse({ case_id: "11111111-1111-1111-1111-111111111111", description: "cort" }).success).toBe(false);
    expect(evidenceSchema.safeParse({ case_id: "11111111-1111-1111-1111-111111111111", description: "una descripción completa de lo que vi" }).success).toBe(true);
  });

  it("registro exige contraseña de 10+ caracteres", () => {
    expect(registroSchema.safeParse({ name: "A", email: "a@b.co", password: "123456789" }).success).toBe(false);
    expect(registroSchema.safeParse({ name: "Ana", email: "ana@b.co", password: "1234567890" }).success).toBe(true);
  });
});
