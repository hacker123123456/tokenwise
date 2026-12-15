import type { ComponentProps } from "react";
import { cn } from "./cn";

export function Container({ className, ...props }: ComponentProps<"div">) {
  return <div {...props} className={cn("mx-auto w-[90%] max-w-6xl", className)} />;
}
