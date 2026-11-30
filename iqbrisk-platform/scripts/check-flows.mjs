import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");

const quizPath = path.join(root, "content", "quiz.json");
const flowsPath = path.join(root, "content", "quiz-flows.json");

const quiz = JSON.parse(fs.readFileSync(quizPath, "utf8"));
const flowsData = fs.existsSync(flowsPath) ? JSON.parse(fs.readFileSync(flowsPath, "utf8")) : {};

const questionIds = new Set((quiz.questions || []).map((q) => q.id));
const nonQuizScreens = new Set([
  "mword", "mnum1", "lk1", "mnum2", "half", "lk2", "mshp",
  "form", "mnum3", "almost", "lk3", "lk4", "edu", "confirm"
]);
const tailScreens = new Set(["analyzing", "email", "offer", "done"]);

const memoryCouplings = {
  q06: "mnum1",
  q14: "mnum2",
  q21: "mshp",
  q28: "mnum3",
  q33: "mword",
};

const allFlows = {};
if (quiz.order) {
  allFlows.default = { name: "Default (quiz.json order)", order: quiz.order };
}
if (quiz.flows) {
  Object.assign(allFlows, quiz.flows);
}
if (flowsData.flows) {
  Object.assign(allFlows, flowsData.flows);
}

let hasErrors = false;

console.log("Checking quiz flows...\n");

for (const [flowId, flow] of Object.entries(allFlows)) {
  const order = flow.order;
  const name = flow.name || flowId;
  console.log(`[Flow: ${flowId}] "${name}" (${(order || []).length} steps)`);

  if (!Array.isArray(order) || order.length === 0) {
    console.error(`  ERROR: Order is empty or not an array.`);
    hasErrors = true;
    continue;
  }

  const seen = new Set();
  const indices = new Map();
  let questions = 0;

  order.forEach((id, idx) => {
    if (seen.has(id)) {
      console.error(`  ERROR: Duplicate step "${id}" at position ${idx + 1}`);
      hasErrors = true;
    }
    seen.add(id);
    indices.set(id, idx);

    if (questionIds.has(id)) {
      questions++;
    } else if (!nonQuizScreens.has(id) && !tailScreens.has(id)) {
      console.error(`  ERROR: Unknown screen/question ID "${id}" at position ${idx + 1}`);
      hasErrors = true;
    }
  });

  if (questions === 0) {
    console.error(`  ERROR: Flow contains no questions.`);
    hasErrors = true;
  }

  for (const [qId, pId] of Object.entries(memoryCouplings)) {
    const qIdx = indices.get(qId);
    const pIdx = indices.get(pId);
    if (qIdx !== undefined) {
      if (pIdx === undefined) {
        console.error(`  ERROR: Question "${qId}" requires memory prompt "${pId}", but "${pId}" is missing.`);
        hasErrors = true;
      } else if (pIdx >= qIdx) {
        console.error(
          `  ERROR: Question "${qId}" (pos ${qIdx + 1}) appears before its memory prompt "${pId}" (pos ${pIdx + 1}).`
        );
        hasErrors = true;
      }
    } else if (pIdx !== undefined) {
      console.warn(`  WARNING: Memory prompt "${pId}" is present, but question "${qId}" is not in this flow.`);
    }
  }

  console.log(`  Passed with ${questions} scored questions.`);
}

if (hasErrors) {
  console.error("\nFlow validation FAILED. Fix the errors above before deploying.");
  process.exit(1);
} else {
  console.log("\nAll flows validated successfully!");
}
