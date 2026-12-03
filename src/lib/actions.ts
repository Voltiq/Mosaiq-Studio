/*
 * Actions that talk to the system: file dialogs, exports, the clipboard
 * and the mail app. Each says what happened in a toast.
 */

import { open, save } from "@tauri-apps/plugin-dialog";
import { openUrl, revealItemInDir } from "@tauri-apps/plugin-opener";
import * as api from "./api";
import { t } from "./i18n";
import { saveNow } from "./store";
import { toast } from "./toast";
import type { Contact, ExportFormat, ImportFile } from "./types";

/** Settings that change how emails are opened and files named; set by the app from the preferences. */
const options = { subject: "", exportDate: false };

export function configureActions(o: Partial<typeof options>) {
  Object.assign(options, o);
}

/** Today as 2026-12-03, for file names. */
export function today(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export const IMPORT_EXTENSIONS = ["xlsx", "xlsm", "xlsb", "xls", "ods", "csv", "tsv", "txt", "vcf", "ldif"];

/** Asks for a file to import and reads it; null when cancelled or unreadable (a toast says why). */
export async function pickImport(): Promise<ImportFile | null> {
  const path = await open({
    multiple: false,
    directory: false,
    title: t("Import addresses"),
    filters: [
      { name: t("Spreadsheets, CSV, vCard, LDIF and text"), extensions: IMPORT_EXTENSIONS },
      { name: t("All files"), extensions: ["*"] },
    ],
  }).catch(() => null);
  if (!path || Array.isArray(path)) return null;
  return readImport(path);
}

export async function readImport(path: string): Promise<ImportFile | null> {
  try {
    return await api.readImport(path);
  } catch (e) {
    toast({ kind: "error", title: t("Couldn't read the file"), description: api.errorText(e) });
    return null;
  }
}

export interface FormatInfo {
  format: ExportFormat;
  label: () => string;
  /** Which apps read it. */
  apps: () => string;
  ext: string;
}

export const FORMATS: FormatInfo[] = [
  { format: "xlsx", label: () => t("Excel workbook"), apps: () => t("One sheet per list"), ext: "xlsx" },
  { format: "csv", label: () => t("CSV file"), apps: () => t("List, name and address per row"), ext: "csv" },
  { format: "google", label: () => t("Google Contacts (CSV)"), apps: () => t("Gmail: each list becomes a label"), ext: "csv" },
  { format: "outlook", label: () => t("Outlook contacts (CSV)"), apps: () => t("New Outlook and Outlook.com: each list becomes a category"), ext: "csv" },
  { format: "vcard3", label: () => t("vCard 3.0"), apps: () => t("Apple Mail and iCloud, eM Client, Mailbird and most other apps"), ext: "vcf" },
  { format: "vcard4", label: () => t("vCard 4.0"), apps: () => t("Apps that read groups as vCard 4.0 (KIND:group)"), ext: "vcf" },
  { format: "ldif", label: () => t("LDIF"), apps: () => t("Thunderbird, Evolution, SeaMonkey and directory tools"), ext: "ldif" },
];

/** A file name from a list's name: no characters Windows forbids. */
export function fileName(name: string): string {
  return name.replace(/[<>:"/\\|?*\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim() || "Mosaiq Studio";
}

/** Exports these lists (all when `ids` is null) to a file the user picks. */
export async function exportTo(format: ExportFormat, ids: string[] | null, baseName: string): Promise<void> {
  const info = FORMATS.find((f) => f.format === format) ?? FORMATS[0];
  const suffix = format === "google" ? " (Google)" : format === "outlook" ? " (Outlook)" : "";
  const path = await save({
    title: t("Export lists"),
    defaultPath: `${fileName(baseName)}${suffix}${options.exportDate ? ` ${today()}` : ""}.${info.ext}`,
    filters: [{ name: info.label(), extensions: [info.ext] }],
  }).catch(() => null);
  if (!path) return;
  try {
    // Rust exports the library as last saved: save the latest change first.
    await saveNow();
    await api.exportLists(path, format, ids);
    toast({
      kind: "success",
      title: t("Exported"),
      description: path,
      action: { label: t("Show in folder"), run: () => void revealItemInDir(path).catch(() => {}) },
    });
  } catch (e) {
    toast({ kind: "error", title: t("Couldn't export"), description: api.errorText(e) });
  }
}

export function joinAddresses(contacts: Contact[], separator: string): string {
  return contacts.map((c) => c.email).join(separator);
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older web views: through a hidden text field.
    const area = document.createElement("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  }
}

export async function copyAddresses(contacts: Contact[], separator: string) {
  if (!contacts.length) return;
  const ok = await copyText(joinAddresses(contacts, separator));
  if (ok) toast({ kind: "success", title: t("{0} addresses copied", contacts.length), description: t("Paste them into To, Cc or Bcc of any email.") });
  else toast({ kind: "error", title: t("Couldn't copy to the clipboard") });
}

/** Windows hands long mailto: links over unreliably; beyond this the addresses go to the clipboard instead. */
const MAILTO_LIMIT = 2000;

/**
 * Opens a new email in the default mail app with these addresses in To or Bcc. The subject is the one
 * from Settings, with "{list}" replaced by the list's name.
 */
export async function writeEmail(contacts: Contact[], field: "to" | "bcc", separator: string, listName = "") {
  if (!contacts.length) return;
  const subject = options.subject.replace(/\{list\}/g, listName).replace(/\s+/g, " ").trim();
  const list = contacts.map((c) => c.email).join(",");
  const query = subject ? `subject=${encodeURIComponent(subject)}` : "";
  const url = field === "to" ? `mailto:${encodeURI(list)}${query ? `?${query}` : ""}` : `mailto:?bcc=${encodeURIComponent(list)}${query ? `&${query}` : ""}`;
  if (url.length <= MAILTO_LIMIT) {
    await openUrl(url).catch((e) => toast({ kind: "error", title: t("Couldn't open your mail app"), description: api.errorText(e) }));
    return;
  }
  const ok = await copyText(joinAddresses(contacts, separator));
  await openUrl(query ? `mailto:?${query}` : "mailto:").catch(() => {});
  toast({
    kind: ok ? "info" : "error",
    title: t("{0} addresses copied", contacts.length),
    description: field === "to" ? t("Too many for a link: paste them into To.") : t("Too many for a link: paste them into Bcc."),
  });
}
