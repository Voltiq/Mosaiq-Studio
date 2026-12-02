import type { ReactNode } from "react";
import { useState } from "react";
import { Check, FolderOpen, RotateCw } from "lucide-react";
import { openPath } from "@tauri-apps/plugin-opener";
import { relaunch } from "@tauri-apps/plugin-process";
import { languageChoice, saveLanguageChoice, t, type LanguageChoice } from "../lib/i18n";
import { ACCENTS, type Prefs } from "../lib/settings";
import { useStore } from "../lib/store";
import type { ThemePreference } from "../lib/types";
import { cx } from "../lib/utils";
import { Modal } from "./Modal";
import { Button } from "./ui/Button";
import { Select } from "./ui/Select";

export interface SettingsProps {
  prefs: Prefs;
  setPrefs: (p: Partial<Prefs>) => void;
  theme: ThemePreference;
  setTheme: (t: ThemePreference) => void;
  onClose: () => void;
  /** Updates and About. */
  extra?: ReactNode;
}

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

export function Row({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <div className="settings-row">
      <div className="settings-label">
        {label}
        {hint && <span className="settings-hint">{hint}</span>}
      </div>
      {children}
    </div>
  );
}

export function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section className="settings-section" aria-labelledby={`set-${id}`}>
      <h3 className="eyebrow" id={`set-${id}`}>
        {title}
      </h3>
      {children}
    </section>
  );
}

function LanguageRow() {
  const [start] = useState(languageChoice);
  const [choice, setChoice] = useState<LanguageChoice>(start);
  return (
    <Row label={t("Language")} hint={choice !== start ? t("Applies the next time Mosaiq Studio starts.") : undefined}>
      <div className="settings-inline">
        {choice !== start && (
          <Button spacing="compact" iconBefore={RotateCw} onClick={() => void relaunch().catch(() => {})}>
            {t("Restart now")}
          </Button>
        )}
        <Select
          label={t("Language")}
          value={choice}
          options={[
            { value: "system", label: t("Same as Windows") },
            { value: "en", label: "English" },
            { value: "de", label: "Deutsch" },
            { value: "es", label: "Español" },
            { value: "fr", label: "Français" },
          ]}
          onChange={(c) => {
            setChoice(c);
            saveLanguageChoice(c);
          }}
        />
      </div>
    </Row>
  );
}

export function SettingsDialog({ prefs, setPrefs, theme, setTheme, onClose, extra }: SettingsProps) {
  const { folder } = useStore();
  return (
    <Modal title={t("Settings")} size="medium" className="settings" onClose={onClose}>
      <Section id="appearance" title={t("Appearance")}>
        <Row label={t("Theme")}>
          <Segmented
            label={t("Theme")}
            value={theme}
            options={[
              { value: "dark", label: t("Dark") },
              { value: "light", label: t("Light") },
              { value: "system", label: t("Windows") },
            ]}
            onChange={setTheme}
          />
        </Row>
        <LanguageRow />
        <Row label={t("Accent colour")}>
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
        </Row>
      </Section>
      <Section id="sending" title={t("Writing emails")}>
        <Row label={t("Put the addresses in")} hint={t("Bcc: recipients don't see each other's addresses. To: everyone sees everyone.")}>
          <Segmented
            label={t("Put the addresses in")}
            value={prefs.sendField}
            options={[
              { value: "bcc", label: t("Bcc") },
              { value: "to", label: t("To") },
            ]}
            onChange={(sendField) => setPrefs({ sendField })}
          />
        </Row>
        <Row label={t("Separate copied addresses with")} hint={t("Outlook expects a semicolon; most other apps take either.")}>
          <Segmented
            label={t("Separate copied addresses with")}
            value={prefs.separator}
            options={[
              { value: "; ", label: t("Semicolon ;") },
              { value: ", ", label: t("Comma ,") },
            ]}
            onChange={(separator) => setPrefs({ separator })}
          />
        </Row>
      </Section>
      <Section id="lists" title={t("Lists")}>
        <Row label={t("Ask before deleting")} hint={t("Deleting can always be undone with Ctrl+Z.")}>
          <Toggle label={t("Ask before deleting")} checked={prefs.confirmDelete} onChange={(confirmDelete) => setPrefs({ confirmDelete })} />
        </Row>
        <Row label={t("Where your lists are kept")} hint={<span className="path-text">{folder || "—"}</span>}>
          <Button iconBefore={FolderOpen} disabled={!folder} onClick={() => void openPath(folder).catch(() => {})}>
            {t("Open folder")}
          </Button>
        </Row>
        <p className="settings-hint">{t("Saved on every change. The previous version and one copy a day for two weeks are kept as backups.")}</p>
      </Section>
      {extra}
    </Modal>
  );
}
