import { describe, expect, it } from "vitest";
import { type CalendarEvent, formatEventDate, isValidIsoDate, upcomingEvents } from "./index";

const ev = (id: string, date: string, title = id): CalendarEvent => ({
  id,
  title,
  date,
  location: "Online",
});

describe("event-calendar engine", () => {
  it("validates ISO dates", () => {
    expect(isValidIsoDate("2027-02-28")).toBe(true);
    expect(isValidIsoDate("2027-02-30")).toBe(false);
    expect(isValidIsoDate("27-2-1")).toBe(false);
  });

  it("keeps events on or after today, soonest first", () => {
    const events = [ev("c", "2027-05-01"), ev("a", "2026-01-01"), ev("b", "2027-01-15"), ev("d", "2027-01-15", "Aaa")];
    expect(upcomingEvents(events, "2027-01-15").map((e) => e.id)).toEqual(["d", "b", "c"]);
  });

  it("drops events with invalid dates", () => {
    expect(upcomingEvents([ev("x", "not-a-date")], "2000-01-01")).toEqual([]);
  });

  it("formats dates without timezone drift", () => {
    expect(formatEventDate("2027-03-14")).toBe("Sun, 14 Mar 2027");
  });
});
