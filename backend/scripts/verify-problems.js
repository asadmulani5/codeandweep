// Runs a known-correct reference solution for every problem through the real
// judge (and so the real Docker sandbox). Fails if any test does not pass.
// Reference solutions live here only; problems.js and the API never see them.
import { problems } from "../problems.js";
import { judge } from "../judge.js";

const references = {
  "two-sum": `
def two_sum(nums, target):
    seen = {}
    for i, n in enumerate(nums):
        if target - n in seen:
            return [seen[target - n], i]
        seen[n] = i
`,
  "valid-parentheses": `
def is_valid(s):
    pairs = {")": "(", "]": "[", "}": "{"}
    stack = []
    for c in s:
        if c in pairs:
            if not stack or stack.pop() != pairs[c]:
                return False
        else:
            stack.append(c)
    return not stack
`,
  "contains-duplicate": `
def contains_duplicate(nums):
    return len(set(nums)) != len(nums)
`,
  "valid-anagram": `
from collections import Counter
def is_anagram(s, t):
    return Counter(s) == Counter(t)
`,
  "best-time-to-buy-and-sell-stock": `
def max_profit(prices):
    best, low = 0, float("inf")
    for p in prices:
        low = min(low, p)
        best = max(best, p - low)
    return best
`,
  "maximum-subarray": `
def max_sub_array(nums):
    best = cur = nums[0]
    for n in nums[1:]:
        cur = max(n, cur + n)
        best = max(best, cur)
    return best
`,
  "binary-search": `
def search(nums, target):
    lo, hi = 0, len(nums) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if nums[mid] == target:
            return mid
        if nums[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1
`,
  "merge-intervals": `
def merge(intervals):
    out = []
    for start, end in sorted(intervals):
        if out and start <= out[-1][1]:
            out[-1][1] = max(out[-1][1], end)
        else:
            out.append([start, end])
    return out
`,
};

let failed = false;

for (const id of Object.keys(references)) {
  if (!problems[id]) {
    console.log(`FAIL  ${id}: reference exists but no such problem`);
    failed = true;
  }
}

for (const [id, problem] of Object.entries(problems)) {
  const ref = references[id];
  if (!ref) {
    console.log(`FAIL  ${id}: no reference solution`);
    failed = true;
    continue;
  }
  if (problem.tests.length < 6) {
    console.log(`FAIL  ${id}: only ${problem.tests.length} tests (need at least 6)`);
    failed = true;
    continue;
  }

  const result = await judge(problem, ref);
  if (result.status === "accepted") {
    console.log(`ok    ${id}: ${result.passed}/${result.total}`);
  } else {
    failed = true;
    console.log(`FAIL  ${id}: ${result.status} ${result.passed ?? 0}/${result.total ?? "?"}`);
    result.results?.forEach((r, i) => {
      if (!r.passed) {
        console.log(`        test ${i + 1}: ${r.error ?? r.output}, expected ${JSON.stringify(problem.tests[i].expected)}`);
      }
    });
    if (result.stderr) console.log(result.stderr);
  }
}

process.exit(failed ? 1 : 0);
