/*
 * A stand-in for the Rust side, so the interface can be worked on in a
 * plain browser (`npm run dev` → localhost:1420). Never part of the app.
 */

/* eslint-disable @typescript-eslint/no-explicit-any */

import type { Library } from "./types";

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

function sample(): Library {
  const people = [
    ["Anna Schmidt", "anna.schmidt@nordwind.de"],
    ["Ben Meier", "ben.meier@nordwind.de"],
    ["Clara Fischer", "clara@fischer-design.de"],
    ["David Wagner", "d.wagner@gmial.com"],
    ["Elif Yılmaz", "elif.yilmaz@nordwind.de"],
    ["François Martin", "f.martin@atelier-martin.fr"],
    ["Greta Hoffmann", "greta.hoffmann@web.de"],
    ["Hugo Laurent", "hugo.laurent@orange.fr"],
    ["Inés García", "ines.garcia@correo.es"],
    ["Jonas Becker", "jonas.becker@nordwind.de"],
    ["", "info@sportverein-ost.de"],
    ["Katrin Wolf", "katrin.wolf@t-online.de"],
    ["Lukas Schulz", "lukas@schulz-it"],
    ["Mia Neumann", "mia.neumann@nordwind.de"],
  ];
  const orgs: Record<string, { company?: string; department?: string; phone?: string }> = {
    "anna.schmidt@nordwind.de": { company: "Nordwind", department: "Sales", phone: "+49 40 1234-10" },
    "ben.meier@nordwind.de": { company: "Nordwind", department: "IT" },
    "elif.yilmaz@nordwind.de": { company: "Nordwind", department: "Sales" },
    "jonas.becker@nordwind.de": { company: "Nordwind", department: "Logistics" },
    "mia.neumann@nordwind.de": { company: "Nordwind", department: "IT" },
    "clara@fischer-design.de": { company: "Fischer Design" },
    "f.martin@atelier-martin.fr": { company: "Atelier Martin" },
  };
  const contacts = people.map(([name, email], i) => ({ id: id(i + 1), name, email, ...orgs[email] }));
  const now = Date.now();
  const list = (n: number, name: string, color: string, description: string, members: number[]) => ({
    id: id(100 + n),
    name,
    description,
    color,
    members: members.map((m) => id(m)),
    created: now - n * 86400e3,
    modified: now - n * 3600e3,
  });
  return {
    version: 1,
    contacts,
    lists: [
      list(1, "Team Nordwind", "violet", "Everyone in the Hamburg office", [1, 2, 5, 10, 14]),
      list(2, "Customers 2026", "blue", "", [3, 4, 6, 7, 8, 9, 12, 13]),
      list(3, "Sports club board", "green", "Meets on the first Monday", [2, 11, 12, 7]),
      list(4, "Newsletter", "orange", "", [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]),
      { ...list(5, "Nordwind sales", "teal", "", [1, 5]), rule: { from: [id(101)], match: "any" as const, without: [], where: [{ field: "department" as const, op: "is" as const, value: "Sales" }] } },
    ],
    history: [
      { list: id(101), time: now - 3 * 86400e3, label: "Import", added: [1, 2, 5, 10].map((n) => ({ id: id(n), name: people[n - 1][0], email: people[n - 1][1] })) },
      { list: id(101), time: now - 86400e3, label: "Add addresses", added: [{ id: id(14), name: people[13][0], email: people[13][1] }] },
      { list: id(101), time: now - 3600e3, label: "Remove addresses", removed: [{ id: "00000000-0000-4000-8000-000000000099", name: "Tom Krüger", email: "tom.krueger@nordwind.de" }] },
    ],
    blocked: [
      { email: "no-reply@werbung-direkt.de", added: now - 5 * 86400e3 },
      { email: "@spam-angebote.com", added: now - 2 * 86400e3 },
    ],
  };
}

export function mockUpdate() {
  return {
    version: "1.1.0",
    currentVersion: "1.0.0",
    body: "Bring your existing lists in.\n\n### Added\n- **Import from Outlook**: contact groups from any folder.\n- **Import from Thunderbird**: mailing lists from every address book.\n\n### Changed\n- Large lists open faster.\n\n**Install:** download the installer below.",
    async downloadAndInstall(onEvent: (e: any) => void) {
      onEvent({ event: "Started", data: { contentLength: 3_600_000 } });
      for (let i = 0; i < 20; i++) {
        await new Promise((r) => setTimeout(r, 120));
        onEvent({ event: "Progress", data: { chunkLength: 180_000 } });
      }
      throw "Not available in the browser preview";
    },
  } as any;
}

export function installMockBackend() {
  const key = "mosaiq-studio.mock-library";
  let library: Library;
  try {
    library = JSON.parse(localStorage.getItem(key) ?? "null") ?? sample();
  } catch {
    library = sample();
  }
  if (new URLSearchParams(location.search).has("empty")) library = { version: 1, contacts: [], lists: [], blocked: [] };
  const callbacks = new Map<number, (e: unknown) => void>();
  let nextCb = 1;
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
  let tbConnected = false;
  let dav = {
    enabled: false,
    running: false,
    port: 37455,
    url: "http://127.0.0.1:37455/",
    username: "mosaiq",
    password: "k7m2p-x9wqa-h3tne-v8rbd",
    perList: false,
    error: null as string | null,
    lastSeen: null as number | null,
    lastClient: null as string | null,
    books: 1,
    people: 0,
  };
  const davNow = () => ({ ...dav, people: library.contacts.length, books: 1 + (dav.perList ? library.lists.length : 0) });

  const handlers: Record<string, (args: any) => unknown> = {
    load_library: () => ({ library, warning: null, folder: "C:\\Users\\Alex\\AppData\\Roaming\\com.volti.mosaiq-studio" }),
    save_library: ({ library: lib }) => {
      library = lib;
      try {
        localStorage.setItem(key, JSON.stringify(lib));
      } catch {
        // Fine in a preview.
      }
      return null;
    },
    data_folder: () => "C:\\Users\\Alex\\AppData\\Roaming\\com.volti.mosaiq-studio",
    read_import: async () => {
      await wait(200);
      return {
        name: "Mitglieder",
        kind: "sheet",
        tables: [
          {
            name: "Tabelle1",
            rows: [
              ["Vorname", "Nachname", "E-Mail", "Gruppe"],
              ["Paula", "Krause", "paula.krause@example.de", "Vorstand"],
              ["Tim", "Busch", "tim.busch@example.de", "Jugend; Vorstand"],
              ["Sara", "Kühn", "sara.kuehn@example.de", "Jugend"],
              ["Ole", "Brandt", "ole.brandt(at)example.de", "Jugend"],
              ["Nina", "Vogel", "nina.vogel@example.de", ""],
              ["", "", "", ""],
              ["Paula", "Krause", "Paula.Krause@example.de", "Senioren"],
            ],
          },
          { name: "Tabelle2", rows: [["Name", "Mail"], ["Uwe Lang", "uwe@lang.de"]] },
        ],
        text: null,
      };
    },
    export_lists: async () => {
      await wait(300);
      return null;
    },
    outlook_status: () => ({ installed: true, running: false, version: "16", newOutlook: false }),
    outlook_sync: async () => {
      await wait(1400);
      return { ok: true, error: null, created: 1, updated: 2, removed: 0, unchanged: 1, parts: 4, skipped: [], moved: 0, waiting: 0 };
    },
    outlook_remove: async () => {
      await wait(800);
      return { ok: true, error: null, created: 0, updated: 0, removed: 1, unchanged: 0, parts: 0, skipped: [] };
    },
    thunderbird_status: () => ({
      installed: true,
      running: true,
      profiles: [
        { path: "C:\\Users\\Alex\\AppData\\Roaming\\Thunderbird\\Profiles\\x1.default-release", name: "default-release", default: true, connected: tbConnected },
        { path: "C:\\Users\\Alex\\AppData\\Roaming\\Thunderbird\\Profiles\\y2.work", name: "work", default: false, connected: false },
      ],
    }),
    thunderbird_sync: async ({ profiles }) => {
      await wait(600);
      tbConnected = true;
      return { lists: library.lists.length, members: library.lists.reduce((n, l) => n + l.members.length, 0), profiles: profiles.length, restart: true };
    },
    outlook_stores: async () => {
      await wait(700);
      return [
        { id: "store-1", name: "alex@firma.de", isDefault: true, exchange: true, account: true },
        { id: "store-2", name: "Team Vertrieb", isDefault: false, exchange: true, account: false },
        { id: "store-3", name: "alex@gmail.com", isDefault: false, exchange: false, account: true },
      ];
    },
    outlook_groups: async () => {
      await wait(1200);
      return [
        {
          id: "ol-1",
          name: "Elternbeirat",
          source: "alex@firma.de > Kontakte",
          members: [
            { name: "Paula Krause", email: "paula.krause@example.de" },
            { name: "Tim Busch", email: "tim.busch@example.de" },
            { name: "", email: "info@werbung-direkt.de" },
            { name: "Anna Schmidt", email: "anna.schmidt@nordwind.de" },
          ],
        },
        {
          id: "ol-2",
          name: "Team Nordwind",
          source: "alex@firma.de > Kontakte > Arbeit",
          members: [
            { name: "Jonas Becker", email: "jonas.becker@nordwind.de" },
            { name: "Lea Wagner", email: "lea.wagner@nordwind.de" },
          ],
        },
        { id: "ol-3", name: "Leere Gruppe", source: "alex@gmail.com > Kontakte", members: [] },
      ];
    },
    thunderbird_groups: async () => {
      await wait(400);
      return [
        {
          id: "tb-1",
          name: "Chor",
          source: "Persönliches Adressbuch",
          members: [
            { name: "Greta Hoffmann", email: "greta.hoffmann@web.de" },
            { name: "Uwe Lang", email: "uwe@lang.de" },
            { name: "", email: "deals@spam-angebote.com" },
          ],
        },
      ];
    },
    thunderbird_disconnect: () => {
      throw "Close Thunderbird first, then try again.";
    },
    check_domains: async ({ domains }: { domains: string[] }) => {
      await wait(900);
      return domains.map((domain) => ({
        domain,
        status: domain === "schulz-it" ? "missing" : domain === "correo.es" ? "noMail" : domain === "sportverein-ost.de" ? "missing" : "ok",
      }));
    },
    carddav_status: () => davNow(),
    carddav_configure: async ({ enabled, port, perList }) => {
      await wait(250);
      if (port < 1024) throw "Choose a port from 1024 to 65535.";
      dav = { ...dav, enabled, port, perList, running: enabled, url: `http://127.0.0.1:${port}/`, error: port === 8080 ? "Port 8080 is already used by another program. Choose another port." : null };
      if (port === 8080) dav.running = false;
      if (enabled && !dav.lastSeen) dav = { ...dav, lastSeen: Date.now() - 90e3, lastClient: "Thunderbird" };
      return davNow();
    },
    carddav_new_password: () => {
      dav = { ...dav, password: "r4t8c-m2zqe-w7kpa-n3yhd" };
      return davNow();
    },
    "plugin:app|version": () => "1.0.0",
    "plugin:updater|check": () => null,
    "plugin:window|is_maximized": () => false,
    "plugin:event|listen": () => nextCb++,
    "plugin:event|unlisten": () => null,
    "plugin:dialog|open": () => "C:\\Users\\Alex\\Documents\\Mitglieder.xlsx",
    "plugin:dialog|save": ({ options }) => `C:\\Users\\Alex\\Documents\\${options?.defaultPath ?? "export.csv"}`,
    "plugin:opener|reveal_item_in_dir": () => null,
    "plugin:opener|open_path": () => null,
    "plugin:opener|open_url": ({ url }) => {
      console.info("open", url);
      return null;
    },
  };
  (window as any).__TAURI_INTERNALS__ = {
    transformCallback: (cb: (e: unknown) => void) => {
      const n = nextCb++;
      callbacks.set(n, cb);
      return n;
    },
    unregisterCallback: (n: number) => callbacks.delete(n),
    invoke: async (cmd: string, args: any) => {
      const handler = handlers[cmd];
      if (!handler) {
        if (cmd.startsWith("plugin:window|") || cmd.startsWith("plugin:webview|")) return null;
        throw new Error(`Not available in the browser preview: ${cmd}`);
      }
      return handler(args ?? {});
    },
    metadata: { currentWindow: { label: "main" }, currentWebview: { windowLabel: "main", label: "main" } },
  };
}
