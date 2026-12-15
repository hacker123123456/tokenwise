import { catalogue } from "./data";
import { providers, type Model, type ProviderId } from "./types";

export type ModelId = (typeof catalogue)[number]["id"];
export const listProviders = () => Object.keys(providers) as ProviderId[];
export const modelsFor = (provider: string): Model[] =>
  catalogue.filter(model => model.provider === provider);
export const modelById = (id: string): Model | undefined =>
  catalogue.find(model => model.id === id);
export const compatible = (provider: string, id: string) =>
  modelById(id)?.provider === provider;
export const pricingFor = (id: string) => modelById(id)?.pricing;
export const cacheAvailability = (id: string) => pricingFor(id)?.[0]?.cache.status ?? "unknown";
export const batchAvailability = (id: string) => pricingFor(id)?.[0]?.batch.status ?? "unknown";
export const verified = (id: string) => modelById(id)?.source.status === "verified";
