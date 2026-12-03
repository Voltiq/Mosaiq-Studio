/* The shapes that cross between the interface and Rust. */

export interface Contact {
  id: string;
  email: string;
  name: string;
  company?: string;
  department?: string;
  phone?: string;
  notes?: string;
}

/** The fields a contact has besides name and address. */
export type ExtraField = "company" | "department" | "phone" | "notes";
export const EXTRA_FIELDS: ExtraField[] = ["company", "department", "phone", "notes"];

/** What a smart list's condition looks at. */
export type RuleField = ExtraField | "name" | "email" | "domain";
export type RuleOp = "is" | "isNot" | "contains" | "notContains" | "empty" | "notEmpty";

export interface Condition {
  field: RuleField;
  op: RuleOp;
  value: string;
}

/**
 * A smart list: the people in `from` (any or all of those lists; everyone when empty), minus the
 * people in `without`, who meet every condition. Kept up to date with every change.
 */
export interface SmartRule {
  from: string[];
  match: "any" | "all";
  without: string[];
  where: Condition[];
}

/** A person as they were when they joined or left a list. */
export interface Snapshot {
  id: string;
  email: string;
  name: string;
}

/** One change to a list's members. */
export interface HistoryEntry {
  list: string;
  /** Milliseconds since 1970. */
  time: number;
  added?: Snapshot[];
  removed?: Snapshot[];
  /** What the change was called (the undo label), e.g. "Import". */
  label?: string;
}

export interface MailList {
  id: string;
  name: string;
  description: string;
  /** One of COLORS (lib/colors.ts). */
  color: string;
  /** Contact ids, in the order they were added. */
  members: string[];
  /** Milliseconds since 1970. */
  created: number;
  modified: number;
  /** Set for a smart list; its members then follow the rule. */
  rule?: SmartRule;
}

export interface Library {
  version: number;
  contacts: Contact[];
  lists: MailList[];
  /** Unsubscribed: addresses, or whole domains as "@example.com", that never go into a list. */
  blocked: Blocked[];
  /** Who joined or left each list, and when (newest last). */
  history?: HistoryEntry[];
}

export interface Blocked {
  email: string;
  /** Milliseconds since 1970. */
  added: number;
}

/** A contact group or mailing list found in Outlook or Thunderbird, to import. */
export interface SourceGroup {
  id: string;
  name: string;
  /** Where it is: the account and folder, or the profile and address book. */
  source: string;
  members: { name: string; email: string }[];
}

export interface Loaded {
  library: Library;
  warning: string | null;
  folder: string;
}

export interface Table {
  name: string;
  rows: string[][];
}

export interface ImportFile {
  name: string;
  kind: "sheet" | "csv" | "vcard" | "ldif" | "text";
  tables: Table[];
  text: string | null;
}

export interface TbProfile {
  path: string;
  name: string;
  default: boolean;
  connected: boolean;
}

export interface TbStatus {
  installed: boolean;
  running: boolean;
  profiles: TbProfile[];
}

export interface TbReport {
  lists: number;
  members: number;
  profiles: number;
  restart: boolean;
}

export interface OlStatus {
  installed: boolean;
  running: boolean;
  version: string | null;
  newOutlook: boolean;
}

/** An Outlook account or data file the lists can go into. */
export interface OlStore {
  id: string;
  name: string;
  isDefault: boolean;
  exchange: boolean;
  /** The mailbox of an account set up in Outlook (not a shared mailbox or an extra data file). */
  account: boolean;
}

/** `storeId` for every account set up in Outlook. */
export const ALL_ACCOUNTS = "*";

/** Where in Outlook: "own" folder, groups in the main Contacts ("groups-main"), or everything there ("main"). */
export type OlLayout = "own" | "groups-main" | "main";

export interface OlOptions {
  /** Empty for the default account, "*" for every account. */
  storeId: string;
  layout: OlLayout;
  categories: boolean;
}

export interface OlReport {
  ok: boolean;
  error: string | null;
  created: number;
  updated: number;
  removed: number;
  unchanged: number;
  parts: number;
  skipped: string[];
  moved: number;
  /** New lists held back until they stop changing; the next sync makes them. */
  waiting: number;
}

/** The CardDAV server on this PC. */
export interface DavStatus {
  enabled: boolean;
  running: boolean;
  port: number;
  url: string;
  username: string;
  password: string;
  /** One address book per list as well. */
  perList: boolean;
  error: string | null;
  /** When a mail app last asked, and which one. */
  lastSeen: number | null;
  lastClient: string | null;
  books: number;
  people: number;
}

export interface DomainCheck {
  domain: string;
  status: "ok" | "noMail" | "missing" | "unknown";
}

export type ExportFormat = "xlsx" | "csv" | "google" | "outlook" | "vcard3" | "vcard4" | "ldif";

export type ThemePreference = "light" | "dark" | "system";
