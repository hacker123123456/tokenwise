import { cache } from "react";
import { reportRepository } from "./index";

// React memoizes within the page render only. Image requests recheck visibility.
export const readShared = cache(async (key: string) => {
  const result = await reportRepository().shared(key);
  if (result.ok && result.value && Date.parse(result.value.expires) <= Date.now()) {
    return { ok: true, value: null } as const;
  }
  return result;
});
