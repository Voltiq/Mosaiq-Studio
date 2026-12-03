import { useEffect, useState } from "react";
import { getVersion } from "@tauri-apps/api/app";
import { openUrl } from "@tauri-apps/plugin-opener";
import { Download, ExternalLink, RefreshCw } from "lucide-react";
import { errorText } from "../lib/api";
import { t } from "../lib/i18n";
import type { Prefs } from "../lib/settings";
import { findUpdate, installUpdate, type Update } from "../lib/updates";
import { Toggle } from "./SettingsDialog";
import { Button } from "./ui/Button";

const REPO = "https://github.com/Voltiq/Mosaiq-Studio";

/** Settings › Updates: look for a new version, install it, and whether to ask when one is out. */
export function UpdatesSetting({ prefs, setPrefs }: { prefs: Prefs; setPrefs: (p: Partial<Prefs>) => void }) {
  const [update, setUpdate] = useState<Update | null>(null);
  const [state, setState] = useState<"idle" | "checking" | "none" | "found" | "installing" | "failed">("idle");
  const [note, setNote] = useState<string | null>(null);

  async function check() {
    setState("checking");
    setNote(null);
    try {
      const found = await findUpdate();
      setUpdate(found);
      setState(found ? "found" : "none");
    } catch (e) {
      setState("failed");
      setNote(errorText(e));
    }
  }

  async function install() {
    if (!update) return;
    setState("installing");
    try {
      await installUpdate(update, (f) => setNote(f == null ? t("Downloading…") : t("Downloading… {0}%", Math.round(f * 100))));
    } catch (e) {
      setState("failed");
      setNote(errorText(e));
    }
  }

  const title =
    state === "found" && update
      ? t("Mosaiq Studio {0} is available", update.version)
      : state === "none"
        ? t("Mosaiq Studio is up to date")
        : state === "installing"
          ? t("Installing the update…")
          : state === "failed"
            ? t("Couldn't check for updates")
            : t("Check for a new version");
  const hint = state === "found" ? t("It installs on its own, then Mosaiq Studio starts again.") : (note ?? t("New versions come from the project's releases on GitHub, signed so only real ones install."));

  return (
    <>
      <div className="update-card">
        <div className="update-card-text">
          <span className="switch-card-label">{title}</span>
          <span className="switch-card-desc">{hint}</span>
        </div>
        {state === "found" ? (
          <Button appearance="primary" iconBefore={Download} onClick={install}>
            {t("Install and restart")}
          </Button>
        ) : (
          <Button iconBefore={RefreshCw} loading={state === "checking" || state === "installing"} onClick={check}>
            {t("Check now")}
          </Button>
        )}
      </div>
      <div className="settings-grid">
        <div className={`switch-card${prefs.updatePrompt ? " is-on" : ""}`}>
          <div className="switch-card-text" onClick={() => setPrefs({ updatePrompt: !prefs.updatePrompt })}>
            <span className="switch-card-label">{t("Ask when a new version is out")}</span>
            <span className="switch-card-desc">{t("Shows what's new and installs with one click. Off: a quiet notice instead.")}</span>
          </div>
          <Toggle checked={prefs.updatePrompt} onChange={(v) => setPrefs({ updatePrompt: v })} label={t("Ask when a new version is out")} />
        </div>
      </div>
    </>
  );
}

/** Settings › About: the version and where the project lives. */
export function AboutSetting() {
  const [version, setVersion] = useState("");
  useEffect(() => {
    getVersion()
      .then(setVersion)
      .catch(() => setVersion(""));
  }, []);
  return (
    <div className="about-card">
      <img src="/app-icon.svg" alt="" className="about-icon" />
      <div className="about-text">
        <span className="switch-card-label">{version ? t("Mosaiq Studio {0}", version) : "Mosaiq Studio"}</span>
        <span className="switch-card-desc">{t("Open source under the MIT license. Your lists stay on this PC; only the update check goes online.")}</span>
      </div>
      <Button iconBefore={ExternalLink} onClick={() => void openUrl(REPO).catch(() => {})}>
        {t("Project on GitHub")}
      </Button>
    </div>
  );
}
