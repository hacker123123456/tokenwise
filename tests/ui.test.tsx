import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { Input, Select, TextArea } from "@/components/ui/form-controls";
import { Button } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";

it("joins optional classes in order", () => {
  expect(cn("one", false, "", undefined, "two", null)).toBe("one two");
  expect(cn()).toBe("");
});

it.each([
  ["input", Input], ["select", Select], ["textarea", TextArea],
] as const)("associates %s with its label, hint, external description and error", (tag, Control) => {
  const html = renderToStaticMarkup(
    <Control id="task" label="Task" hint="Use a short name" error="Required"
      aria-invalid={false} aria-describedby="help task-hint" disabled />
  );
  expect(html).toContain('for="task"');
  const element = html.match(new RegExp(`<${tag} [^>]*>`))?.[0];
  expect(element).toContain('id="task"');
  expect(element).toContain('aria-describedby="help task-hint task-error"');
  expect(element).toContain('aria-invalid="true"');
  expect(element).toContain('disabled=""');
  expect(html).toContain('id="task-hint"');
  expect(html).toContain('id="task-error"');
  expect(html).toContain('role="alert"');
  expect(html).toContain(">Required</p>");
});

it("omits absent descriptions and preserves select options", () => {
  const html = renderToStaticMarkup(<Select label="Task" id="task"><option>Review</option></Select>);
  expect(html).toContain("<option>Review</option>");
  expect(html).not.toContain("aria-describedby");
  expect(html).not.toContain('aria-invalid="true"');
});

it("keeps the button label and prevents activation while loading", () => {
  const html = renderToStaticMarkup(<Button loading disabled={false}>Save</Button>);
  expect(html).toContain('type="button"');
  expect(html).toContain('aria-busy="true"');
  expect(html).toContain('disabled=""');
  expect(html).toContain("Save</button>");
});
