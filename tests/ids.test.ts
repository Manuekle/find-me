import { describe, expect, it } from "vitest";
import { newCaseNumber, newQrToken, hashToken, isValidTokenFormat, tokenPrefix } from "@/lib/ids";

describe("IDs públicos no predecibles", () => {
  it("case number sigue formato CASE-YYYY-XXXXX", () => {
    const n = newCaseNumber(new Date("2026-08-07"));
    expect(n).toMatch(/^CASE-2026-[0-9A-HJKMNP-TV-Z]{5}$/);
  });

  it("case numbers son únicos", () => {
    const seen = new Set(Array.from({ length: 200 }, () => newCaseNumber()));
    expect(seen.size).toBe(200);
  });

  it("token QR no contiene caracteres ambiguos (I,L,O,U)", () => {
    const t = newQrToken();
    expect(t).toMatch(/^[0-9A-HJKMNP-TV-Z]{8}$/);
    expect(isValidTokenFormat(t)).toBe(true);
  });

  it("hash es estable y no reversa", () => {
    const t = "8F42KQ9X";
    expect(hashToken(t)).toBe(hashToken(t));
    expect(hashToken(t)).not.toContain(t);
    expect(hashToken(t).length).toBe(64);
  });

  it("rechaza formatos inválidos", () => {
    expect(isValidTokenFormat("hola")).toBe(false);
    expect(isValidTokenFormat("8F42KQ9X-extra")).toBe(false);
    expect(isValidTokenFormat("123456")).toBe(true);
  });

  it("prefijo de 4 chars para logs", () => {
    expect(tokenPrefix("8F42KQ9X")).toBe("8F42");
  });
});
