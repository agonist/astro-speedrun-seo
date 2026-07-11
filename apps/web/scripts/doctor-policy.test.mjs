import assert from "node:assert/strict"
import test from "node:test"

import { isExpectedHostFinding } from "./doctor-policy.mjs"

const blogRoot = "/repo/apps/web/src/content/blog"

test("accepts only the layout-provided H1 finding for blog Markdown", () => {
  assert.equal(
    isExpectedHostFinding({
      source: "integrity",
      severity: "warning",
      code: "CB_H1_MISSING",
      file: `${blogRoot}/en/guide.md`,
      message: "page has no level-one heading",
    }),
    true
  )
  assert.equal(
    isExpectedHostFinding({
      source: "integrity",
      severity: "warning",
      code: "CB_H1_MISSING",
      file: "/repo/README.md",
      message: "page has no level-one heading",
    }),
    false
  )
})

test("accepts intentional English-to-French fallback coverage", () => {
  assert.equal(
    isExpectedHostFinding({
      source: "integrity",
      severity: "warning",
      code: "CB_LOCALE_KEY_INCOMPLETE",
      file: `${blogRoot}/en/guide.md`,
      message: 'key "guide" is missing locale variant(s): fr',
    }),
    true
  )
  assert.equal(
    isExpectedHostFinding({
      source: "integrity",
      severity: "warning",
      code: "CB_LOCALE_KEY_INCOMPLETE",
      file: `${blogRoot}/fr/guide.md`,
      message: 'key "guide" is missing locale variant(s): en',
    }),
    false
  )
})

test("accepts only the known typed glossary route", () => {
  assert.equal(
    isExpectedHostFinding({
      source: "integrity",
      severity: "warning",
      code: "CB_INTERNAL_URL_UNRESOLVED",
      file: `${blogRoot}/en/ship-a-pseo-section.md`,
      message:
        'Internal URL "/glossary/" does not match a scanned content page',
    }),
    true
  )
  assert.equal(
    isExpectedHostFinding({
      source: "integrity",
      severity: "warning",
      code: "CB_INTERNAL_URL_UNRESOLVED",
      file: `${blogRoot}/en/ship-a-pseo-section.md`,
      message: 'Internal URL "/missing/" does not match a scanned content page',
    }),
    false
  )
})

test("rejects every unrelated Doctor finding", () => {
  assert.equal(
    isExpectedHostFinding({
      source: "links",
      severity: "warning",
      code: "CB_LINK_DANGLING",
      file: `${blogRoot}/en/guide.md`,
      message: "missing target",
    }),
    false
  )

  assert.equal(
    isExpectedHostFinding({
      source: "integrity",
      severity: "error",
      code: "CB_H1_MISSING",
      file: `${blogRoot}/en/guide.md`,
      message: "page has no level-one heading",
    }),
    false
  )
})
