import { useMemo, useState } from "react";
import { ClipboardCopy, GitCompareArrows, ListPlus, UserMinus } from "lucide-react";
import { copyAddresses } from "../lib/actions";
import { colorVar, nextColor } from "../lib/colors";
import { apply } from "../lib/edit";
import { t } from "../lib/i18n";
import * as L from "../lib/library";
import { useStore } from "../lib/store";
import type { MailList } from "../lib/types";
import { compareNames, cx } from "../lib/utils";
import { Modal } from "./Modal";
import { Button } from "./ui/Button";
import { Select } from "./ui/Select";

type Part = "onlyA" | "onlyB" | "both";

/**
 * Two lists side by side: who is only in the first, only in the second, or in both.
 * Any of the three can become a new list, be copied, or (for "in both") be taken
 * out of the first list.
 */
export function CompareDialog({ list, separator, onClose, onOpenList }: { list: MailList; separator: string; onClose: () => void; onOpenList: (id: string) => void }) {
  const { library } = useStore();
  const others = useMemo(() => library.lists.filter((l) => l.id !== list.id).sort((a, b) => compareNames(a.name, b.name)), [library.lists, list.id]);
  const [otherId, setOtherId] = useState(others[0]?.id ?? "");
  const [part, setPart] = useState<Part>("onlyA");
  const other = library.lists.find((l) => l.id === otherId);
  const a = library.lists.find((l) => l.id === list.id) ?? list;
  const result = useMemo(() => (other ? L.compareLists(library, a.id, other.id) : { onlyA: [], onlyB: [], both: [] }), [library, a.id, other]);
  const people = result[part];

  const label: Record<Part, string> = {
    onlyA: t("Only in “{0}” ({1})", a.name, result.onlyA.length),
    onlyB: t("Only in “{0}” ({1})", other?.name ?? "", result.onlyB.length),
    both: t("In both ({0})", result.both.length),
  };

  function newList() {
    if (!other) return;
    const name = part === "both" ? t("{0} and {1}", a.name, other.name) : part === "onlyA" ? t("{0} without {1}", a.name, other.name) : t("{0} without {1}", other.name, a.name);
    const c = L.createList(library, name, nextColor(library.lists.map((l) => l.color)));
    const r = L.copyToList(c.lib, people.map((p) => p.id), c.id);
    apply(r.lib, t("New list"), { title: t("“{0}” created", c.lib.lists.find((l) => l.id === c.id)?.name ?? name), description: people.length === 1 ? t("1 address") : t("{0} addresses", people.length) });
    onClose();
    onOpenList(c.id);
  }

  function removeFromA() {
    apply(L.removeFromList(library, a.id, people.map((p) => p.id)), t("Remove addresses"), {
      title: t("{0} addresses removed", people.length),
      description: t("Taken out of “{0}”", a.name),
    });
  }

  return (
    <Modal
      title={
        <span className="import-title">
          <GitCompareArrows size={18} aria-hidden="true" />
          {t("Compare lists")}
        </span>
      }
      size="large"
      className="compare-dialog"
      onClose={onClose}
      footer={
        <>
          <span className="footer-start">
            <Button appearance="subtle" iconBefore={ClipboardCopy} disabled={!people.length} onClick={() => void copyAddresses(people, separator)}>
              {t("Copy addresses")}
            </Button>
          </span>
          {part === "both" && !a.rule && (
            <Button appearance="danger" iconBefore={UserMinus} disabled={!people.length} onClick={removeFromA}>
              {t("Remove from “{0}”", a.name)}
            </Button>
          )}
          <Button appearance="primary" iconBefore={ListPlus} disabled={!people.length} onClick={newList}>
            {t("Make a new list of these")}
          </Button>
        </>
      }
    >
      <div className="compare-head">
        <span className="compare-list">
          <span className="dot" style={{ background: colorVar(a.color) }} />
          {a.name}
        </span>
        <span className="compare-with">{t("compared with")}</span>
        {others.length ? (
          <Select label={t("Other list")} value={otherId} options={others.map((l) => ({ value: l.id, label: `${l.name} (${l.members.length})` }))} onChange={setOtherId} />
        ) : (
          <span className="muted">{t("There is no other list yet.")}</span>
        )}
      </div>
      {other && (
        <>
          <div className="segmented" role="radiogroup" aria-label={t("Show")}>
            {(["onlyA", "onlyB", "both"] as Part[]).map((p) => (
              <button key={p} type="button" role="radio" aria-checked={part === p} className={cx("segment", part === p && "is-selected")} onClick={() => setPart(p)}>
                {label[p]}
              </button>
            ))}
          </div>
          <div className="compare-people">
            {people.length === 0 ? (
              <p className="picker-empty">{t("Nobody here.")}</p>
            ) : (
              people.slice(0, 1000).map((c) => (
                <div key={c.id} className="compare-row">
                  <span className={cx("cell-text", !c.name && "muted")}>{c.name || t("No name")}</span>
                  <span className="cell-text">{c.email}</span>
                </div>
              ))
            )}
            {people.length > 1000 && <p className="picker-empty">{t("and {0} more", people.length - 1000)}</p>}
          </div>
        </>
      )}
    </Modal>
  );
}
