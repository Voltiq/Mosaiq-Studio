/* The Tauri commands, typed. In a plain browser `mock.ts` answers them. */

import { invoke } from "@tauri-apps/api/core";
import { te } from "./i18n";
import type { DavStatus, DomainCheck, ExportFormat, ImportFile, Library, Loaded, OlOptions, OlReport, OlStatus, OlStore, SourceGroup, TbReport, TbStatus } from "./types";

export const loadLibrary = () => invoke<Loaded>("load_library");
export const saveLibrary = (library: Library) => invoke<void>("save_library", { library });
export const dataFolder = () => invoke<string>("data_folder");
export const readImport = (path: string) => invoke<ImportFile>("read_import", { path });
/** Writes the lists with these ids (all when null) from the library as last saved. */
export const exportLists = (path: string, format: ExportFormat, ids: string[] | null) => invoke<void>("export_lists", { path, format, ids });

export const thunderbirdStatus = () => invoke<TbStatus>("thunderbird_status");
export const thunderbirdSync = (profiles: string[]) => invoke<TbReport>("thunderbird_sync", { profiles });
export const thunderbirdDisconnect = (profile: string) => invoke<void>("thunderbird_disconnect", { profile });
export const outlookStatus = () => invoke<OlStatus>("outlook_status");
export const outlookSync = (options: OlOptions) => invoke<OlReport>("outlook_sync", { options });
export const outlookRemove = (options: OlOptions) => invoke<OlReport>("outlook_remove", { options });
/** The accounts and data files with a contacts folder (starts Outlook in the background if needed). */
export const outlookStores = () => invoke<OlStore[]>("outlook_stores");
/** Every contact group in Outlook other than Mosaiq Studio's own (starts Outlook in the background if needed). */
export const outlookGroups = () => invoke<SourceGroup[]>("outlook_groups");
/** Every mailing list in every Thunderbird address book other than Mosaiq Studio's own. */
export const thunderbirdGroups = () => invoke<SourceGroup[]>("thunderbird_groups");
/** The CardDAV address book on this PC: whether it runs, where, and its password. */
export const carddavStatus = () => invoke<DavStatus>("carddav_status");
export const carddavConfigure = (enabled: boolean, port: number, perList: boolean) => invoke<DavStatus>("carddav_configure", { enabled, port, perList });
export const carddavNewPassword = () => invoke<DavStatus>("carddav_new_password");

/** Whether each domain can receive mail (asks the name server; only the domain names leave the PC). */
export const checkDomains = (domains: string[]) => invoke<DomainCheck[]>("check_domains", { domains });

/** An error from Rust or the browser, as a sentence in the interface's language. */
export function errorText(e: unknown): string {
  if (typeof e === "string") return te(e);
  if (e instanceof Error) return te(e.message);
  return String(e);
}

export const inTauri = () => typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
