import { describe, expect, it } from "vitest";
import { codeSchema, emailSchema } from "./validation";

describe("sign-in validation", () => {
  it("normalises the email", () => {
    expect(emailSchema.parse("  Adam@Example.COM ")).toBe("adam@example.com");
    expect(emailSchema.safeParse("not-an-email").success).toBe(false);
  });
  it("accepts a 6-digit code, ignoring spaces", () => {
    expect(codeSchema.parse("123 456")).toBe("123456");
  });
  it("rejects anything else", () => {
    for (const bad of ["12345", "1234567", "12a456", ""]) {
      expect(codeSchema.safeParse(bad).success).toBe(false);
    }
  });
});
