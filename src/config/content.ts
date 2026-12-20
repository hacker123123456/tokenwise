import { ListPlus, SlidersHorizontal, ChartSpline } from "lucide-react";

export const hero = {
  headline: ["Spend smarter", "on AI."],
  subheadline: "Compare LLM costs by workload and see how much you could save each month with batching, caching or a different model.",
  cta: "Enter workloads",
} as const;

export const steps = [
  { icon: ListPlus, title: "Describe your workload", text: "Start with your model, monthly request volume and average token counts." },
  { icon: SlidersHorizontal, title: "Set your requirements", text: "Flag tasks that need high quality, repeat prompts or can wait for batch processing." },
  { icon: ChartSpline, title: "Compare your options", text: "Review projected costs for each task and decide which changes are worth testing." },
] as const;

export const levers = [
  ["Model downgrade", "Try a smaller model for simpler tasks."],
  ["Prompt caching", "Reuse repeated instructions where providers discount cached input."],
  ["Batch pricing", "Group jobs that can wait for a response."],
  ["Routing", "Match each request to a model that meets its quality requirements."],
  ["Committed capacity", "Compare on-demand rates with a hypothetical commitment discount."],
] as const;
