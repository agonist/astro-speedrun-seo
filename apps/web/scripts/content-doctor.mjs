import { spawnSync } from "node:child_process"

import { isExpectedHostFinding } from "./doctor-policy.mjs"

const result = spawnSync("contentbit", ["doctor", "--json", "--strict-seo"], {
  cwd: process.cwd(),
  encoding: "utf8",
})

if (result.error) throw result.error

let report
try {
  report = JSON.parse(result.stdout)
} catch {
  process.stderr.write(result.stderr)
  process.stderr.write(result.stdout)
  process.exit(result.status ?? 1)
}

const expected = report.findings.filter(isExpectedHostFinding)
const unexpected = report.findings.filter(
  (finding) => !isExpectedHostFinding(finding)
)

console.log("contentbit doctor policy")
console.log(`  Files               ${report.files}`)
console.log(`  Expected host facts ${expected.length}`)
console.log(`  Unexpected findings ${unexpected.length}`)

for (const finding of unexpected) {
  console.error(
    `${finding.file}:${finding.line ?? 1}:${finding.column ?? 1} ${finding.severity} ${finding.code} ${finding.message}`
  )
  if (finding.hint) console.error(`  hint: ${finding.hint}`)
}

if (result.status !== 0 || unexpected.length > 0) process.exit(1)
