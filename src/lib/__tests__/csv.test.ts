import { describe, expect, it } from "vitest";
import { escapeCsvCell, parseContactsCsv, toCsv } from "@/lib/csv";

describe("CSV utilities", () => {
  it("parses headered CSV contacts including quoted commas and tags", () => {
    const input = [
      "first_name,last_name,email,phone,company,title,segment,tags",
      'Jane,Doe,jane@acme.com,+14155550101,"Acme, Inc.",VP Sales,Enterprise,vip;outbound',
      "John,,john@beta.io,+14155550102,Beta LLC,CTO,Mid-Market,tech",
    ].join("\n");

    const parsed = parseContactsCsv(input);
    expect(parsed).toHaveLength(2);
    expect(parsed[0]).toEqual({
      first_name: "Jane",
      last_name: "Doe",
      email: "jane@acme.com",
      phone: "+14155550101",
      company: "Acme, Inc.",
      title: "VP Sales",
      segment: "Enterprise",
      tags: ["vip", "outbound"],
      status: "active",
    });
    expect(parsed[1].first_name).toBe("John");
    expect(parsed[1].last_name).toBeNull();
  });

  it("splits full name column when last_name is missing", () => {
    const input = [
      "name,email,phone",
      "Alex Rivera,alex@example.com,+14155550103",
    ].join("\n");

    const parsed = parseContactsCsv(input);
    expect(parsed).toHaveLength(1);
    expect(parsed[0].first_name).toBe("Alex");
    expect(parsed[0].last_name).toBe("Rivera");
  });

  it("escapes CSV cells with commas, quotes, or newlines cleanly", () => {
    expect(escapeCsvCell("plain")).toBe("plain");
    expect(escapeCsvCell('Acme, "Inc."')).toBe('"Acme, ""Inc."""');
    expect(escapeCsvCell(null)).toBe("");

    const csv = toCsv(["name", "notes"], [["Test, User", 'Line "1"']]);
    expect(csv).toBe('name,notes\n"Test, User","Line ""1"""');
  });
});
