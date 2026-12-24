// Scores the real model on evals/behavior: npm run evals:ai. Needs GROQ_API_KEY and uses the free daily quota.
import { askDefender, askJudge, conclude, readDefence, readJudgments, type Question } from "../src/engine/judgment";
import { groq } from "../src/server/ai/groq";
import { AiError } from "../src/server/ai/provider";
import { behaviorCases } from "./behavior";

const provider = groq();
if (!provider) throw new Error("Set GROQ_API_KEY in .env.local first.");

let tokens = 0;
async function ask<T extends Question>(question: T) {
  for (;;) {
    try {
      const result = await provider!.ask(question, { maxOutputTokens: 1_500, signal: AbortSignal.timeout(60_000) });
      tokens += result.tokens;
      return result.answer as ReturnType<T["answer"]["parse"]>;
    } catch (error) {
      if (error instanceof AiError && error.reason === "INVALID_ANSWER") return undefined;
      const pause = error instanceof AiError ? error.retryAfterMs : undefined;
      if (pause === undefined || pause > 120_000) throw error;
      console.log(`Waiting ${Math.ceil(pause / 1000)} s for the free limit`);
      await new Promise((resolve) => setTimeout(resolve, pause));
    }
  }
}

const tally = { found: 0, missed: 0, wrong: 0, right: 0, unclear: 0 };
for (const { name, labels } of behaviorCases) {
  for (let start = 0; start < labels.length; start += 4) {
    const batch = labels.slice(start, start + 4);
    const items = batch.map(({ item }) => item!);
    const answer = await ask(askJudge(items));
    const judgments = answer ? readJudgments(items, answer) : [];
    const accused = items.flatMap((item, i) => (judgments[i]?.verdict === "contradicted" ? [{ item, judgment: judgments[i], i }] : []));
    if (accused.length > 0) {
      const defence = await ask(askDefender(accused));
      const defended = defence ? readDefence(accused.map(({ judgment }) => judgment), defence) : [];
      accused.forEach(({ i }, n) => (judgments[i] = defended[n]));
    }
    batch.forEach(({ text, contradicted }, i) => {
      const result = judgments[i] && conclude(items[i]!, judgments[i]);
      const outcome = result?.outcome ?? "NO ANSWER";
      if (outcome === "CONTRADICTED") tally[contradicted ? "found" : "wrong"]++;
      else if (contradicted) tally.missed++;
      else tally[outcome === "CONSISTENT" ? "right" : "unclear"]++;
      const isBad = contradicted !== (outcome === "CONTRADICTED");
      console.log(`${isBad ? "!!" : "ok"} ${name}: ${text} -> ${outcome}${result?.finding ? ` (${result.finding.explanation})` : ""}`);
    });
  }
}
const { found, wrong, missed } = tally;
console.log(tally, `precision ${(found / (found + wrong)).toFixed(2)}, recall ${(found / (found + missed)).toFixed(2)}, ${tokens} tokens`);
