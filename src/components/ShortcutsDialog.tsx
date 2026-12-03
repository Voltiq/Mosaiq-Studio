import { t } from "../lib/i18n";
import { Modal } from "./Modal";
import { Kbd } from "./ui/Feedback";

/** Every keyboard shortcut, on one sheet (Ctrl+/). */
export function ShortcutsDialog({ onClose }: { onClose: () => void }) {
  const groups: [string, [string, string][]][] = [
    [
      t("Anywhere"),
      [
        ["Ctrl+1 … Ctrl+3", t("Go to a page")],
        ["Ctrl+N", t("New list")],
        ["Ctrl+I", t("Import from a file")],
        ["Ctrl+Z", t("Undo")],
        ["Ctrl+Y", t("Redo")],
        ["Ctrl+Shift+F", t("Find a list")],
        ["Ctrl+,", t("Settings")],
        ["F1", t("Manual")],
        ["Ctrl+/", t("Keyboard shortcuts")],
      ],
    ],
    [
      t("In a list"),
      [
        ["Ctrl+L", t("Add addresses")],
        ["Ctrl+F", t("Search the list")],
        ["F2", t("Rename the list")],
        ["Ctrl+Enter", t("Write an email to the list")],
        ["Ctrl+Shift+C", t("Copy all addresses")],
        ["↑ ↓ Shift+↑ ↓", t("Move and select")],
        ["Ctrl+A", t("Select all")],
        ["Enter", t("Edit the name")],
        ["Shift+F10", t("Menu of the selected addresses")],
        ["Del", t("Remove the selected addresses")],
        ["Esc", t("Clear the selection")],
      ],
    ],
  ];
  return (
    <Modal title={t("Keyboard shortcuts")} onClose={onClose}>
      {groups.map(([title, rows]) => (
        <section key={title} className="shortcut-group">
          <h3 className="eyebrow">{title}</h3>
          <dl className="facts">
            {rows.map(([keys, what]) => (
              <div key={keys} className="fact">
                <dt>
                  <Kbd>{keys}</Kbd>
                </dt>
                <dd>{what}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </Modal>
  );
}
