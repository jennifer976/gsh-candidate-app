import { test } from "node:test";
import assert from "node:assert/strict";
import { ordinalShortDate, postedAgo, postedAgoLabel, salaryLine } from "../lib/jobCardLines.ts";

const now = Date.parse("2026-12-05T12:00:00Z");
const ago = (days) => new Date(now - days * 86400000).toISOString();

test("today, days and weeks", () => {
  assert.equal(postedAgoLabel(ago(0), now), "Posted today");
  assert.equal(postedAgoLabel(ago(1), now), "Posted 1d ago");
  assert.equal(postedAgoLabel(ago(6), now), "Posted 6d ago");
  assert.equal(postedAgoLabel(ago(7), now), "Posted 1w ago");
  assert.equal(postedAgoLabel(ago(20), now), "Posted 2w ago");
  assert.equal(postedAgoLabel(ago(55), now), "Posted 7w ago");
});

test("56 days or more shows the date, with the year when it is not this year", () => {
  // now is 5 Dec 2026, so 56 days ago is 10 Oct 2026
  assert.equal(postedAgoLabel(ago(56), now), "Posted 10th Oct");
  assert.equal(postedAgoLabel(ago(100), now), "Posted 27th Aug");
  assert.equal(postedAgoLabel("2025-10-04T12:00:00Z", now), "Posted 4th Oct 2025");
  assert.equal(postedAgoLabel(ago(365 * 2), now), "Posted 5th Dec 2024");
  // early in a new year, an October date from last year carries its year
  assert.equal(postedAgoLabel("2026-10-04T12:00:00Z", Date.parse("2027-01-10T12:00:00Z")), "Posted 4th Oct 2026");
});

test("spoken labels use full words", () => {
  assert.equal(postedAgo(ago(0), now)?.spoken, "Posted today");
  assert.equal(postedAgo(ago(1), now)?.spoken, "Posted 1 day ago");
  assert.equal(postedAgo(ago(6), now)?.spoken, "Posted 6 days ago");
  assert.equal(postedAgo(ago(7), now)?.spoken, "Posted 1 week ago");
  assert.equal(postedAgo(ago(20), now)?.spoken, "Posted 2 weeks ago");
  assert.equal(postedAgo("2025-10-04T12:00:00Z", now)?.spoken, "Posted 4th October 2025");
  assert.equal(postedAgo(ago(56), now)?.spoken, "Posted 10th October");
  assert.equal(postedAgo(ago(-1), now), null);
  assert.equal(postedAgo("nope", now), null);
});

test("missing, invalid or future dates give null", () => {
  assert.equal(postedAgoLabel(undefined, now), null);
  assert.equal(postedAgoLabel("not a date", now), null);
  assert.equal(postedAgoLabel(ago(-1), now), null);
});

test("salary line reads as plain words", () => {
  assert.equal(salaryLine({ minSalary: 49387, maxSalary: 56515, salaryCurrency: "GBP", salaryPeriod: "year" }), "£49,387 to £56,515 a year");
  assert.equal(salaryLine({ minSalary: 45, maxSalary: 61, salaryCurrency: "CAD", salaryPeriod: "hour" }), "CAD 45 to CAD 61 an hour");
  assert.equal(salaryLine({ minSalary: 130000, maxSalary: 180000, salaryCurrency: "GBP", salaryPeriod: null }), "£130,000 to £180,000");
  assert.equal(salaryLine({ minSalary: 60000, salaryCurrency: "EUR" }), "€60,000");
  assert.equal(salaryLine({ minSalary: 60000, salaryCurrency: "USD", salaryPeriod: "unknown" }), "$60,000");
  assert.equal(salaryLine({ minSalary: 3000, salaryCurrency: "usd", salaryPeriod: "month" }), "$3,000 a month");
  assert.equal(salaryLine({ minSalary: 20, maxSalary: 30, salaryCurrency: "CAD", salaryPeriod: "hour" }), "CAD 20 to CAD 30 an hour");
  assert.equal(salaryLine({ minSalary: 60000 }), null);
  assert.equal(salaryLine({ minSalary: 60000, salaryCurrency: "", salaryPeriod: "year" }), null);
  assert.equal(salaryLine({}), null);
  assert.equal(salaryLine({ minSalary: 0 }), null);
});

test("ordinal short dates", () => {
  assert.equal(ordinalShortDate("2026-12-04T12:00:00Z", { now }), "4th Dec");
  assert.equal(ordinalShortDate("2026-01-01T12:00:00Z", { now }), "1st Jan");
  assert.equal(ordinalShortDate("2026-03-22T12:00:00Z", { now }), "22nd Mar");
  assert.equal(ordinalShortDate("2026-05-13T12:00:00Z", { now }), "13th May");
  assert.equal(ordinalShortDate("2026-07-31T23:30:00Z", { now }), "1st Aug");
  assert.equal(ordinalShortDate("2027-01-03T12:00:00Z", { now }), "3rd Jan 2027");
  assert.equal(ordinalShortDate("2027-01-03T12:00:00Z", { now, long: true }), "3rd January 2027");
  assert.equal(ordinalShortDate("nope", { now }), null);
});
