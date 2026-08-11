import { describe, expect, it } from "vitest";
import { moderateText, requiresMandatoryReview } from "@/lib/moderation";

describe("moderación anti-desinformación y PII", () => {
  it("texto normal es seguro", () => {
    const r = moderateText("Vi a una persona con camisa azul cerca del parque.");
    expect(r.safe).toBe(true);
  });

  it("detecta teléfonos", () => {
    const r = moderateText("contacto al 3001234567");
    expect(r.flags).toContain("phone");
    expect(r.safe).toBe(false);
  });

  it("detecta documento de identidad", () => {
    const r = moderateText("su cédula es 1023456789");
    expect(r.flags).toContain("identity_doc");
  });

  it("detecta señalamientos/acusaciones", () => {
    const r = moderateText("él es el ladrón que lo robó, es el culpable");
    expect(r.flags).toContain("shout_accusation");
    expect(r.safe).toBe(false);
  });

  it("detecta spam con caracteres repetidos", () => {
    const r = moderateText("ayuda ayuda ayuda aaaaaaaaaaaaaaaaaaaa");
    expect(r.flags).toContain("spam_repeat");
  });

  it("detecta direcciones", () => {
    const r = moderateText("vive en carrera 15 # 20-30");
    expect(r.flags).toContain("address_like");
  });

  it("detecta coordenadas exactas", () => {
    const r = moderateText("está en 3.4516, -76.5320");
    expect(r.flags).toContain("exact_coordinates");
  });

  it("obliga revisión cuando hay riesgo", () => {
    expect(requiresMandatoryReview("llamen al 3001234567")).toBe(true);
    expect(requiresMandatoryReview("información normal")).toBe(false);
  });

  it("detecta enlaces (spam)", () => {
    const r = moderateText("mira https://bit.ly/fake");
    expect(r.flags).toContain("spam_links");
  });
});
