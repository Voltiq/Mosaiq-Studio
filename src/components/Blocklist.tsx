import { useMemo, useState } from "react";
import { Ban, Globe, Undo2 } from "lucide-react";
import { apply } from "../lib/edit";
import { locale, t } from "../lib/i18n";
import * as L from "../lib/library";
import { useStore } from "../lib/store";
import { toast } from "../lib/toast";
import { compareNames } from "../lib/utils";
import { Button } from "./ui/Button";
import { EmptyState } from "./ui/Feedback";

/**
 * Unsubscribed: addresses (or whole domains) that never go into a list again. Adding one
 * takes it out of every list right away; pasting, typing and every import leave it out.
 */
export function BlocklistPanel({ query }: { query: string }) {
  const { library } = useStore();
  const [text, setText] = useState("");
  const entries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...library.blocked].filter((b) => !q || b.email.includes(q)).sort((a, b) => compareNames(a.email.replace(/^@/, ""), b.email.replace(/^@/, "")));
  }, [library.blocked, query]);
  const parts = text.split(/[\s,;]+/).filter(Boolean);
  const valid = parts.map(L.blockEntry).filter((e): e is string => !!e);

  function add() {
    if (!valid.length) return;
    const r = L.block(library, valid);
    setText("");
    if (!r.added) {
      toast({ kind: "info", title: t("Already unsubscribed") });
      return;
    }
    apply(r.lib, t("Unsubscribe"), {
      title: r.added === 1 ? t("1 entry added to the unsubscribed") : t("{0} entries added to the unsubscribed", r.added),
      description: r.removed === 1 ? t("1 address was taken out of your lists.") : r.removed ? t("{0} addresses were taken out of your lists.", r.removed) : undefined,
    });
  }

  function remove(email: string) {
    apply(L.unblock(library, [email]), t("Allow again"), {
      title: t("{0} can be added to lists again", email),
      description: t("Earlier lists don't get it back by themselves."),
      kind: "info",
    });
  }

  const date = new Intl.DateTimeFormat(locale(), { dateStyle: "medium" });

  return (
    <section className="panel contacts-panel blocklist">
      <div className="block-add">
        <Ban size={17} className="addbar-icon" aria-hidden="true" />
        <input
          className="block-input"
          value={text}
          placeholder={t("Unsubscribe addresses or whole domains: anna@firma.de, @spam.example…")}
          aria-label={t("Addresses or domains to unsubscribe")}
          spellCheck={false}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            } else if (e.key === "Escape" && text) {
              e.stopPropagation();
              setText("");
            }
          }}
        />
        {text && parts.length > valid.length && <span className="addbar-found is-none">{t("{0} not an address or domain", parts.length - valid.length)}</span>}
        <Button appearance="danger" spacing="compact" iconBefore={Ban} disabled={!valid.length} onClick={add}>
          {t("Unsubscribe")}
        </Button>
      </div>
      <p className="ld-hint block-hint">
        {t("Unsubscribed addresses are taken out of every list and left out whenever they're typed, pasted or imported again. “@domain” covers everyone at that domain.")}
      </p>
      <div className="block-list" role="list" aria-label={t("Unsubscribed")}>
        {entries.length === 0 ? (
          <div className="mt-empty">
            <EmptyState icon={Ban} title={library.blocked.length ? t("Nothing matches") : t("Nobody is unsubscribed")} compact>
              {library.blocked.length ? t("No entry matches “{0}”.", query) : t("When someone asks to be taken off your lists, unsubscribe them here or from their menu in a list.")}
            </EmptyState>
          </div>
        ) : (
          entries.map((b) => (
            <div key={b.email} className="block-row" role="listitem">
              {b.email.startsWith("@") ? <Globe size={15} className="block-kind" aria-hidden="true" /> : <Ban size={15} className="block-kind" aria-hidden="true" />}
              <span className="cell-text block-email">{b.email}</span>
              {b.email.startsWith("@") && <span className="lozenge">{t("Whole domain")}</span>}
              <span className="block-date">{b.added ? t("since {0}", date.format(new Date(b.added))) : ""}</span>
              <Button spacing="compact" appearance="subtle" iconBefore={Undo2} onClick={() => remove(b.email)}>
                {t("Allow again")}
              </Button>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
