/* A change with a toast that can take it back. */

import { t } from "./i18n";
import { commit, getState, undo } from "./store";
import { toast } from "./toast";
import type { Library } from "./types";

export function apply(next: Library, label: string, notice?: { title: string; description?: string; kind?: "success" | "info" | "warning" }) {
  commit(next, label);
  if (!notice) return;
  const depth = getState().past.length;
  toast({
    kind: notice.kind ?? "success",
    title: notice.title,
    description: notice.description,
    action: {
      label: t("Undo"),
      run: () => {
        // Only this change: if more came after it, Ctrl+Z walks back through them in order.
        if (getState().past.length === depth) undo();
        else toast({ kind: "info", title: t("Other changes came after this one"), description: t("Press Ctrl+Z to undo them one by one.") });
      },
    },
  });
}
