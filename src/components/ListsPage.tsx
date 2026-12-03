import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  ArrowDownUp,
  ClipboardCopy,
  Copy,
  CopyPlus,
  Download,
  FileSpreadsheet,
  FileUp,
  FolderInput,
  GitCompareArrows,
  History,
  Layers,
  Mail,
  MailPlus,
  Merge,
  Ban,
  MoreHorizontal,
  Palette,
  Pencil,
  Plus,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserRound,
  UserMinus,
  Users,
  X,
} from "lucide-react";
import { isValidEmail, type Parsed } from "../lib/address";
import { copyAddresses, exportTo, FORMATS, writeEmail } from "../lib/actions";
import { COLORS, colorVar, nextColor } from "../lib/colors";
import { apply } from "../lib/edit";
import { t } from "../lib/i18n";
import * as L from "../lib/library";
import type { ListSort, Prefs } from "../lib/settings";
import { getState, useStore } from "../lib/store";

/** The library as it is now (dialogs that stay open make several changes in a row). */
const getLibrary = () => getState().library;
import { toast } from "../lib/toast";
import type { Contact, MailList } from "../lib/types";
import { compareNames, cx, MOD, useRequest } from "../lib/utils";
import { restoreBefore } from "../lib/history";
import { createSmartList, describe, freeze, setRule } from "../lib/smart";
import { AddBar, type AddBarHandle } from "./AddBar";
import { CheckDialog } from "./CheckDialog";
import { CompareDialog } from "./CompareDialog";
import { ContactDialog, fieldValues } from "./ContactDialog";
import { FieldFilterButton } from "./FieldFilter";
import { HistoryDialog } from "./HistoryDialog";
import { SmartListDialog } from "./SmartListDialog";
import type { GroupSource } from "./GroupImportDialog";
import { ConfirmDialog, ListPicker } from "./Dialogs";
import { MemberTable } from "./MemberTable";
import { SearchBox } from "./SearchBox";
import { Button, IconButton } from "./ui/Button";
import { EmptyState } from "./ui/Feedback";
import type { MenuItem, MenuRequest } from "./ui/Menu";

export interface Requests {
  newList: number;
  search: number;
  listSearch: number;
  focusAdd: number;
  rename: number;
  copyAll: number;
  write: number;
}

export const colorLabel = (c: string) =>
  ({
    violet: t("Violet"),
    blue: t("Blue"),
    teal: t("Teal"),
    green: t("Green"),
    yellow: t("Yellow"),
    orange: t("Orange"),
    red: t("Red"),
    pink: t("Pink"),
    gray: t("Grey"),
  })[c] ?? c;

export function sortLists(lists: MailList[], sort: ListSort): MailList[] {
  if (sort === "manual") return lists;
  const out = [...lists];
  if (sort === "name") out.sort((a, b) => compareNames(a.name, b.name));
  else if (sort === "size") out.sort((a, b) => b.members.length - a.members.length || compareNames(a.name, b.name));
  else out.sort((a, b) => b.modified - a.modified);
  return out;
}

export function ListsPage({
  prefs,
  setPrefs,
  openMenu,
  showDialog,
  listId,
  setListId,
  requests,
  onImport,
  onImportFrom,
}: {
  prefs: Prefs;
  setPrefs: (p: Partial<Prefs>) => void;
  openMenu: (m: MenuRequest) => void;
  showDialog: (d: ReactNode) => void;
  listId: string | null;
  setListId: (id: string | null) => void;
  requests: Requests;
  onImport: (into: string | null) => void;
  onImportFrom: (source: GroupSource) => void;
}) {
  const { library, loaded } = useStore();
  const [listQuery, setListQuery] = useState("");
  const listSearch = useRef<HTMLInputElement>(null);
  const [renaming, setRenaming] = useState<string | null>(null);

  const list = library.lists.find((l) => l.id === listId) ?? null;
  const shownLists = useMemo(() => {
    const q = listQuery.trim().toLowerCase();
    const sorted = sortLists(library.lists, prefs.listSort);
    return q ? sorted.filter((l) => l.name.toLowerCase().includes(q) || l.description.toLowerCase().includes(q)) : sorted;
  }, [library.lists, listQuery, prefs.listSort]);

  // Keep a list open: the one chosen, or else the first.
  useEffect(() => {
    if (!loaded) return;
    if (!list && library.lists.length) setListId(sortLists(library.lists, prefs.listSort)[0].id);
  }, [loaded, list, library.lists, prefs.listSort, setListId]);

  function newList(name = t("New list")) {
    const r = L.createList(library, name, nextColor(library.lists.map((l) => l.color)));
    apply(r.lib, t("New list"));
    setListId(r.id);
    setRenaming(r.id);
  }

  function newSmartList() {
    showDialog(
      <SmartListDialog
        library={library}
        list={null}
        defaultName={t("Smart list")}
        onClose={() => showDialog(null)}
        onSave={(name, rule) => {
          const r = createSmartList(library, name, nextColor(library.lists.map((l) => l.color)), rule);
          apply(r.lib, t("New smart list"));
          setListId(r.id);
        }}
      />,
    );
  }

  function editRule(l: MailList) {
    showDialog(
      <SmartListDialog
        library={library}
        list={l}
        defaultName={l.name}
        onClose={() => showDialog(null)}
        onSave={(name, rule) => {
          let next = setRule(library, l.id, rule);
          if (name !== l.name) next = L.updateList(next, l.id, { name: L.uniqueListName(next, name, l.id) });
          apply(next, t("Change smart list"));
        }}
      />,
    );
  }

  function showHistory(l: MailList) {
    showDialog(
      <HistoryDialog
        library={library}
        list={l}
        onClose={() => showDialog(null)}
        onRestore={(entry) => {
          const r = restoreBefore(library, l, entry);
          apply(r.lib, t("Go back in history"), {
            title: t("“{0}” is back as it was", l.name),
            description: r.skipped ? t("{0} unsubscribed left out", r.skipped) : undefined,
          });
        }}
      />,
    );
  }

  function checkAddresses(l: MailList) {
    const members = L.membersOf(library, l);
    showDialog(
      <CheckDialog
        title={t("Check the addresses in “{0}”", l.name)}
        contacts={members}
        removeLabel={l.rule ? t("Remove from every list") : t("Remove from this list")}
        onClose={() => showDialog(null)}
        onFix={(fixes) => {
          let next = getLibrary();
          for (const f of fixes) next = L.editContact(next, f.id, { email: f.email }).lib;
          apply(next, t("Correct addresses"), { title: fixes.length === 1 ? t("1 address corrected") : t("{0} addresses corrected", fixes.length) });
        }}
        onRemove={(ids) => {
          const next = l.rule ? L.deleteContacts(getLibrary(), ids) : L.removeFromList(getLibrary(), l.id, ids);
          apply(next, t("Remove addresses"), { title: ids.length === 1 ? t("1 address removed") : t("{0} addresses removed", ids.length) });
        }}
      />,
    );
  }

  useRequest(requests.newList, () => newList());
  useRequest(requests.listSearch, () => listSearch.current?.focus());
  useRequest(requests.rename, () => listId && setRenaming(listId));

  function deleteList(l: MailList) {
    const run = () => {
      const order = sortLists(library.lists, prefs.listSort);
      const i = order.findIndex((x) => x.id === l.id);
      const next = order[i + 1] ?? order[i - 1] ?? null;
      apply(L.deleteLists(library, [l.id]), t("Delete list"), { title: t("“{0}” deleted", l.name) });
      setListId(next?.id ?? null);
    };
    if (!prefs.confirmDelete || l.members.length === 0) return run();
    showDialog(
      <ConfirmDialog
        title={t("Delete “{0}”?", l.name)}
        confirmLabel={t("Delete list")}
        danger
        check={t("Don't ask again (Undo is always there)")}
        onConfirm={(quiet) => {
          if (quiet) setPrefs({ confirmDelete: false });
          run();
        }}
        onClose={() => showDialog(null)}
      >
        {t(
          "The list and its {0} addresses go. People who are also in other lists stay there. You can undo this with Ctrl+Z.",
          l.members.length,
        )}
      </ConfirmDialog>,
    );
  }

  function duplicate(l: MailList) {
    const r = L.duplicateList(library, l.id, (n) => t("{0} (copy)", n));
    apply(r.lib, t("Duplicate list"));
    setListId(r.id);
    setRenaming(r.id);
  }

  function merge(l: MailList) {
    showDialog(
      <ListPicker
        title={t("Merge “{0}” into…", l.name)}
        lists={library.lists}
        exclude={l.id}
        actionLabel={t("Merge")}
        onClose={() => showDialog(null)}
        onPick={(target) => {
          const to = library.lists.find((x) => x.id === target);
          const r = L.mergeLists(library, l.id, target);
          apply(r.lib, t("Merge lists"), {
            title: t("“{0}” merged into “{1}”", l.name, to?.name ?? ""),
            description: r.added === 1 ? t("1 address added") : t("{0} addresses added", r.added),
          });
          setListId(target);
        }}
      />,
    );
  }

  function compare(l: MailList) {
    showDialog(<CompareDialog list={l} separator={prefs.separator} onClose={() => showDialog(null)} onOpenList={setListId} />);
  }

  function listMenu(l: MailList, at: { x?: number; y?: number; anchor?: HTMLElement; align?: "start" | "end" }) {
    const ordinary = library.lists.filter((x) => !x.rule && x.id !== l.id).length;
    const items: MenuItem[] = [
      { label: t("Rename"), icon: Pencil, shortcut: "F2", onSelect: () => { setListId(l.id); setRenaming(l.id); } },
      ...(l.rule
        ? [
            { label: t("Edit smart list…"), icon: Sparkles, onSelect: () => editRule(l) },
            {
              label: t("Make it an ordinary list"),
              icon: Layers,
              onSelect: () => apply(freeze(library, l.id), t("Make it an ordinary list"), { title: t("“{0}” keeps its {1} people and no longer follows a rule", l.name, l.members.length) }),
            },
          ]
        : []),
      { label: t("Duplicate"), icon: CopyPlus, onSelect: () => duplicate(l) },
      { label: t("Merge into another list…"), icon: Merge, disabled: ordinary < 1, onSelect: () => merge(l) },
      { label: t("Compare with another list…"), icon: GitCompareArrows, disabled: library.lists.length < 2, onSelect: () => compare(l) },
      ...(l.rule ? [] : [{ label: t("Import into this list…"), icon: FileUp, onSelect: () => onImport(l.id) }]),
      { type: "separator" },
      { label: t("Check addresses…"), icon: ShieldCheck, disabled: !l.members.length, onSelect: () => checkAddresses(l) },
      ...(l.rule ? [] : [{ label: t("History…"), icon: History, onSelect: () => showHistory(l) }]),
      { type: "separator" },
      { type: "heading", label: t("Colour") },
      ...COLORS.map((c) => ({ label: colorLabel(c), checked: l.color === c, swatch: colorVar(c), onSelect: () => apply(L.updateList(library, l.id, { color: c }), t("Change colour")) })),
      { type: "separator" },
      { label: t("Delete list"), icon: Trash2, danger: true, onSelect: () => deleteList(l) },
    ];
    openMenu({ items, ...at });
  }

  const sortLabel: Record<ListSort, string> = {
    manual: t("Order created"),
    name: t("Name"),
    size: t("Size"),
    modified: t("Last changed"),
  };

  if (!loaded) return <div className="lists-page" />;

  if (!library.lists.length) {
    return (
      <div className="lists-page is-empty">
        <section className="panel welcome">
          <EmptyState
            icon={Layers}
            title={t("Gather your first list")}
            actions={
              <>
                <Button appearance="primary" iconBefore={Plus} onClick={() => newList()} shortcut={`${MOD}+N`}>
                  {t("New list")}
                </Button>
                <Button iconBefore={FileSpreadsheet} onClick={() => onImport(null)} shortcut={`${MOD}+I`}>
                  {t("Import from Excel…")}
                </Button>
                <Button iconBefore={Mail} onClick={() => onImportFrom("outlook")}>
                  {t("Contact groups from Outlook…")}
                </Button>
              </>
            }
          >
            {t("A list is a name and the addresses that belong to it: your team, a club, a class, your customers. Make one, paste addresses into it, or bring them in from an Excel, CSV or vCard file (you can also drop the file here).")}
          </EmptyState>
          <ol className="welcome-steps">
            <li>
              <span className="welcome-num">1</span>
              <b>{t("Gather")}</b>
              <span>{t("Paste addresses in any format, or import a spreadsheet.")}</span>
            </li>
            <li>
              <span className="welcome-num">2</span>
              <b>{t("Connect")}</b>
              <span>{t("Switch on Outlook or Thunderbird under Mail apps.")}</span>
            </li>
            <li>
              <span className="welcome-num">3</span>
              <b>{t("Send")}</b>
              <span>{t("Type the list's name in To, or write an email from here.")}</span>
            </li>
          </ol>
        </section>
      </div>
    );
  }

  return (
    <div className="lists-page">
      <aside className="panel lists-side" aria-label={t("Lists")}>
        <div className="side-head">
          <h2 className="eyebrow">{t("Lists")}</h2>
          <span className="side-count">{library.lists.length}</span>
          <span className="side-spacer" />
          <IconButton
            icon={ArrowDownUp}
            label={t("Sort lists: {0}", sortLabel[prefs.listSort])}
            spacing="compact"
            onClick={(e) =>
              openMenu({
                anchor: e.currentTarget,
                align: "end",
                items: (["manual", "name", "size", "modified"] as ListSort[]).map((s) => ({
                  label: sortLabel[s],
                  checked: prefs.listSort === s,
                  onSelect: () => setPrefs({ listSort: s }),
                })),
              })
            }
          />
          <IconButton icon={Sparkles} label={t("New smart list…")} spacing="compact" onClick={newSmartList} />
          <IconButton icon={Plus} label={t("New list")} shortcut={`${MOD}+N`} spacing="compact" appearance="default" onClick={() => newList()} />
        </div>
        <div className="side-search">
          <SearchBox ref={listSearch} value={listQuery} onChange={setListQuery} placeholder={t("Find a list")} hint={`${MOD}+⇧+F`} />
        </div>
        <div className="side-lists" role="listbox" aria-label={t("Lists")}>
          {shownLists.map((l) => (
              <button
                key={l.id}
                type="button"
                role="option"
                aria-selected={l.id === listId}
                className={cx("side-item", l.id === listId && "is-selected")}
                onClick={() => setListId(l.id)}
                onDoubleClick={() => setRenaming(l.id)}
                onContextMenu={(e) => {
                  e.preventDefault();
                  listMenu(l, { x: e.clientX, y: e.clientY });
                }}
                onKeyDown={(e) => {
                  const items = [...document.querySelectorAll<HTMLElement>(".side-item")];
                  const i = items.indexOf(e.currentTarget);
                  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                    e.preventDefault();
                    const next = items[i + (e.key === "ArrowDown" ? 1 : -1)];
                    next?.focus();
                    next?.click();
                  } else if (e.key === "Delete") {
                    e.preventDefault();
                    deleteList(l);
                  }
                }}
              >
                {l.rule ? (
                  <Sparkles size={11} className="side-smart" style={{ color: colorVar(l.color) }} aria-label={t("Smart list")} />
                ) : (
                  <span className="dot" style={{ background: colorVar(l.color) }} />
                )}
                <span className="side-name">{l.name || t("Untitled list")}</span>
                <span className="side-num">{l.members.length}</span>
              </button>
          ))}
          {!shownLists.length && <p className="side-none">{t("No list matches “{0}”.", listQuery)}</p>}
        </div>
        <div className="side-foot">
          <Button
            iconBefore={FileUp}
            spacing="compact"
            onClick={(e) =>
              openMenu({
                anchor: e.currentTarget,
                items: [
                  { label: t("From a file (Excel, CSV, vCard…)"), icon: FileSpreadsheet, shortcut: `${MOD}+I`, onSelect: () => onImport(null) },
                  { label: t("Contact groups from Outlook…"), icon: Mail, onSelect: () => onImportFrom("outlook") },
                  { label: t("Mailing lists from Thunderbird…"), icon: MailPlus, onSelect: () => onImportFrom("thunderbird") },
                ],
              })
            }
          >
            {t("Import…")}
          </Button>
          <Button
            iconBefore={Download}
            spacing="compact"
            onClick={(e) =>
              openMenu({
                anchor: e.currentTarget,
                items: [
                  { type: "heading", label: t("Export all lists") },
                  ...FORMATS.map((f) => ({ label: f.label(), onSelect: () => void exportTo(f.format, null, t("Mail lists")) })),
                ],
              })
            }
          >
            {t("Export…")}
          </Button>
        </div>
      </aside>
      {list ? (
        <ListDetail
          key={list.id}
          list={list}
          prefs={prefs}
          openMenu={openMenu}
          showDialog={showDialog}
          renaming={renaming === list.id}
          onRenamed={() => setRenaming(null)}
          onListMenu={(anchor) => listMenu(list, { anchor, align: "end" })}
          onImport={() => onImport(list.id)}
          onEditRule={() => editRule(list)}
          onCheck={() => checkAddresses(list)}
          setListId={setListId}
          requests={requests}
        />
      ) : (
        <section className="panel list-detail" />
      )}
    </div>
  );
}

function ListDetail({
  list,
  prefs,
  openMenu,
  showDialog,
  renaming,
  onRenamed,
  onListMenu,
  onImport,
  onEditRule,
  onCheck,
  setListId,
  requests,
}: {
  list: MailList;
  prefs: Prefs;
  openMenu: (m: MenuRequest) => void;
  showDialog: (d: ReactNode) => void;
  renaming: boolean;
  onRenamed: () => void;
  onListMenu: (anchor: HTMLElement) => void;
  onImport: () => void;
  onEditRule: () => void;
  onCheck: () => void;
  setListId: (id: string) => void;
  requests: Requests;
}) {
  const { library } = useStore();
  const smart = !!list.rule;
  const [filter, setFilter] = useState<L.FieldFilter | null>(null);
  const [name, setName] = useState(list.name);
  const [desc, setDesc] = useState(list.description);
  const [query, setQuery] = useState("");
  const [problems, setProblems] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [focusTable, setFocusTable] = useState(0);
  const titleRef = useRef<HTMLInputElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const addRef = useRef<AddBarHandle>(null);

  useEffect(() => setName(list.name), [list.name]);
  useEffect(() => setDesc(list.description), [list.description]);

  useEffect(() => {
    if (renaming) {
      titleRef.current?.focus();
      titleRef.current?.select();
    }
  }, [renaming]);

  const contacts = useMemo(() => L.contactMap(library), [library]);
  const listsOf = useMemo(() => L.listsOf(library), [library]);
  const members = useMemo(() => L.membersOf(library, list, contacts), [library, list, contacts]);
  const invalidCount = useMemo(() => members.filter((c) => !isValidEmail(c.email)).length, [members]);
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    let out = members;
    if (problems) out = out.filter((c) => !isValidEmail(c.email));
    if (filter) out = out.filter((c) => L.matchesFilter(c, filter));
    if (q) out = out.filter((c) => L.matchesQuery(c, q));
    return out;
  }, [members, query, problems, filter]);

  useEffect(() => {
    if (!invalidCount) setProblems(false);
  }, [invalidCount]);

  // Selection only holds people still in the list.
  useEffect(() => {
    setSelected((s) => {
      const ids = new Set(list.members);
      const kept = [...s].filter((id) => ids.has(id));
      return kept.length === s.size ? s : new Set(kept);
    });
  }, [list.members]);

  const pickedContacts = (): Contact[] => (selected.size ? members.filter((c) => selected.has(c.id)) : []);
  const valid = (cs: Contact[]) => cs.filter((c) => isValidEmail(c.email));

  useRequest(requests.search, () => searchRef.current?.focus());
  useRequest(requests.focusAdd, () => addRef.current?.focus());
  useRequest(requests.copyAll, () => void copyAddresses(valid(selected.size ? pickedContacts() : members), prefs.separator));
  useRequest(requests.write, () => void writeEmail(valid(selected.size ? pickedContacts() : members), prefs.sendField, prefs.separator, list.name));

  function saveName() {
    const v = name.trim();
    onRenamed();
    if (!v) {
      setName(list.name);
      return;
    }
    if (v !== list.name) {
      const unique = L.uniqueListName(library, v, list.id);
      apply(L.updateList(library, list.id, { name: unique }), t("Rename list"));
      setName(unique);
    }
  }

  function saveDesc() {
    if (desc.trim() !== list.description) apply(L.updateList(library, list.id, { description: desc.trim() }), t("Change description"));
  }

  function add(people: Parsed[]) {
    const r = L.addToLists(library, [list.id], people);
    const bad = people.filter((p) => !isValidEmail(p.email)).length;
    apply(r.lib, t("Add addresses"));
    if (r.added === 0 && r.blocked.length && !r.already) {
      toast({
        kind: "warning",
        title: r.blocked.length === 1 ? t("Unsubscribed: not added") : t("{0} unsubscribed: not added", r.blocked.length),
        description: r.blocked.slice(0, 3).join(", ") + (r.blocked.length > 3 ? " …" : ""),
      });
    } else if (r.added === 0 && r.already) {
      toast({ kind: "info", title: r.already === 1 ? t("Already in the list") : t("All {0} are already in the list", r.already) });
    } else if (people.length > 1 || r.already || bad || r.blocked.length) {
      const parts = [
        r.already ? t("{0} were already there", r.already) : "",
        bad ? t("{0} look wrong and are marked", bad) : "",
        r.blocked.length ? t("{0} unsubscribed left out", r.blocked.length) : "",
      ].filter(Boolean);
      toast({ kind: bad ? "warning" : "success", title: r.added === 1 ? t("1 address added") : t("{0} addresses added", r.added), description: parts.join(" · ") || undefined });
    }
  }

  function remove(ids: string[]) {
    if (!ids.length) return;
    if (smart) {
      toast({ kind: "info", title: t("This is a smart list"), description: t("Its people come from its rule. Change the rule, or take them out of the lists it uses.") });
      return;
    }
    const gone = members.filter((c) => ids.includes(c.id));
    apply(L.removeFromList(library, list.id, ids), t("Remove addresses"), {
      title: gone.length === 1 ? t("{0} removed", gone[0].name || gone[0].email) : t("{0} addresses removed", gone.length),
    });
    setSelected(new Set());
  }

  function details(id: string) {
    const c = contacts.get(id);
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

  function edit(id: string, patch: L.ContactPatch) {
    const r = L.editContact(library, id, patch);
    apply(r.lib, t("Edit address"));
    if (r.mergedInto) {
      toast({ kind: "info", title: t("Merged with the contact that already had this address"), description: t("It's in every list either of them was in.") });
    } else if (patch.email && !isValidEmail(patch.email)) {
      toast({ kind: "warning", title: t("Saved, but this doesn't look like a valid email address") });
    }
  }

  function copyTo(ids: string[], move: boolean) {
    const lists = library.lists;
    showDialog(
      <ListPicker
        title={move ? t("Move {0} addresses to…", ids.length) : t("Copy {0} addresses to…", ids.length)}
        lists={lists}
        exclude={list.id}
        actionLabel={move ? t("Move") : t("Copy")}
        onClose={() => showDialog(null)}
        onPick={(target) => {
          const to = lists.find((l) => l.id === target);
          const r = move ? L.moveToList(library, ids, list.id, target) : L.copyToList(library, ids, target);
          apply(r.lib, move ? t("Move addresses") : t("Copy addresses"), {
            title: move ? t("Moved to “{0}”", to?.name ?? "") : t("Copied to “{0}”", to?.name ?? ""),
            description: r.added < ids.length ? t("{0} were already there", ids.length - r.added) : undefined,
          });
          if (move) setSelected(new Set());
        }}
        onNew={(n) => {
          const c = L.createList(library, n, nextColor(library.lists.map((l) => l.color)));
          const r = move ? L.moveToList(c.lib, ids, list.id, c.id) : L.copyToList(c.lib, ids, c.id);
          apply(r.lib, move ? t("Move addresses") : t("Copy addresses"), {
            title: move ? t("Moved to “{0}”", n) : t("Copied to “{0}”", n),
            description: t("New list created"),
          });
          if (move) setSelected(new Set());
          else setListId(c.id);
        }}
      />,
    );
  }

  function unsubscribe(ids: string[]) {
    const cs = members.filter((c) => ids.includes(c.id));
    if (!cs.length) return;
    const r = L.block(library, cs.map((c) => c.email));
    apply(r.lib, t("Unsubscribe"), {
      title: cs.length === 1 ? t("{0} unsubscribed", cs[0].name || cs[0].email) : t("{0} addresses unsubscribed", cs.length),
      description: t("Taken out of every list, and left out whenever they're added or imported again."),
    });
    setSelected(new Set());
  }

  function memberMenu(at: { x: number; y: number }, ids: string[]) {
    const cs = members.filter((c) => ids.includes(c.id));
    openMenu({
      x: at.x,
      y: at.y,
      items: [
        ...(cs.length === 1 ? [{ label: t("Details…"), icon: UserRound, onSelect: () => details(cs[0].id) }] : []),
        { label: t("Write an email"), icon: Send, onSelect: () => void writeEmail(valid(cs), prefs.sendField, prefs.separator, list.name) },
        { label: cs.length === 1 ? t("Copy address") : t("Copy {0} addresses", cs.length), icon: ClipboardCopy, onSelect: () => void copyAddresses(cs, prefs.separator) },
        { type: "separator" },
        { label: t("Copy to another list…"), icon: Copy, onSelect: () => copyTo(ids, false) },
        ...(smart ? [] : [{ label: t("Move to another list…"), icon: FolderInput, onSelect: () => copyTo(ids, true) }]),
        { type: "separator" },
        ...(smart
          ? []
          : [{ label: cs.length === 1 ? t("Remove from this list") : t("Remove {0} from this list", cs.length), icon: UserMinus, shortcut: "Del", danger: true, onSelect: () => remove(ids) }]),
        { label: t("Unsubscribe from all lists"), icon: Ban, danger: true, onSelect: () => unsubscribe(ids) },
      ],
    });
  }

  const sendLabel = prefs.sendField === "bcc" ? t("Write email (Bcc)") : t("Write email (To)");
  const picked = selected.size;

  return (
    <section className="panel list-detail" aria-label={list.name}>
      <header className="ld-head">
        <button
          type="button"
          className="ld-color"
          style={{ ["--swatch" as string]: colorVar(list.color) }}
          aria-label={t("Colour: {0}", colorLabel(list.color))}
          data-tooltip={t("Colour: {0}", colorLabel(list.color))}
          onClick={(e) =>
            openMenu({
              anchor: e.currentTarget,
              items: COLORS.map((c) => ({ label: colorLabel(c), checked: list.color === c, swatch: colorVar(c), onSelect: () => apply(L.updateList(library, list.id, { color: c }), t("Change colour")) })),
            })
          }
        >
          <Palette size={14} aria-hidden="true" />
        </button>
        <input
          ref={titleRef}
          className="ld-title"
          value={name}
          aria-label={t("List name")}
          placeholder={t("Name this list")}
          spellCheck={false}
          onChange={(e) => setName(e.target.value)}
          onBlur={saveName}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              e.currentTarget.blur();
              addRef.current?.focus();
            } else if (e.key === "Escape") {
              e.stopPropagation();
              setName(list.name);
              setTimeout(() => e.currentTarget?.blur?.());
            }
          }}
        />
        <span className="lozenge ld-count">
          <Users size={12} aria-hidden="true" />
          {members.length === 1 ? t("1 address") : t("{0} addresses", members.length)}
        </span>
        <div className="ld-actions">
          <div className="split-btn">
            <Button
              appearance="primary"
              iconBefore={Send}
              disabled={!members.length}
              shortcut={`${MOD}+Enter`}
              tooltip={t("Opens a new email in your mail app with everyone in the list")}
              onClick={() => void writeEmail(valid(members), prefs.sendField, prefs.separator, list.name)}
              className="btn-squeeze"
            >
              {sendLabel}
            </Button>
            <IconButton
              icon={MoreHorizontal}
              label={t("More ways to send")}
              appearance="primary"
              disabled={!members.length}
              onClick={(e) =>
                openMenu({
                  anchor: e.currentTarget,
                  align: "end",
                  items: [
                    { label: t("Everyone in To"), onSelect: () => void writeEmail(valid(members), "to", prefs.separator, list.name) },
                    { label: t("Everyone in Bcc (they don't see each other)"), onSelect: () => void writeEmail(valid(members), "bcc", prefs.separator, list.name) },
                    { type: "separator" },
                    { label: t("Copy all addresses"), icon: ClipboardCopy, shortcut: `${MOD}+Shift+C`, onSelect: () => void copyAddresses(valid(members), prefs.separator) },
                  ],
                })
              }
            />
          </div>
          <IconButton
            icon={ClipboardCopy}
            label={t("Copy all addresses")}
            shortcut={`${MOD}+Shift+C`}
            appearance="default"
            disabled={!members.length}
            onClick={() => void copyAddresses(valid(members), prefs.separator)}
          />
          {!smart && <IconButton icon={FileUp} label={t("Import into this list")} shortcut={`${MOD}+I`} appearance="default" onClick={onImport} />}
          <IconButton
            icon={Download}
            label={t("Export this list")}
            appearance="default"
            onClick={(e) =>
              openMenu({
                anchor: e.currentTarget,
                align: "end",
                items: [{ type: "heading", label: t("Export “{0}”", list.name) }, ...FORMATS.map((f) => ({ label: f.label(), onSelect: () => void exportTo(f.format, [list.id], list.name) }))],
              })
            }
          />
          <IconButton icon={MoreHorizontal} label={t("More")} appearance="default" onClick={(e) => onListMenu(e.currentTarget)} />
        </div>
      </header>
      <input
        className="ld-desc"
        value={desc}
        placeholder={t("Add a description: who is in this list, what it's for")}
        aria-label={t("Description")}
        onChange={(e) => setDesc(e.target.value)}
        onBlur={saveDesc}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
          else if (e.key === "Escape") {
            e.stopPropagation();
            setDesc(list.description);
          }
        }}
      />
      {smart && list.rule ? (
        <div className="smart-bar">
          <Sparkles size={15} aria-hidden="true" style={{ color: colorVar(list.color) }} />
          <span className="smart-bar-text">
            <b>{t("Smart list")}</b> {describe(library, list.rule)}
          </span>
          <Button spacing="compact" iconBefore={Pencil} onClick={onEditRule}>
            {t("Edit rule…")}
          </Button>
        </div>
      ) : (
        <AddBar ref={addRef} onAdd={add} listName={list.name} />
      )}
      <div className={cx("ld-toolbar", picked > 0 && "has-selection")}>
        {picked > 0 ? (
          <div className="selection-bar" role="toolbar" aria-label={t("Selected addresses")}>
            <IconButton icon={X} label={t("Clear selection")} spacing="compact" onClick={() => setSelected(new Set())} />
            <span className="selection-count">{t("{0} selected", picked)}</span>
            <Button spacing="compact" iconBefore={Send} onClick={() => void writeEmail(valid(pickedContacts()), prefs.sendField, prefs.separator, list.name)}>
              {t("Write email")}
            </Button>
            <Button spacing="compact" iconBefore={ClipboardCopy} onClick={() => void copyAddresses(pickedContacts(), prefs.separator)}>
              {t("Copy")}
            </Button>
            <Button spacing="compact" iconBefore={Copy} onClick={() => copyTo([...selected], false)}>
              {t("Copy to…")}
            </Button>
            {!smart && (
              <Button spacing="compact" iconBefore={FolderInput} onClick={() => copyTo([...selected], true)}>
                {t("Move to…")}
              </Button>
            )}
            {!smart && (
              <Button spacing="compact" appearance="danger" iconBefore={UserMinus} onClick={() => remove([...selected])}>
                {t("Remove")}
              </Button>
            )}
          </div>
        ) : (
          <>
            <SearchBox ref={searchRef} value={query} onChange={setQuery} placeholder={t("Search this list")} hint={`${MOD}+F`} onDown={() => setFocusTable((n) => n + 1)} />
            {invalidCount > 0 && (
              <div className="segmented" role="radiogroup" aria-label={t("Show")}>
                <button type="button" role="radio" aria-checked={!problems} className={cx("segment", !problems && "is-selected")} onClick={() => setProblems(false)}>
                  {t("All")}
                </button>
                <button type="button" role="radio" aria-checked={problems} className={cx("segment", problems && "is-selected")} onClick={() => setProblems(true)}>
                  {t("Invalid ({0})", invalidCount)}
                </button>
              </div>
            )}
            <FieldFilterButton contacts={members} filter={filter} onChange={setFilter} openMenu={openMenu} />
            <span className="ld-hint">{(query || filter) && shown.length !== members.length ? t("{0} of {1}", shown.length, members.length) : ""}</span>
            <Button spacing="compact" appearance="subtle" iconBefore={ShieldCheck} disabled={!members.length} onClick={onCheck} tooltip={t("Find mistyped addresses and domains that take no mail")}>
              {t("Check")}
            </Button>
          </>
        )}
      </div>
      <MemberTable
        contacts={shown}
        listsOf={listsOf}
        currentList={list}
        selected={selected}
        onSelect={setSelected}
        onEdit={edit}
        onRemove={remove}
        onContextMenu={memberMenu}
        focusRequest={focusTable}
        removeLabel={t("Remove from this list")}
        onDetails={details}
        showTypos={prefs.showTypos}
        readOnly={smart}
        empty={
          members.length ? (
            <EmptyState icon={Users} title={t("Nothing matches")} compact>
              {query ? t("No address in this list matches “{0}”.", query) : t("Nobody here matches the filter.")}
            </EmptyState>
          ) : smart ? (
            <EmptyState icon={Sparkles} title={t("Nobody fits the rule yet")} compact actions={<Button iconBefore={Pencil} onClick={onEditRule}>{t("Edit rule…")}</Button>}>
              {t("Whoever fits it later comes in by themselves.")}
            </EmptyState>
          ) : (
            <EmptyState
              icon={Users}
              title={t("No addresses yet")}
              compact
              actions={
                <Button iconBefore={FileSpreadsheet} onClick={onImport}>
                  {t("Import from a file…")}
                </Button>
              }
            >
              {t("Type or paste addresses in the field above, or bring them in from Excel, CSV or vCard.")}
            </EmptyState>
          )
        }
      />
    </section>
  );
}
