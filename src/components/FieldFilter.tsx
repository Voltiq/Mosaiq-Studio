/*
 * Narrowing a table down to one company or department: a Filter button
 * with the values people have, and the active filter as a chip.
 */

import { ListFilter, X } from "lucide-react";
import { t } from "../lib/i18n";
import type { FieldFilter } from "../lib/library";
import { fieldLabel } from "../lib/smart";
import type { Contact, ExtraField } from "../lib/types";
import { fieldValues } from "./ContactDialog";
import { Button } from "./ui/Button";
import type { MenuItem, MenuRequest } from "./ui/Menu";

const FILTERABLE: ExtraField[] = ["company", "department"];

export function FieldFilterButton({
  contacts,
  filter,
  onChange,
  openMenu,
}: {
  contacts: Contact[];
  filter: FieldFilter | null;
  onChange: (f: FieldFilter | null) => void;
  openMenu: (m: MenuRequest) => void;
}) {
  const values = FILTERABLE.map((f) => ({ field: f, values: fieldValues(contacts, f) })).filter((x) => x.values.length);
  if (!values.length && !filter) return null;
  if (filter) {
    return (
      <span className="filter-chip">
        <ListFilter size={13} aria-hidden="true" />
        {fieldLabel(filter.field)}: <b>{filter.value}</b>
        <button type="button" className="filter-chip-x" aria-label={t("Remove filter")} data-tooltip={t("Remove filter")} onClick={() => onChange(null)}>
          <X size={13} aria-hidden="true" />
        </button>
      </span>
    );
  }
  return (
    <Button
      spacing="compact"
      appearance="subtle"
      iconBefore={ListFilter}
      onClick={(e) => {
        const items: MenuItem[] = [];
        for (const v of values) {
          if (items.length) items.push({ type: "separator" });
          items.push({ type: "heading", label: fieldLabel(v.field) });
          for (const value of v.values.slice(0, 25)) {
            const n = contacts.filter((c) => (c[v.field] ?? "").trim().toLowerCase() === value.toLowerCase()).length;
            items.push({ label: `${value} (${n})`, onSelect: () => onChange({ field: v.field, value }) });
          }
        }
        openMenu({ anchor: e.currentTarget, items });
      }}
    >
      {t("Filter")}
    </Button>
  );
}
