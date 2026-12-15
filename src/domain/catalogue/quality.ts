import type { ModelId } from "./index";
import type { Task } from "../workload";

export type QualityTier = "advanced" | "general" | "focused" | "unrated";
type Placement = {
  tier: QualityTier;
  evidence: "judgment" | "benchmark" | "missing";
  reason: string;
};

// Each placement uses the linked model card in data.ts. See MODEL_TIERS.md.
const judgment = (tier: QualityTier, reason: string): Placement => ({ tier, evidence: "judgment", reason });
const placements: Record<ModelId, Partial<Record<Task, Placement>>> = {
  "gpt-6.3-astra": {
    code: judgment("advanced", "Complex coding and iterative checking"),
    agent: judgment("advanced", "Persistent reasoning across tools"),
    rag: judgment("general", "Research workflows, retrieval accuracy untested"),
  },
  "gpt-6.2-sol": {
    code: judgment("general", "Everyday coding"),
    agent: judgment("general", "Tools and subagent delegation"),
    chat: judgment("general", "Everyday text work"),
  },
  "gpt-6-luna": { classification: judgment("focused", "Focused high-volume work") },
  "claude-fable-5-2": { agent: judgment("advanced", "Long-horizon reasoning") },
  "claude-opus-5-5": {
    code: judgment("advanced", "Long-running coding workflows"),
    agent: judgment("advanced", "Agentic software work"),
  },
  "claude-sonnet-5-5": {
    chat: judgment("general", "Balanced speed and capability"),
    summary: judgment("general", "Balanced text model, fidelity untested"),
  },
  "claude-haiku-5-5": {
    classification: judgment("focused", "Explicit extraction and classification positioning"),
    summary: judgment("focused", "High-volume summarisation positioning"),
  },
  "gemini-4-carbon": {
    code: judgment("advanced", "Complex software engineering"),
    agent: judgment("advanced", "Autonomous multi-step work"),
    rag: judgment("general", "Factual accuracy emphasis, no retrieval evaluation"),
  },
  "gemini-4-neon": {
    code: judgment("advanced", "Complex engineering"),
    summary: judgment("general", "Knowledge work with long context, fidelity untested"),
  },
  "gemini-4-hydrogen": {
    code: judgment("general", "Everyday development"),
    agent: judgment("general", "Routine agent workflows"),
  },
  "mistral-large-4-0": { agent: judgment("general", "Hybrid agentic reasoning") },
  "mistral-small-2603": { code: judgment("general", "Devstral integration") },
  "ministral-3b-2512": { chat: judgment("focused", "Compact instruction-following model") },
  "deepseek-v4-pro": { classification: judgment("focused", "JSON output support, accuracy untested") },
  "deepseek-flash": { agent: judgment("general", "December release evaluated computer interaction with a harness") },
  "openai/gpt-oss-120b": {
    code: { tier: "general", evidence: "benchmark", reason: "Groq reports SWE-Bench Verified, harness-dependent" },
    agent: judgment("general", "Multi-step reasoning and tool use"),
  },
  "qwen/qwen3.8-27b": { code: judgment("general", "Agentic coding preview only") },
  "llama-3.1-8b-instant": {
    classification: judgment("focused", "Groq lists automated data extraction"),
    summary: judgment("focused", "Groq lists large-scale summarisation"),
  },
  "openai/gpt-oss-20b": { agent: judgment("focused", "Compact tool-calling workflows") },
};

export function qualityFor(id: ModelId, task: Task): Placement {
  return placements[id][task] ?? { tier: "unrated", evidence: "missing", reason: "No placement established" };
}
