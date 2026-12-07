window.TEST = {
  "ui": {
    "tag": "10 minutes · 13 questions",
    "title": "Working <em>memory capacity</em> test",
    "sub": "Thirteen progressive challenges on active sequence recall, position swaps, and mental manipulation under cognitive load (WMI).",
    "questions": "questions",
    "minutes": "minutes",
    "areas": "skill areas",
    "start": "Start the test",
    "rules": [
      "Questions start with simple recall and progress to multi-step mental manipulation.",
      "Solve entirely in your head without writing down notes.",
      "You can skip a question, but you cannot go back.",
      "When the timer reaches zero, the test ends."
    ],
    "disclaimer": "Your memory score indicates your operational working memory capacity and mental buffer efficiency under timed conditions. It is a cognitive self-understanding assessment.",
    "domains": {
      "span": "Memory span & recall",
      "reorder": "Sequence manipulation",
      "exec": "Executive tracking & swaps"
    },
    "tips": {
      "span": "Chunk sequences into pairs (e.g. 48 and 27) rather than memorizing individual digits.",
      "reorder": "To reverse a sequence, anchor the final element immediately and scan backwards in your mind.",
      "exec": "In multi-step swap puzzles, track only the target object rather than trying to follow all items at once."
    },
    "skip": "Skip",
    "next": "Next",
    "finish": "See my result",
    "timeout": "Time is up. Here is your result for the questions you answered.",
    "yourScore": "Your working memory score",
    "levels": [
      [85, "Exceptional", "Outstanding active buffer capacity; you manipulate complex multi-step information with ease."],
      [70, "Superior", "Strong central executive control and mental sorting capabilities."],
      [50, "Solid", "Reliable working memory span. Multi-step relational tracking is your next area for training."],
      [30, "Developing", "Good direct recall. Practice with mental reversals and swap tracking will increase your mental bandwidth."],
      [0, "Foundation", "Starting point. Focus on chunking strategies to hold larger sequences without overload."]
    ],
    "correct": "Correct answers",
    "time": "Time",
    "strongest": "Strongest area",
    "profile": "Your cognitive profile",
    "review": "Review the answers",
    "answer": "Answer",
    "skipped": "skipped",
    "again": "Retake test",
    "share": "Share result",
    "shareText": "I scored {score}% on the IQBrisk Working Memory Capacity Test! Can you beat it? iqbrisk.com",
    "copied": "Copied to clipboard"
  },
  "q": [
    {
      "d": "span",
      "w": 1,
      "q": "Read and memorize this sequence: 4 - 8 - 2 - 7. Which option reproduces it in the exact same forward order?",
      "seq": "4 — 8 — 2 — 7",
      "opts": [
        "4 — 8 — 2 — 7",
        "4 — 2 — 8 — 7",
        "7 — 2 — 8 — 4",
        "4 — 8 — 7 — 2"
      ],
      "a": 0,
      "why": "The sequence shown was 4 - 8 - 2 - 7."
    },
    {
      "d": "reorder",
      "w": 1,
      "q": "Mentally reverse this 3-digit sequence: 5 - 1 - 9. What is it in reverse order?",
      "seq": "5 — 1 — 9",
      "opts": [
        "9 — 1 — 5",
        "9 — 5 — 1",
        "1 — 9 — 5",
        "5 — 9 — 1"
      ],
      "a": 0,
      "why": "Reversing 5 - 1 - 9 yields 9 - 1 - 5."
    },
    {
      "d": "exec",
      "w": 1,
      "q": "Three cups are in a row: Left has a Coin, Middle has a Ring, Right has a Key. You swap Left and Right. What is now on the Left?",
      "box": "Left: [ Coin ] · Middle: [ Ring ] · Right: [ Key ]<br><br>Swap: Left ↔ Right",
      "opts": [
        "Key",
        "Coin",
        "Ring",
        "Empty"
      ],
      "a": 0,
      "why": "The Key was on the Right. Swapping Left and Right places the Key on the Left."
    },
    {
      "d": "span",
      "w": 1,
      "q": "Look at this sequence of four items: K - 3 - B - 8. What is the 3rd character?",
      "seq": "K — 3 — B — 8",
      "opts": [
        "B",
        "3",
        "K",
        "8"
      ],
      "a": 0,
      "why": "Position 1 is K, position 2 is 3, position 3 is B, and position 4 is 8."
    },
    {
      "d": "reorder",
      "w": 2,
      "q": "Mentally reverse this mixed sequence: T - 2 - M - 6. What is the reversed sequence?",
      "seq": "T — 2 — M — 6",
      "opts": [
        "6 — M — 2 — T",
        "6 — 2 — M — T",
        "T — M — 2 — 6",
        "M — 6 — T — 2"
      ],
      "a": 0,
      "why": "Reading backwards from right to left gives 6, then M, then 2, then T: 6 - M - 2 - T."
    },
    {
      "d": "exec",
      "w": 2,
      "q": "Three boxes: Box A (Red), Box B (Green), Box C (Blue).<br>Step 1: Swap Box A and Box B.<br>Step 2: Swap Box B and Box C.<br>Which box now holds the Red ball?",
      "box": "Initial: [A: Red] [B: Green] [C: Blue]<br>1. Swap A ↔ B<br>2. Swap B ↔ C",
      "opts": [
        "Box C",
        "Box B",
        "Box A",
        "None"
      ],
      "a": 0,
      "why": "After Step 1 (A ↔ B), Red moves to Box B. After Step 2 (B ↔ C), Red moves to Box C."
    },
    {
      "d": "span",
      "w": 2,
      "q": "A five-number set was shown: 7, 2, 9, 4, 1. It is re-arranged below with one number missing. Which number was dropped?",
      "box": "Original set: 7, 2, 9, 4, 1<br>New arrangement: 9, 1, 7, 2",
      "opts": [
        "4",
        "2",
        "7",
        "9"
      ],
      "a": 0,
      "why": "Comparing the two sets, 4 is present in the original set but missing in the second."
    },
    {
      "d": "reorder",
      "w": 2,
      "q": "Sort this mixed stream mentally: F - 4 - R - 9 - B. Place all digits first in their order of appearance, followed by all letters in their order of appearance:",
      "seq": "F — 4 — R — 9 — B",
      "opts": [
        "4 — 9 — F — R — B",
        "9 — 4 — F — R — B",
        "4 — 9 — B — F — R",
        "F — R — B — 4 — 9"
      ],
      "a": 0,
      "why": "Digits in order: 4, 9. Letters in order: F, R, B. Combined: 4 - 9 - F - R - B."
    },
    {
      "d": "exec",
      "w": 2,
      "q": "Start with the number 12. Add 5. (Ignore the word 'DIAMOND'). Subtract 3. What is the resulting number?",
      "box": "12 + 5 → [ DIAMOND ] → − 3 = ?",
      "opts": [
        "14",
        "15",
        "17",
        "12"
      ],
      "a": 0,
      "why": "12 + 5 = 17. The distractor 'DIAMOND' is filtered out. 17 − 3 = 14."
    },
    {
      "d": "reorder",
      "w": 3,
      "q": "Mentally reverse this 5-element sequence: 8 - J - 3 - P - 5. What is the reversed sequence?",
      "seq": "8 — J — 3 — P — 5",
      "opts": [
        "5 — P — 3 — J — 8",
        "5 — 3 — P — J — 8",
        "8 — P — 3 — J — 5",
        "P — 5 — 3 — J — 8"
      ],
      "a": 0,
      "why": "Reading from end to start: 5, P, 3, J, 8 gives 5 - P - 3 - J - 8."
    },
    {
      "d": "exec",
      "w": 3,
      "q": "Four pedestals in a row: 1: Gold, 2: Silver, 3: Bronze, 4: Ruby.<br>Move 1: Swap 1 and 3.<br>Move 2: Swap 2 and 4.<br>Move 3: Swap 3 and 4.<br>Which pedestal holds the Gold medal at the end?",
      "box": "Pedestals: [1: Gold] [2: Silver] [3: Bronze] [4: Ruby]<br>1. Swap 1 ↔ 3<br>2. Swap 2 ↔ 4<br>3. Swap 3 ↔ 4",
      "opts": [
        "Pedestal 4",
        "Pedestal 1",
        "Pedestal 2",
        "Pedestal 3"
      ],
      "a": 0,
      "why": "Track only Gold: Start at 1. Move 1 (1 ↔ 3) puts Gold at 3. Move 2 (2 ↔ 4) doesn't affect 3. Move 3 (3 ↔ 4) moves Gold to Pedestal 4."
    },
    {
      "d": "span",
      "w": 3,
      "q": "Memorize this 2×2 grid layout: Top-Left: 3 (Red), Top-Right: 8 (Blue), Bottom-Left: 5 (Blue), Bottom-Right: 2 (Red). What is the number in the Bottom-Left cell?",
      "box": "┌─────────────┬─────────────┐<br>│ 3 (Red)     │ 8 (Blue)    │<br>├─────────────┼─────────────┤<br>│ 5 (Blue)    │ 2 (Red)     │<br>└─────────────┴─────────────┘",
      "opts": [
        "5",
        "8",
        "3",
        "2"
      ],
      "a": 0,
      "why": "The Bottom-Left cell contains 5 (Blue)."
    },
    {
      "d": "exec",
      "w": 3,
      "q": "Five runners are in order: 1st: A, 2nd: B, 3rd: C, 4th: D, 5th: E.<br>• Runner D overtakes C.<br>• Runner E passes two runners.<br>• Runner A drops back two positions.<br>Who is currently in 2nd place?",
      "box": "Start: [1: A] [2: B] [3: C] [4: D] [5: E]<br>• D overtakes C<br>• E passes two runners<br>• A drops back two positions",
      "opts": [
        "Runner E",
        "Runner B",
        "Runner D",
        "Runner A"
      ],
      "a": 0,
      "why": "Start: A, B, C, D, E. D overtakes C → A, B, D, C, E. E passes two runners (passes C and D) → A, B, E, D, C. A drops back two positions (behind B and E) → B, E, A, D, C. Runner E is now in 2nd place."
    }
  ]
};
