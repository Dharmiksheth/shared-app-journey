import { describe, expect, it } from "vitest";
import {
  CALL_OUTCOMES,
  CALL_STATUSES,
  CAMPAIGN_STATUSES,
  CONTACT_STATUSES,
  getLocalDayBounds,
  isActiveCallStatus,
  isSuccessfulCall,
  normalizeTranscriptSpeaker,
} from "@/lib/constants";

describe("domain constants and helpers", () => {
  it("aligns call, campaign, and contact constants with database constraints", () => {
    expect(CALL_STATUSES).toEqual([
      "scheduled",
      "in_progress",
      "completed",
      "failed",
      "cancelled",
    ]);
    expect(CALL_OUTCOMES).toEqual([
      "answered",
      "no_answer",
      "busy",
      "voicemail",
      "failed",
    ]);
    expect(CAMPAIGN_STATUSES).toEqual([
      "draft",
      "active",
      "paused",
      "completed",
      "archived",
    ]);
    expect(CONTACT_STATUSES).toEqual([
      "active",
      "inactive",
      "do_not_call",
    ]);
  });

  it("identifies both canonical and legacy active call statuses", () => {
    expect(isActiveCallStatus("in_progress")).toBe(true);
    expect(isActiveCallStatus("in-progress")).toBe(true);
    expect(isActiveCallStatus("monitoring")).toBe(true);
    expect(isActiveCallStatus("connecting")).toBe(true);
    expect(isActiveCallStatus("initiated")).toBe(true);

    expect(isActiveCallStatus("completed")).toBe(false);
    expect(isActiveCallStatus("scheduled")).toBe(false);
    expect(isActiveCallStatus(null)).toBe(false);
    expect(isActiveCallStatus(undefined)).toBe(false);
  });

  it("identifies successful calls accurately", () => {
    expect(isSuccessfulCall({ status: "completed", outcome: "answered" })).toBe(true);
    expect(isSuccessfulCall({ status: "completed", outcome: null })).toBe(true);
    expect(isSuccessfulCall({ status: "in_progress", outcome: "answered" })).toBe(true);
    expect(isSuccessfulCall({ status: "failed", outcome: "no_answer" })).toBe(false);
    expect(isSuccessfulCall({ status: "scheduled", outcome: null })).toBe(false);
  });

  it("normalizes transcript speaker values to schema-valid values", () => {
    expect(normalizeTranscriptSpeaker("agent")).toBe("agent");
    expect(normalizeTranscriptSpeaker("user")).toBe("contact");
    expect(normalizeTranscriptSpeaker("contact")).toBe("contact");
  });

  it("computes exact 24-hour local day bounds", () => {
    const sample = new Date(2026, 5, 15, 14, 30, 0);
    const { startIso, endIso } = getLocalDayBounds(sample);
    const startMs = Date.parse(startIso);
    const endMs = Date.parse(endIso);

    expect(endMs - startMs).toBe(24 * 60 * 60 * 1000);
    expect(sample.getTime()).toBeGreaterThanOrEqual(startMs);
    expect(sample.getTime()).toBeLessThan(endMs);
  });
});
