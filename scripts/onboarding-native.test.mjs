import { test } from "node:test";
import assert from "node:assert/strict";
import {
  afterSkip,
  allPart1Answered,
  cardCountry,
  cleanCategories,
  closeListedTitle,
  joinCountries,
  mobilityLabel,
  nextPart1,
  nextPart2,
  part1Answered,
  part2Kind,
  previousPart1,
  searchJobs,
  sortByCount,
  toggleCountry,
  totalForCountries,
  showRegulator,
} from "../lib/onboardingNative.ts";

const categories = cleanCategories({
  version: "v1",
  families: [
    { key: "engineering", label: "Engineering", titles: ["Mechanical engineer", "Civil engineer", "Software engineer"] },
    { key: "health", label: "Health and care", titles: ["Registered nurse"] },
    { key: "other", label: "Other", titles: [] },
  ],
  experienceBands: [{ key: "3_to_5", label: "3 to 5 years", short: "Established" }],
  highestQualifications: [{ key: "bachelor", label: "Bachelor's degree or equivalent" }, { bad: true }],
  sectors: [{ key: "it", label: "Software and IT" }],
  liveQuickCountries: ["IN", "NG", "xx", 5],
  targetQuickCountries: ["US", "DE"],
});

test("categories keep only well formed rows", () => {
  assert.equal(categories.highestQualifications.length, 1);
  assert.deepEqual(categories.liveQuickCountries, ["IN", "NG"]);
  assert.equal(cleanCategories(null).families.length, 0);
});

test("job search lists titles first, then families, and needs two letters", () => {
  assert.deepEqual(searchJobs("e", categories), []);
  const rows = searchJobs("engineer", categories);
  assert.equal(rows[0].title, "Mechanical engineer");
  assert.ok(rows.some((r) => r.isFamily === false && r.title === "Mechanical engineer"));
  assert.equal(searchJobs("engineering", categories).at(-1)?.isFamily, true);
  assert.equal(searchJobs("other", categories).some((r) => r.familyKey === "other" && r.isFamily), false);
});

test("a close spelling gets a suggestion", () => {
  assert.equal(closeListedTitle("mechanical enginer", categories)?.title, "Mechanical engineer");
  assert.equal(closeListedTitle("astronaut", categories), null);
  assert.equal(closeListedTitle("abc", categories), null);
});

test("up to 3 countries, then capped", () => {
  let list = [];
  for (const code of ["US", "DE", "AU"]) list = toggleCountry(list, code).list;
  assert.deepEqual(list, ["US", "DE", "AU"]);
  const capped = toggleCountry(list, "CA");
  assert.equal(capped.capped, true);
  assert.deepEqual(capped.list, list);
  assert.deepEqual(toggleCountry(list, "DE").list, ["US", "AU"]);
});

test("countries sort by live roles, ties keep list order", () => {
  assert.deepEqual(sortByCount(["CA", "US", "DE", "AU"], { US: 104, DE: 16, AU: 16 }), ["US", "DE", "AU", "CA"]);
});

test("mobility and totals", () => {
  assert.equal(mobilityLabel({ countries: 0, remote: false, anywhere: false }), null);
  assert.equal(mobilityLabel({ countries: 2, remote: false, anywhere: false }), "moving");
  assert.equal(mobilityLabel({ countries: 0, remote: true, anywhere: false }), "remote");
  assert.equal(mobilityLabel({ countries: 1, remote: true, anywhere: false }), "either");
  assert.equal(totalForCountries(["CA", "DE"], { CA: 11, DE: 16 }), 27);
  assert.equal(totalForCountries(["CA", "DE"], { CA: 11 }), null);
  assert.equal(totalForCountries([], {}), null);
  assert.equal(joinCountries(["Canada", "Germany", "Australia"]), "Canada, Germany and Australia");
  assert.equal(joinCountries(["Canada", "Germany"]), "Canada and Germany");
  assert.equal(joinCountries(["Canada"]), "Canada");
});

test("part 1 order, skipping and going back", () => {
  const none = part1Answered({ cards: { next: null } }, null);
  assert.equal(nextPart1(null, none, new Set()), "01-job");
  assert.equal(nextPart1("01-job", none, new Set(["02-years"])), "03-live");
  const some = part1Answered(
    { cards: { next: null }, profileAnswers: { jobFamily: "engineering" }, answers: { yearsBand: "3_to_5" } },
    { currentResidenceCountry: "IN" },
  );
  assert.equal(nextPart1(null, some, new Set()), "04-targets");
  assert.equal(allPart1Answered(some), false);
  assert.equal(previousPart1("01-job"), null);
  assert.equal(previousPart1("03-live"), "02-years");
  const all = part1Answered(
    {
      cards: { next: null },
      profileAnswers: { jobFamily: "engineering" },
      answers: { yearsBand: "3_to_5", targetOrder: ["CA"] },
    },
    { currentResidenceCountry: "IN" },
  );
  assert.equal(allPart1Answered(all), true);
  assert.equal(part1Answered({ cards: { next: null }, answers: { anywhere: true } }, null)["04-targets"], true);
});

test("part 2 cards and skipping", () => {
  assert.equal(part2Kind("05-work:CA"), "05-work");
  assert.equal(part2Kind("09-optin"), null);
  assert.equal(cardCountry("05-work:CA"), "CA");
  assert.equal(cardCountry("07-start"), "");
  const state = { cards: { next: "05a-qualification", part2Plan: ["05a-qualification", "05-work:CA", "07-start", "09-optin"] } };
  assert.equal(nextPart2(state, new Set()), "05a-qualification");
  assert.equal(nextPart2(state, new Set(["05a-qualification"])), "05-work:CA");
  assert.equal(afterSkip(state, "07-start", new Set(["07-start"])), null);
  assert.equal(nextPart2({ cards: { next: null } }, new Set()), null);
});

test("regulator country lines only show for nursing and midwifery jobs in the four countries", () => {
  assert.equal(showRegulator({ familyKey: "nursing_midwifery", country: "GB" }), true);
  assert.equal(showRegulator({ occupationCode: "nursing.registered_nurse", country: "GB" }), true);
  assert.equal(showRegulator({ familyKey: "allied_health_care_social", country: "GB" }), false);
  assert.equal(showRegulator({ familyKey: "nursing_midwifery", country: "FR" }), false);
  assert.equal(showRegulator({ familyKey: "nursing_midwifery", country: "AU" }), true);
  assert.equal(showRegulator({ occupationCode: "other_healthcare.physiotherapist", country: "GB" }), false);
});
