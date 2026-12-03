/*
 * Settings, laid out as in Logiq Studio: the sections on the left (with a
 * search that finds a setting by its name), the chosen section on the right.
 * Everything applies at once; only the language waits for the next start.
 */

import { useState, type ReactNode } from "react";
import {
  BookOpen,
  Check,
  FileUp,
  FolderOpen,
  Keyboard,
  Layers,
  MailPlus,
  Palette,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Search,
  Send,
  X,
  type LucideIcon,
} from "lucide-react";
import { openPath } from "@tauri-apps/plugin-opener";
import { relaunch } from "@tauri-apps/plugin-process";
import { LANGUAGE_NAMES, languageChoice, saveLanguageChoice, t, type LanguageChoice } from "../lib/i18n";
import { ACCENTS, SYNC_DELAYS, ZOOMS, resetPrefs, type ListSort, type Prefs } from "../lib/settings";
import { useStore } from "../lib/store";
import type { ThemePreference } from "../lib/types";
import { cx, MOD } from "../lib/utils";
import { ConfirmDialog } from "./Dialogs";
import { Modal } from "./Modal";
import { AboutSetting, UpdatesSetting } from "./UpdatesSection";
import { Button, IconButton } from "./ui/Button";
import { Select } from "./ui/Select";

export type SettingsSection = "appearance" | "lists" | "sending" | "apps" | "files" | "updates";

export interface SettingsProps {
  prefs: Prefs;
  setPrefs: (p: Partial<Prefs>) => void;
  theme: ThemePreference;
  setTheme: (t: ThemePreference) => void;
  compact: boolean;
  setCompact: (c: boolean) => void;
  onClose: () => void;
  onShortcuts: () => void;
  onManual: () => void;
  onMailApps: () => void;
  section?: SettingsSection;
}

const REMEMBER = "mosaiq-studio.settings.section";

/* ----- Pieces ----- */

export function Segmented<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="segmented" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          className={cx("segment", value === o.value && "is-selected")}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      data-tooltip={label}
      disabled={disabled}
      className={cx("toggle", checked && "is-on")}
      onClick={() => onChange(!checked)}
    >
      <span className="toggle-knob" />
    </button>
  );
}

/** A switch with what it does, as a card (two of them side by side). */
function SwitchCard({ label, description, checked, onChange }: { label: string; description?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className={cx("switch-card", checked && "is-on")} onClick={(e) => e.target === e.currentTarget && onChange(!checked)}>
      <div className="switch-card-text" onClick={() => onChange(!checked)}>
        <span className="switch-card-label">{label}</span>
        {description && <span className="switch-card-desc">{description}</span>}
      </div>
      <Toggle label={label} checked={checked} onChange={onChange} />
    </div>
  );
}

/** A labelled control, with an optional line under it. */
function Field({ label, hint, children, wide }: { label: string; hint?: ReactNode; children: ReactNode; wide?: boolean }) {
  return (
    <div className={cx("set-field", wide && "is-wide")}>
      <span className="field-label">{label}</span>
      {children}
      {hint && <span className="set-hint">{hint}</span>}
    </div>
  );
}

const THEMES: { value: ThemePreference; label: () => string }[] = [
  { value: "system", label: () => t("Same as Windows") },
  { value: "dark", label: () => t("Graphite (dark)") },
  { value: "light", label: () => t("Porcelain (light)") },
];

/** The theme as three small pictures of the window. */
function ThemeCards({ theme, setTheme }: { theme: ThemePreference; setTheme: (t: ThemePreference) => void }) {
  return (
    <div className="theme-cards" role="radiogroup" aria-label={t("Theme")}>
      {THEMES.map((x) => (
        <button key={x.value} type="button" role="radio" aria-checked={theme === x.value} className={cx("theme-card", theme === x.value && "is-on")} onClick={() => setTheme(x.value)}>
          <span className={`theme-preview is-${x.value}`} aria-hidden="true">
            <span className="tp-rail" />
            <span className="tp-side" />
            <span className="tp-main">
              <span className="tp-line" />
              <span className="tp-line is-short" />
              <span className="tp-line is-accent" />
            </span>
          </span>
          <span className="theme-card-label">{x.label()}</span>
        </button>
      ))}
    </div>
  );
}

function LanguageField() {
  const [start] = useState(languageChoice);
  const [choice, setChoice] = useState<LanguageChoice>(start);
  return (
    <Field label={t("Language")} hint={choice !== start ? t("Applies the next time Mosaiq Studio starts.") : undefined}>
      <div className="set-inline">
        <Select
          label={t("Language")}
          value={choice}
          className="set-select"
          options={[{ value: "system" as LanguageChoice, label: t("Same as Windows") }, ...LANGUAGE_NAMES.map((l) => ({ value: l.code as LanguageChoice, label: l.name }))]}
          onChange={(c) => {
            setChoice(c);
            saveLanguageChoice(c);
          }}
        />
        {choice !== start && (
          <Button iconBefore={RotateCw} onClick={() => void relaunch().catch(() => location.reload())}>
            {t("Restart now")}
          </Button>
        )}
      </div>
    </Field>
  );
}

interface Section {
  id: SettingsSection;
  icon: LucideIcon;
  title: () => string;
  /** What a search finds the section by: the names of its settings. */
  terms: () => string[];
  body: () => ReactNode;
}

/* ----- The dialog ----- */

export function SettingsDialog(props: SettingsProps) {
  const { prefs, setPrefs, theme, setTheme, compact, setCompact, onClose } = props;
  const { folder } = useStore();
  const [dialog, setDialog] = useState<ReactNode>(null);

  const sections: Section[] = [
    {
      id: "appearance",
      icon: Palette,
      title: () => t("Appearance"),
      terms: () => [t("Theme"), t("Accent colour"), t("Language"), t("Size"), t("Hide page names"), t("Less motion"), "Graphite", "Porcelain"],
      body: () => (
        <>
          <ThemeCards theme={theme} setTheme={setTheme} />
          <Field label={t("Accent colour")}>
            <div className="accent-swatches" role="radiogroup" aria-label={t("Accent colour")}>
              {ACCENTS.map((a) => (
                <button
                  key={a.value}
                  type="button"
                  role="radio"
                  aria-checked={prefs.accent === a.value}
                  aria-label={t(a.name)}
                  data-tooltip={t(a.name)}
                  className={cx("accent-swatch", prefs.accent === a.value && "is-selected")}
                  style={{ ["--swatch" as string]: a.value }}
                  onClick={() => setPrefs({ accent: a.value })}
                >
                  {prefs.accent === a.value && <Check size={14} aria-hidden="true" />}
                </button>
              ))}
            </div>
          </Field>
          <div className="set-row">
            <LanguageField />
            <Field label={t("Size")} hint={t("Everything in the window, larger or smaller.")}>
              <Segmented label={t("Size")} value={prefs.zoom} options={ZOOMS.map((z) => ({ value: z, label: `${z} %` }))} onChange={(zoom) => setPrefs({ zoom })} />
            </Field>
          </div>
          <div className="settings-grid">
            <SwitchCard label={t("Hide page names")} description={t("Only icons in the bar on the left, for more room.")} checked={compact} onChange={setCompact} />
            <SwitchCard label={t("Less motion")} description={t("No sliding and fading of dialogs, menus and pages.")} checked={prefs.reduceMotion} onChange={(reduceMotion) => setPrefs({ reduceMotion })} />
          </div>
        </>
      ),
    },
    {
      id: "lists",
      icon: Layers,
      title: () => t("Lists and addresses"),
      terms: () => [t("Order of the lists"), t("Open the last list at start"), t("Ask before deleting"), t("Point out typos"), t("Where your lists are kept"), t("Backups")],
      body: () => (
        <>
          <Field label={t("Order of the lists")} hint={t("Also under the sort button above the lists.")}>
            <Select
              label={t("Order of the lists")}
              value={prefs.listSort}
              className="set-select"
              options={[
                { value: "manual" as ListSort, label: t("Order created") },
                { value: "name" as ListSort, label: t("Name") },
                { value: "size" as ListSort, label: t("Size") },
                { value: "modified" as ListSort, label: t("Last changed") },
              ]}
              onChange={(listSort) => setPrefs({ listSort })}
            />
          </Field>
          <div className="settings-grid">
            <SwitchCard label={t("Open the last list at start")} description={t("Otherwise the first list in the order above.")} checked={prefs.openLastList} onChange={(openLastList) => setPrefs({ openLastList })} />
            <SwitchCard label={t("Ask before deleting")} description={t("Deleting can always be undone with Ctrl+Z.")} checked={prefs.confirmDelete} onChange={(confirmDelete) => setPrefs({ confirmDelete })} />
            <SwitchCard label={t("Point out typos")} description={t("Marks domains like gmial.com and offers the fix with one click.")} checked={prefs.showTypos} onChange={(showTypos) => setPrefs({ showTypos })} />
          </div>
          <h4 className="set-heading">{t("Where your lists are kept")}</h4>
          <div className="set-path">
            <code className="path-text">{folder || "—"}</code>
            <Button iconBefore={FolderOpen} disabled={!folder} onClick={() => void openPath(folder).catch(() => {})}>
              {t("Open folder")}
            </Button>
          </div>
          <p className="set-hint">{t("Saved on every change. The previous version and one copy a day for two weeks are kept as backups.")}</p>
        </>
      ),
    },
    {
      id: "sending",
      icon: Send,
      title: () => t("Writing emails"),
      terms: () => [t("Put the addresses in"), t("Separate copied addresses with"), t("Subject"), "Bcc", "To"],
      body: () => (
        <>
          <div className="set-row">
            <Field label={t("Put the addresses in")} hint={t("Bcc: recipients don't see each other's addresses. To: everyone sees everyone.")}>
              <Segmented
                label={t("Put the addresses in")}
                value={prefs.sendField}
                options={[
                  { value: "bcc", label: t("Bcc") },
                  { value: "to", label: t("To") },
                ]}
                onChange={(sendField) => setPrefs({ sendField })}
              />
            </Field>
            <Field label={t("Separate copied addresses with")} hint={t("Outlook expects a semicolon; most other apps take either.")}>
              <Segmented
                label={t("Separate copied addresses with")}
                value={prefs.separator}
                options={[
                  { value: "; ", label: t("Semicolon ;") },
                  { value: ", ", label: t("Comma ,") },
                ]}
                onChange={(separator) => setPrefs({ separator })}
              />
            </Field>
          </div>
          <Field label={t("Subject")} hint={t("Filled in when Mosaiq Studio opens a new email; {0} becomes the list's name.", "{list}")} wide>
            <input
              className="text-input"
              value={prefs.emailSubject}
              maxLength={200}
              placeholder={t("Empty: no subject")}
              onChange={(e) => setPrefs({ emailSubject: e.target.value })}
            />
          </Field>
        </>
      ),
    },
    {
      id: "apps",
      icon: MailPlus,
      title: () => t("Mail apps"),
      terms: () => [t("Wait before syncing"), t("Report failed syncs"), "Outlook", "Thunderbird", "CardDAV"],
      body: () => (
        <>
          <Field label={t("Wait before syncing")} hint={t("After a change, the mail apps that are switched on are brought up to date this much later. Several changes in a row become one sync.")}>
            <Segmented
              label={t("Wait before syncing")}
              value={prefs.syncDelay}
              options={SYNC_DELAYS.map((s) => ({ value: s, label: s < 60 ? t("{0} s", s) : t("{0} min", s / 60) }))}
              onChange={(syncDelay) => setPrefs({ syncDelay })}
            />
          </Field>
          <div className="settings-grid">
            <SwitchCard
              label={t("Report failed syncs")}
              description={t("A message when an automatic sync goes wrong. The Mail apps page always shows the last result.")}
              checked={prefs.syncAlerts}
              onChange={(syncAlerts) => setPrefs({ syncAlerts })}
            />
          </div>
          <div className="settings-callout">
            <span>{t("Outlook, Thunderbird and the live address book are switched on and set up under Mail apps.")}</span>
            <Button
              spacing="compact"
              appearance="primary"
              onClick={() => {
                onClose();
                props.onMailApps();
              }}
            >
              {t("Open Mail apps")}
            </Button>
          </div>
        </>
      ),
    },
    {
      id: "files",
      icon: FileUp,
      title: () => t("Import and export"),
      terms: () => [t("Date in file names"), t("Import"), t("Export")],
      body: () => (
        <>
          <div className="settings-grid">
            <SwitchCard
              label={t("Date in file names")}
              description={t("Exports are named like “Team 2026-12-03.xlsx”, so older ones aren't overwritten.")}
              checked={prefs.exportDate}
              onChange={(exportDate) => setPrefs({ exportDate })}
            />
          </div>
          <p className="set-hint">
            {t("Imports read Excel, OpenDocument, CSV, vCard, LDIF and plain text. Columns for name, address, company, department, phone, notes and lists are guessed and can be changed before importing. Unsubscribed addresses are always left out.")}
          </p>
        </>
      ),
    },
    {
      id: "updates",
      icon: RefreshCw,
      title: () => t("Updates and help"),
      terms: () => [t("Updates"), t("Ask when a new version is out"), t("Manual"), t("Keyboard shortcuts"), t("About"), t("Reset all settings")],
      body: () => (
        <>
          <UpdatesSetting prefs={prefs} setPrefs={setPrefs} />
          <h4 className="set-heading">{t("Help")}</h4>
          <div className="set-buttons">
            <Button
              iconBefore={BookOpen}
              onClick={() => {
                onClose();
                props.onManual();
              }}
            >
              {t("Manual")}
            </Button>
            <Button
              iconBefore={Keyboard}
              onClick={() => {
                onClose();
                props.onShortcuts();
              }}
            >
              {t("Keyboard shortcuts")}
            </Button>
            <Button
              appearance="subtle"
              iconBefore={RotateCcw}
              onClick={() =>
                setDialog(
                  <ConfirmDialog
                    title={t("Reset all settings?")}
                    confirmLabel={t("Reset")}
                    onClose={() => setDialog(null)}
                    onConfirm={() => {
                      setPrefs(resetPrefs(prefs));
                      setTheme("dark");
                      setCompact(false);
                    }}
                  >
                    {t("Theme, colours, size and every option here go back to how they were at first. Your lists, the language and the mail app connections stay as they are.")}
                  </ConfirmDialog>,
                )
              }
            >
              {t("Reset all settings")}
            </Button>
          </div>
          <AboutSetting />
        </>
      ),
    },
  ];

  const [current, setCurrent] = useState<SettingsSection>(() => {
    if (props.section) return props.section;
    try {
      const saved = localStorage.getItem(REMEMBER) as SettingsSection | null;
      return saved && sections.some((x) => x.id === saved) ? saved : "appearance";
    } catch {
      return "appearance";
    }
  });
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const matches = q ? sections.filter((x) => [x.title(), ...x.terms()].some((term) => term.toLowerCase().includes(q))) : [];
  const pick = (id: SettingsSection) => {
    setCurrent(id);
    setQuery("");
    try {
      localStorage.setItem(REMEMBER, id);
    } catch {
      // Remembered for this time only.
    }
  };
  const shown = q ? matches : sections.filter((x) => x.id === current);

  return (
    <Modal title={t("Settings")} size="large" className="settings-modal" onClose={onClose}>
      <div className="settings-layout">
        <nav className="settings-nav" aria-label={t("Settings")}>
          <label className="settings-search">
            <Search size={14} aria-hidden="true" />
            <input value={query} placeholder={t("Search settings")} aria-label={t("Search settings")} spellCheck={false} onChange={(e) => setQuery(e.target.value)} />
            {query && <IconButton icon={X} label={t("Clear")} spacing="compact" onClick={() => setQuery("")} />}
          </label>
          {sections.map((x) => {
            const Icon = x.icon;
            const on = q ? matches.includes(x) : x.id === current;
            return (
              <button
                key={x.id}
                type="button"
                className={cx("settings-nav-item", on && "is-on", q && !on && "is-dim")}
                aria-current={on && !q ? "page" : undefined}
                onClick={() => pick(x.id)}
              >
                <Icon size={16} aria-hidden="true" />
                <span>{x.title()}</span>
              </button>
            );
          })}
          <span className="settings-nav-foot">{t("{0} opens Settings", `${MOD}+,`)}</span>
        </nav>
        <div className="settings-pane" key={q ? "search" : current}>
          {shown.length === 0 && <p className="settings-empty">{t("No setting matches “{0}”.", query.trim())}</p>}
          {shown.map((x) => (
            <section key={x.id} className="settings-section" aria-label={x.title()}>
              <h3 className="settings-section-title">{x.title()}</h3>
              {x.body()}
            </section>
          ))}
        </div>
      </div>
      {dialog}
    </Modal>
  );
}

