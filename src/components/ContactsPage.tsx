import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Ban, ClipboardCopy, Contact as ContactIcon, ListPlus, Send, ShieldCheck, Trash2, UserRound, X } from "lucide-react";
import { isValidEmail } from "../lib/address";
import { copyAddresses, writeEmail } from "../lib/actions";
import { nextColor } from "../lib/colors";
import { apply } from "../lib/edit";
import { t } from "../lib/i18n";
import * as L from "../lib/library";
import type { Prefs } from "../lib/settings";
import { getState, useStore } from "../lib/store";
import { toast } from "../lib/toast";
import { MOD, cx, useRequest } from "../lib/utils";
import { BlocklistPanel } from "./Blocklist";
import { CheckDialog } from "./CheckDialog";
import { ContactDialog, fieldValues } from "./ContactDialog";
import { FieldFilterButton } from "./FieldFilter";
import { ConfirmDialog, ListPicker } from "./Dialogs";
import { MemberTable } from "./MemberTable";
import { SearchBox } from "./SearchBox";
import { Button, IconButton } from "./ui/Button";
import { EmptyState } from "./ui/Feedback";
import type { MenuRequest } from "./ui/Menu";

/** Every address in every list, once: fix a name or address everywhere, or take someone out of all lists. */
export function ContactsPage({
  prefs,
  openMenu,
  showDialog,
  searchRequest,
  onOpenList,
}: {
  prefs: Prefs;
  openMenu: (m: MenuRequest) => void;
  showDialog: (d: ReactNode) => void;
  searchRequest: number;
  onOpenList: (id: string) => void;
}) {
  const { library } = useStore();
  const [query, setQuery] = useState("");
  const [onlyInvalid, setOnlyInvalid] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [focusTable, setFocusTable] = useState(0);
  const [view, setView] = useState<"contacts" | "blocked">("contacts");
  const [filter, setFilter] = useState<L.FieldFilter | null>(null);
  const search = useRef<HTMLInputElement>(null);

  useRequest(searchRequest, () => search.current?.focus());

  const listsOf = useMemo(() => L.listsOf(library), [library]);
  const invalid = useMemo(() => library.contacts.filter((c) => !isValidEmail(c.email)).length, [library.contacts]);
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    let out = library.contacts;
    if (onlyInvalid) out = out.filter((c) => !isValidEmail(c.email));
    if (filter) out = out.filter((c) => L.matchesFilter(c, filter));
    if (q) out = out.filter((c) => L.matchesQuery(c, q) || (listsOf.get(c.id) ?? []).some((l) => l.name.toLowerCase().includes(q)));
    return out;
  }, [library.contacts, query, onlyInvalid, listsOf, filter]);

  useEffect(() => {
    if (!invalid) setOnlyInvalid(false);
  }, [invalid]);

  useEffect(() => {
    setSelected((s) => {
      const ids = new Set(library.contacts.map((c) => c.id));
      const kept = [...s].filter((id) => ids.has(id));
      return kept.length === s.size ? s : new Set(kept);
    });
  }, [library.contacts]);

  const picked = () => library.contacts.filter((c) => selected.has(c.id));

  function removeEverywhere(ids: string[]) {
    if (!ids.length) return;
    const n = ids.length;
    const run = () => {
      apply(L.deleteContacts(library, ids), t("Delete contacts"), { title: n === 1 ? t("Removed from every list") : t("{0} addresses removed from every list", n) });
      setSelected(new Set());
    };
    const lists = new Set(ids.flatMap((id) => (listsOf.get(id) ?? []).map((l) => l.id))).size;
    if (!prefs.confirmDelete) return run();
    showDialog(
      <ConfirmDialog
        title={n === 1 ? t("Remove this address from every list?") : t("Remove {0} addresses from every list?", n)}
        confirmLabel={t("Remove everywhere")}
        danger
        onConfirm={run}
        onClose={() => showDialog(null)}
      >
        {t("They are taken out of {0} lists. You can undo this with Ctrl+Z.", lists)}
      </ConfirmDialog>,
    );
  }

  function addTo(ids: string[]) {
    showDialog(
      <ListPicker
        title={t("Add {0} addresses to…", ids.length)}
        lists={library.lists}
        actionLabel={t("Add")}
        onClose={() => showDialog(null)}
        onPick={(target) => {
          const to = library.lists.find((l) => l.id === target);
          const r = L.copyToList(library, ids, target);
          apply(r.lib, t("Copy addresses"), {
            title: t("Added to “{0}”", to?.name ?? ""),
            description: r.added < ids.length ? t("{0} were already there", ids.length - r.added) : undefined,
          });
        }}
        onNew={(n) => {
          const c = L.createList(library, n, nextColor(library.lists.map((l) => l.color)));
          const r = L.copyToList(c.lib, ids, c.id);
          apply(r.lib, t("Copy addresses"), { title: t("Added to “{0}”", n), description: t("New list created") });
        }}
      />,
    );
  }

  function unsubscribe(ids: string[]) {
    const cs = library.contacts.filter((c) => ids.includes(c.id));
    if (!cs.length) return;
    const r = L.block(library, cs.map((c) => c.email));
    apply(r.lib, t("Unsubscribe"), {
      title: cs.length === 1 ? t("{0} unsubscribed", cs[0].name || cs[0].email) : t("{0} addresses unsubscribed", cs.length),
      description: t("Taken out of every list, and left out whenever they're added or imported again."),
    });
    setSelected(new Set());
  }

  function details(id: string) {
    const c = library.contacts.find((x) => x.id === id);
    if (!c) return;
    showDialog(
      <ContactDialog
        contact={c}
        lists={listsOf.get(id) ?? []}
        suggestions={{ company: fieldValues(library.contacts, "company"), department: fieldValues(library.contacts, "department") }}
        onClose={() => showDialog(null)}
        onSave={(patch) => edit(id, patch)}
      />,
    );
  }

  function checkAll() {
    showDialog(
      <CheckDialog
        title={t("Check all addresses")}
        contacts={library.contacts}
        removeLabel={t("Remove from every list")}
        onClose={() => showDialog(null)}
        onFix={(fixes) => {
          let next = getState().library;
          for (const f of fixes) next = L.editContact(next, f.id, { email: f.email }).lib;
          apply(next, t("Correct addresses"), { title: fixes.length === 1 ? t("1 address corrected") : t("{0} addresses corrected", fixes.length) });
        }}
        onRemove={(ids) => apply(L.deleteContacts(getState().library, ids), t("Delete contacts"), { title: ids.length === 1 ? t("Removed from every list") : t("{0} addresses removed from every list", ids.length) })}
      />,
    );
  }

  function edit(id: string, patch: L.ContactPatch) {
    const r = L.editContact(library, id, patch);
    apply(r.lib, t("Edit address"));
    if (r.mergedInto) toast({ kind: "info", title: t("Merged with the contact that already had this address"), description: t("It's in every list either of them was in.") });
  }

  return (
    <div className="page contacts-page">
      <div className="page-header">
        <h1 className="page-title">{t("All contacts")}</h1>
        <div className="segmented" role="radiogroup" aria-label={t("Show")}>
          <button type="button" role="radio" aria-checked={view === "contacts"} className={cx("segment", view === "contacts" && "is-selected")} onClick={() => setView("contacts")}>
            {library.contacts.length === 1 ? t("1 address") : t("{0} addresses", library.contacts.length)}
          </button>
          <button type="button" role="radio" aria-checked={view === "blocked"} className={cx("segment", view === "blocked" && "is-selected")} onClick={() => setView("blocked")}>
            <Ban size={14} aria-hidden="true" />
            {t("Unsubscribed ({0})", library.blocked.length)}
          </button>
        </div>
        <div className="page-actions">
          <SearchBox
            ref={search}
            value={query}
            onChange={setQuery}
            placeholder={view === "blocked" ? t("Search the unsubscribed") : t("Search names, addresses and lists")}
            hint={`${MOD}+F`}
            onDown={() => setFocusTable((n) => n + 1)}
          />
        </div>
      </div>
      {view === "blocked" ? (
        <BlocklistPanel query={query} />
      ) : (
      <section className="panel contacts-panel">
        <div className={cx("ld-toolbar", selected.size > 0 && "has-selection")}>
          {selected.size > 0 ? (
            <div className="selection-bar" role="toolbar" aria-label={t("Selected addresses")}>
              <IconButton icon={X} label={t("Clear selection")} spacing="compact" onClick={() => setSelected(new Set())} />
              <span className="selection-count">{t("{0} selected", selected.size)}</span>
              <Button spacing="compact" iconBefore={Send} onClick={() => void writeEmail(picked().filter((c) => isValidEmail(c.email)), prefs.sendField, prefs.separator)}>
                {t("Write email")}
              </Button>
              <Button spacing="compact" iconBefore={ClipboardCopy} onClick={() => void copyAddresses(picked(), prefs.separator)}>
                {t("Copy")}
              </Button>
              <Button spacing="compact" iconBefore={ListPlus} onClick={() => addTo([...selected])}>
                {t("Add to list…")}
              </Button>
              <Button spacing="compact" appearance="danger" iconBefore={Trash2} onClick={() => removeEverywhere([...selected])}>
                {t("Remove everywhere")}
              </Button>
              <Button spacing="compact" appearance="danger" iconBefore={Ban} onClick={() => unsubscribe([...selected])}>
                {t("Unsubscribe")}
              </Button>
            </div>
          ) : (
            <>
              <span className="ld-hint">{t("A person in several lists is here once: a name or address changed here changes in every list.")}</span>
              <FieldFilterButton contacts={library.contacts} filter={filter} onChange={setFilter} openMenu={openMenu} />
              <Button spacing="compact" appearance="subtle" iconBefore={ShieldCheck} disabled={!library.contacts.length} onClick={checkAll} tooltip={t("Find mistyped addresses and domains that take no mail")}>
                {t("Check")}
              </Button>
              {invalid > 0 && (
                <div className="segmented" role="radiogroup" aria-label={t("Show")}>
                  <button type="button" role="radio" aria-checked={!onlyInvalid} className={cx("segment", !onlyInvalid && "is-selected")} onClick={() => setOnlyInvalid(false)}>
                    {t("All")}
                  </button>
                  <button type="button" role="radio" aria-checked={onlyInvalid} className={cx("segment", onlyInvalid && "is-selected")} onClick={() => setOnlyInvalid(true)}>
                    {t("Invalid ({0})", invalid)}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
        <MemberTable
          contacts={shown}
          listsOf={listsOf}
          currentList={null}
          selected={selected}
          onSelect={setSelected}
          onEdit={edit}
          onRemove={removeEverywhere}
          focusRequest={focusTable}
          removeLabel={t("Remove from every list")}
          onDetails={details}
          showTypos={prefs.showTypos}
          onContextMenu={(at, ids) => {
            const cs = library.contacts.filter((c) => ids.includes(c.id));
            const lists = cs.length === 1 ? (listsOf.get(cs[0].id) ?? []) : [];
            openMenu({
              ...at,
              items: [
                ...(cs.length === 1 ? [{ label: t("Details…"), icon: UserRound, onSelect: () => details(cs[0].id) }] : []),
                { label: t("Write an email"), icon: Send, onSelect: () => void writeEmail(cs.filter((c) => isValidEmail(c.email)), prefs.sendField, prefs.separator) },
                { label: cs.length === 1 ? t("Copy address") : t("Copy {0} addresses", cs.length), icon: ClipboardCopy, onSelect: () => void copyAddresses(cs, prefs.separator) },
                { label: t("Add to list…"), icon: ListPlus, onSelect: () => addTo(ids) },
                ...(lists.length ? [{ type: "separator" as const }, { type: "heading" as const, label: t("Open list") }, ...lists.map((l) => ({ label: l.name, onSelect: () => onOpenList(l.id) }))] : []),
                { type: "separator" },
                { label: t("Remove from every list"), icon: Trash2, danger: true, shortcut: "Del", onSelect: () => removeEverywhere(ids) },
                { label: t("Unsubscribe from all lists"), icon: Ban, danger: true, onSelect: () => unsubscribe(ids) },
              ],
            });
          }}
          empty={
            <EmptyState icon={ContactIcon} title={library.contacts.length ? t("Nothing matches") : t("No contacts yet")} compact>
              {library.contacts.length ? (query ? t("No contact matches “{0}”.", query) : t("Nobody here matches the filter.")) : t("Everyone you add to a list shows up here.")}
            </EmptyState>
          }
        />
      </section>
      )}
    </div>
  );
}
