export const tasks = {
  chat: "Chat", classification: "Classification / extraction", summary: "Summarisation",
  code: "Code generation", rag: "RAG / Q&A", agent: "Agentic / multi-step",
} as const;
export const requirements = {
  frontier: "Must stay frontier", good: "Good enough is fine", budget: "Cheapest that works",
} as const;
export type Task = keyof typeof tasks;
export type QualityRequirement = keyof typeof requirements;
export const maxLines = 20;
