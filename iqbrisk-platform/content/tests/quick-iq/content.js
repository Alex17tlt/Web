window.TEST = {
  "ui": {
    "tag": "12 minutes",
    "title": "Quick <em>IQ</em> test",
    "sub": "15 questions on patterns, logic, numbers, words and shapes. Get an estimate of your IQ level and a profile of your strengths.",
    "questions": "questions",
    "minutes": "minutes",
    "areas": "skill areas",
    "start": "Start the test",
    "rules": [
      "Questions get harder as you go.",
      "Work alone, without a calculator.",
      "You can skip a question, but you cannot go back.",
      "When the timer reaches zero, the test ends."
    ],
    "disclaimer": "This quick test gives an approximate estimate on a scale where 100 is average. It is not a standardised or clinical IQ assessment and has not been normed on a large population. Take it as a quick snapshot for practice.",
    "domains": {
      "num": "Numbers",
      "logic": "Logic",
      "verb": "Words",
      "vis": "Visual reasoning"
    },
    "skip": "Skip",
    "next": "Next",
    "finish": "See my result",
    "timeout": "Time is up. Here is your result for the questions you answered.",
    "yourIQ": "Your estimated IQ",
    "range": "Likely range: {lo}–{hi}",
    "higher": "Higher than about {p}% of people on this scale",
    "levels": [
      [
        130,
        "Very high"
      ],
      [
        115,
        "High"
      ],
      [
        100,
        "Above average"
      ],
      [
        85,
        "Average"
      ],
      [
        0,
        "Below average"
      ]
    ],
    "correct": "Correct answers",
    "time": "Time",
    "strongest": "Strongest area",
    "profile": "Your profile",
    "review": "Review the answers",
    "answer": "Answer",
    "skipped": "skipped",
    "again": "Retake",
    "share": "Share result",
    "shareText": "I scored an estimated IQ of {iq} on the IQBrisk quick test. Can you beat it? iqbrisk.com",
    "copied": "Copied to clipboard"
  },
  "q": [
    {
      "d": "num",
      "w": 1,
      "q": "Which number comes next?",
      "seq": "5, 11, 17, 23, ?",
      "opts": [
        "27",
        "28",
        "29",
        "31"
      ],
      "a": 2,
      "why": "+6 each time."
    },
    {
      "d": "verb",
      "w": 1,
      "q": "Pilot is to plane as captain is to …",
      "opts": [
        "ship",
        "sea",
        "crew",
        "uniform"
      ],
      "a": 0,
      "why": "A pilot commands a plane; a captain commands a ship."
    },
    {
      "d": "verb",
      "w": 1,
      "q": "Which word does not belong?",
      "opts": [
        "copper",
        "iron",
        "silver",
        "marble"
      ],
      "a": 3,
      "why": "Copper, iron and silver are metals; marble is a stone."
    },
    {
      "d": "num",
      "w": 1,
      "q": "A recipe for 4 people uses 300 g of flour. How much flour is needed for 10 people?",
      "opts": [
        "600 g",
        "700 g",
        "750 g",
        "800 g"
      ],
      "a": 2,
      "why": "75 g per person × 10 = 750 g."
    },
    {
      "d": "logic",
      "w": 1,
      "q": "Box A is heavier than box B but lighter than box C. Box D is lighter than box B. Which box is the lightest?",
      "opts": [
        "A",
        "B",
        "C",
        "D"
      ],
      "a": 3,
      "why": "Order from heaviest: C, A, B, D."
    },
    {
      "d": "num",
      "w": 2,
      "type": "grid",
      "q": "Which number replaces the question mark?",
      "cells": [
        "3",
        "5",
        "8",
        "4",
        "6",
        "10",
        "7",
        "2",
        "?"
      ],
      "opts": [
        "5",
        "9",
        "11",
        "14"
      ],
      "a": 1,
      "why": "In each row, the first two numbers add up to the third: 7 + 2 = 9."
    },
    {
      "d": "vis",
      "w": 2,
      "type": "clock",
      "q": "Which option completes the grid?",
      "why": "In every row the hand turns 45° clockwise from cell to cell. The bottom row starts pointing left, so the last cell points straight up."
    },
    {
      "d": "logic",
      "w": 2,
      "q": "All zemps are lirps. Some lirps are blue. No blue thing is round. Which statement must be true?",
      "opts": [
        "No zemp is round",
        "Some lirps are not round",
        "Some zemps are blue",
        "All lirps are round"
      ],
      "a": 1,
      "why": "The blue lirps cannot be round, so at least some lirps are not round. Nothing tells us whether any zemp is blue or round."
    },
    {
      "d": "num",
      "w": 2,
      "q": "Which number comes next?",
      "seq": "2, 5, 11, 23, 47, ?",
      "opts": [
        "71",
        "94",
        "95",
        "96"
      ],
      "a": 2,
      "why": "Double the number and add 1: 47 × 2 + 1 = 95."
    },
    {
      "d": "num",
      "w": 2,
      "q": "A phone loses 10% of its value every year. It is worth $500 today. What will it be worth in two years?",
      "opts": [
        "$400",
        "$405",
        "$410",
        "$450"
      ],
      "a": 1,
      "why": "After one year: $450. After two: 90% of $450 = $405. The loss is taken from the new value each time."
    },
    {
      "d": "vis",
      "w": 2,
      "type": "odd",
      "q": "Three of these are the same shape, only turned. Which one is different?",
      "why": "It is a mirror image of the others. No turn can produce it."
    },
    {
      "d": "vis",
      "w": 3,
      "type": "xor",
      "q": "Which option completes the grid?",
      "why": "In each row, the third square shows the dots that appear in exactly one of the first two squares. Dots that appear in both cancel out."
    },
    {
      "d": "num",
      "w": 3,
      "q": "What is the angle between the hour and minute hands of a clock at 9:30?",
      "opts": [
        "90°",
        "100°",
        "105°",
        "120°"
      ],
      "a": 2,
      "why": "At 9:30 the minute hand points at 6 (180°) and the hour hand is halfway between 9 and 10 (285°). 285 − 180 = 105°."
    },
    {
      "d": "num",
      "w": 3,
      "q": "Which number comes next?",
      "seq": "8, 12, 10, 15, 12, 18, ?",
      "opts": [
        "14",
        "16",
        "20",
        "21"
      ],
      "a": 0,
      "why": "Two sequences take turns: 8, 10, 12, 14 (+2) and 12, 15, 18 (+3). The next number belongs to the first one."
    },
    {
      "d": "logic",
      "w": 3,
      "q": "Anna is twice as old as Ben was when Anna was as old as Ben is now. Anna is 40. How old is Ben?",
      "opts": [
        "20",
        "25",
        "30",
        "35"
      ],
      "a": 2,
      "why": "If Ben is 30, then 10 years ago Anna was 30 and Ben was 20. Anna is now 40 = 2 × 20."
    }
  ]
};
