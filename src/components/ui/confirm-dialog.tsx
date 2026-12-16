import { useEffect, useId, useRef } from "react";
import { Button } from "./button";

export type Confirmation = {
  title: string;
  description: string;
  confirmLabel: string;
  confirm: () => void;
  append?: { disabled: boolean; run: () => void };
};

export function ConfirmDialog({ action, dismiss }: { action: Confirmation; dismiss: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();

  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  function finish(run?: () => void) {
    ref.current?.close();
    dismiss();
    run?.();
  }

  return (
    <dialog ref={ref} role="alertdialog" aria-modal="true" aria-labelledby={id}
      aria-describedby={id + "-description"} onCancel={event => { event.preventDefault(); finish(); }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-white p-6 text-slate-900 shadow-xl backdrop:bg-slate-900/50">
      <h2 id={id} className="mt-0 text-xl tracking-tight md:text-xl">{action.title}</h2>
      <p id={id + "-description"} className="mt-2 text-slate-700 wrap-anywhere">{action.description}</p>
      <div className="mt-6 flex flex-wrap justify-end gap-2">
        <Button variant="ghost" onClick={() => finish()}>Cancel</Button>
        {action.append && (
          <Button disabled={action.append.disabled} onClick={() => finish(action.append?.run)}>
            Append example
          </Button>
        )}
        <Button variant="secondary" onClick={() => finish(action.confirm)}>{action.confirmLabel}</Button>
      </div>
    </dialog>
  );
}
