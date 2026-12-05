import { test } from "node:test";
import assert from "node:assert/strict";
import { externalJobQuery } from "../lib/external-job-filters.ts";

test("live role counts ask for one listing per country, like the website", () => {
  assert.equal(externalJobQuery({ country: "US", perPage: 1 }), "country=US&perPage=1");
});

test("country is left out when empty", () => {
  assert.equal(externalJobQuery({ country: "  ", perPage: 1 }), "perPage=1");
});
