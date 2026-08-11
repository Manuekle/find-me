import { describe, expect, it } from "vitest";
import { matchScore, isCandidate, MATCH_THRESHOLD } from "@/lib/matching";

const juan = {
  person_name: "Juan Pérez",
  person_alias: "Juancho",
  approx_age: 34,
  municipality: "Cali",
  department: "Valle del Cauca",
  last_contact_at: "2026-08-07T18:00:00Z",
  physical_description: "contextura media cabello negro",
};

describe("matchScore", () => {
  it("detecta mismo nombre y municipio como candidato", () => {
    const r = matchScore(juan, { ...juan, municipality: "Cali" });
    expect(r.score).toBeGreaterThanOrEqual(MATCH_THRESHOLD);
    expect(isCandidate(r)).toBe(true);
    expect(r.requiresHumanVerification).toBe(true);
  });

  it("no declara identidad: siempre exige verificación humana", () => {
    const r = matchScore(juan, juan);
    expect(r.requiresHumanVerification).toBe(true);
    expect(r.score).toBeGreaterThanOrEqual(85);
    // El mensaje nunca es "son la misma persona"
    expect(r.reasons.join(" ").toLowerCase()).not.toContain("es la misma persona");
  });

  it("nombres distintos y municipios distintos NO son candidatos", () => {
    const r = matchScore(juan, {
      person_name: "Ana Gómez",
      approx_age: 28,
      municipality: "Medellín",
      department: "Antioquia",
    });
    expect(isCandidate(r)).toBe(false);
  });

  it("alias coincidente suma puntos", () => {
    const con = matchScore(juan, { ...juan, person_name: "Juan Pérez", person_alias: "Juan" });
    const sin = matchScore(juan, { ...juan, person_name: "Juan Pérez", person_alias: null });
    expect(con.score).toBeGreaterThan(sin.score);
  });

  it("edad cercana suma más que edad lejana", () => {
    const cerca = matchScore(juan, { ...juan, approx_age: 35 });
    const lejos = matchScore(juan, { ...juan, approx_age: 55 });
    expect(cerca.score).toBeGreaterThan(lejos.score);
  });

  it("mismo departamento sin municipio da puntos parciales", () => {
    const r = matchScore(juan, { ...juan, municipality: "Palmira", department: "Valle del Cauca" });
    expect(r.score).toBeGreaterThan(0);
  });

  it("tolerante a acentos y mayúsculas", () => {
    const r = matchScore(juan, { ...juan, person_name: "JUAN PEREZ" });
    expect(r.score).toBeGreaterThanOrEqual(MATCH_THRESHOLD);
  });
});
