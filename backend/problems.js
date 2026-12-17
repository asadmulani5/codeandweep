export const problems = {
  "two-sum": {
    title: "Two Sum",
    difficulty: "Easy",
    // Mistake tags this problem is good practice for (used by "Practice next").
    skills: ["wrong-data-structure", "time-complexity", "edge-cases"],
    functionName: "two_sum",
    description:
      "Given a list of integers nums and an integer target, return the indices of the two numbers that add up to target, in ascending order. Exactly one valid pair exists, and you may not use the same element twice.",
    starterCode: "def two_sum(nums, target):\n    # write your solution here\n    pass\n",
    tests: [
      { input: [[2, 7, 11, 15], 9], expected: [0, 1] },
      { input: [[3, 2, 4], 6], expected: [1, 2] },
      { input: [[3, 3], 6], expected: [0, 1] },
      { input: [[1, 5, 9, 14], 23], expected: [2, 3] },
      { input: [[-3, 4, 3, 90], 0], expected: [0, 2] },
      { input: [[0, 4, 3, 0], 0], expected: [0, 3] },
    ],
  },

  "valid-parentheses": {
    title: "Valid Parentheses",
    difficulty: "Easy",
    // Mistake tags this problem is good practice for (used by "Practice next").
    skills: ["wrong-data-structure", "missing-early-return", "edge-cases"],
    functionName: "is_valid",
    description:
      "Given a string s containing only the characters ( ) { } [ ], return True if the brackets are valid, otherwise False. Brackets are valid when every opener is closed by the same type of bracket, in the correct order. An empty string is valid.",
    starterCode: "def is_valid(s):\n    # write your solution here\n    pass\n",
    tests: [
      { input: ["()"], expected: true },
      { input: ["()[]{}"], expected: true },
      { input: ["(]"], expected: false },
      { input: ["([)]"], expected: false },
      { input: ["{[]}"], expected: true },
      { input: [""], expected: true },
      { input: ["("], expected: false },
      { input: ["]"], expected: false },
      { input: ["(("], expected: false },
    ],
  },

  "contains-duplicate": {
    title: "Contains Duplicate",
    difficulty: "Easy",
    // Mistake tags this problem is good practice for (used by "Practice next").
    skills: ["wrong-data-structure", "time-complexity", "space-complexity"],
    functionName: "contains_duplicate",
    description:
      "Given a list of integers nums, return True if any value appears at least twice, and False if every element is distinct. The list may be empty.",
    starterCode: "def contains_duplicate(nums):\n    # write your solution here\n    pass\n",
    tests: [
      { input: [[1, 2, 3, 1]], expected: true },
      { input: [[1, 2, 3, 4]], expected: false },
      { input: [[]], expected: false },
      { input: [[5]], expected: false },
      { input: [[2, 2]], expected: true },
      { input: [[-1, -1]], expected: true },
      { input: [[-1, 1]], expected: false },
      { input: [[1, 1, 1, 3, 3, 4, 3, 2, 4, 2]], expected: true },
    ],
  },

  "valid-anagram": {
    title: "Valid Anagram",
    difficulty: "Easy",
    // Mistake tags this problem is good practice for (used by "Practice next").
    skills: ["wrong-data-structure", "input-validation", "space-complexity"],
    functionName: "is_anagram",
    description:
      "Given two strings s and t, return True if t is an anagram of s (the same characters with the same counts, in any order), otherwise False. The comparison is case-sensitive. Either string may be empty.",
    starterCode: "def is_anagram(s, t):\n    # write your solution here\n    pass\n",
    tests: [
      { input: ["anagram", "nagaram"], expected: true },
      { input: ["rat", "car"], expected: false },
      { input: ["", ""], expected: true },
      { input: ["a", "a"], expected: true },
      { input: ["a", "ab"], expected: false },
      { input: ["aab", "abb"], expected: false },
      { input: ["ab", "ba"], expected: true },
      { input: ["Ab", "ab"], expected: false },
    ],
  },

  "best-time-to-buy-and-sell-stock": {
    title: "Best Time to Buy and Sell Stock",
    difficulty: "Easy",
    // Mistake tags this problem is good practice for (used by "Practice next").
    skills: ["time-complexity", "edge-cases", "incorrect-logic"],
    functionName: "max_profit",
    description:
      "Given a list prices where prices[i] is a stock's price on day i, return the maximum profit from buying on one day and selling on a later day. If no profit is possible, return 0. The list may be empty.",
    starterCode: "def max_profit(prices):\n    # write your solution here\n    pass\n",
    tests: [
      { input: [[7, 1, 5, 3, 6, 4]], expected: 5 },
      { input: [[7, 6, 4, 3, 1]], expected: 0 },
      { input: [[]], expected: 0 },
      { input: [[5]], expected: 0 },
      { input: [[1, 2]], expected: 1 },
      { input: [[2, 4, 1]], expected: 2 },
      { input: [[3, 3, 3]], expected: 0 },
      { input: [[3, 2, 6, 5, 0, 3]], expected: 4 },
    ],
  },

  "maximum-subarray": {
    title: "Maximum Subarray",
    difficulty: "Medium",
    // Mistake tags this problem is good practice for (used by "Practice next").
    skills: ["incorrect-logic", "edge-cases", "time-complexity"],
    functionName: "max_sub_array",
    description:
      "Given a non-empty list of integers nums, return the largest sum of any contiguous, non-empty subarray. If every number is negative, the answer is the largest (least negative) single element.",
    starterCode: "def max_sub_array(nums):\n    # write your solution here\n    pass\n",
    tests: [
      { input: [[-2, 1, -3, 4, -1, 2, 1, -5, 4]], expected: 6 },
      { input: [[1]], expected: 1 },
      { input: [[5, 4, -1, 7, 8]], expected: 23 },
      { input: [[-1]], expected: -1 },
      { input: [[-3, -2, -1]], expected: -1 },
      { input: [[-2, -1]], expected: -1 },
      { input: [[0, 0]], expected: 0 },
      { input: [[2, -1, 2]], expected: 3 },
    ],
  },

  "binary-search": {
    title: "Binary Search",
    difficulty: "Easy",
    // Mistake tags this problem is good practice for (used by "Practice next").
    skills: ["off-by-one", "edge-cases", "missing-early-return"],
    functionName: "search",
    description:
      "Given a list nums of distinct integers sorted in ascending order and an integer target, return the index of target in nums, or -1 if it is not present. Aim for O(log n) time. The list may be empty.",
    starterCode: "def search(nums, target):\n    # write your solution here\n    pass\n",
    tests: [
      { input: [[-1, 0, 3, 5, 9, 12], 9], expected: 4 },
      { input: [[-1, 0, 3, 5, 9, 12], 2], expected: -1 },
      { input: [[], 5], expected: -1 },
      { input: [[5], 5], expected: 0 },
      { input: [[5], 3], expected: -1 },
      { input: [[1, 3], 3], expected: 1 },
      { input: [[1, 3], 1], expected: 0 },
      { input: [[-5, -3, 0], -3], expected: 1 },
    ],
  },

  "merge-intervals": {
    title: "Merge Intervals",
    difficulty: "Medium",
    // Mistake tags this problem is good practice for (used by "Practice next").
    skills: ["edge-cases", "incorrect-logic", "off-by-one"],
    functionName: "merge",
    description:
      "Given a list of intervals, where each interval is [start, end] with start <= end, merge all overlapping intervals and return the result sorted by start. Intervals that touch at an endpoint, such as [1, 4] and [4, 5], count as overlapping. The input may be unsorted or empty.",
    starterCode: "def merge(intervals):\n    # write your solution here\n    pass\n",
    tests: [
      { input: [[[1, 3], [2, 6], [8, 10], [15, 18]]], expected: [[1, 6], [8, 10], [15, 18]] },
      { input: [[[1, 4], [4, 5]]], expected: [[1, 5]] },
      { input: [[]], expected: [] },
      { input: [[[1, 2]]], expected: [[1, 2]] },
      { input: [[[5, 6], [1, 3], [2, 4]]], expected: [[1, 4], [5, 6]] },
      { input: [[[1, 10], [2, 3], [4, 5]]], expected: [[1, 10]] },
      { input: [[[-5, -2], [-3, 0]]], expected: [[-5, 0]] },
      { input: [[[1, 2], [3, 4]]], expected: [[1, 2], [3, 4]] },
      { input: [[[2, 3], [2, 3]]], expected: [[2, 3]] },
    ],
  },
};
