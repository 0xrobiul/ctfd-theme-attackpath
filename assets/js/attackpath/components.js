import { dateFormat } from "../theme/times";
import Alpine from "alpinejs";
import CTFd from "@ctfdio/ctfd-js";
import { animated, motion, store } from "./options";
import { soundOn, toggleSound } from "./sound";

async function getData(path) {
  try {
    const response = await CTFd.fetch(path);
    if (!response.ok) return null;
    return (await response.json()).data;
  } catch {
    return null; // hidden by visibility settings, not started, or offline
  }
}

// How far this computer's clock is behind the server, in milliseconds
let skew = 0;

Alpine.data("Countdown", () => ({
  phase: null,
  parts: [],

  init() {
    this.tick();
    if (this.phase && this.phase !== "ended") setInterval(() => this.tick(), 1000);
  },

  tick() {
    const start = Number(window.init.start) * 1000;
    const end = Number(window.init.end) * 1000;
    const now = Date.now() + skew;
    let target = null;
    if (start && now < start) {
      this.phase = "before";
      target = start;
    } else if (end && now < end) {
      this.phase = "running";
      target = end;
    } else {
      this.phase = end ? "ended" : null;
    }
    if (!target) return;
    const s = Math.max(0, Math.floor((target - now) / 1000));
    const pad = n => String(n).padStart(2, "0");
    this.parts = [
      { unit: "d", value: pad(Math.floor(s / 86400)) },
      { unit: "h", value: pad(Math.floor(s / 3600) % 24) },
      { unit: "m", value: pad(Math.floor(s / 60) % 60) },
      { unit: "s", value: pad(s % 60) },
    ];
  },
}));

// Waiting page: once the start time passes, ask the server until it lets us in.
Alpine.data("Waiting", () => ({
  opening: false,
  when: "",
  tries: 0,

  async init() {
    const start = Number(window.init.start) * 1000;
    this.when = dateFormat(document.documentElement.lang, {
      dateStyle: "full",
      timeStyle: "short",
    }).format(start);

    await this.check();
    const timer = setInterval(() => {
      if (Date.now() + skew < start) return;
      clearInterval(timer);
      this.opening = true;
      // Spread players over two seconds so they don't all arrive at once
      setTimeout(() => this.knock(), Math.random() * 2000);
    }, 250);
  },

  async check() {
    try {
      const response = await fetch(window.location.href, {
        method: "HEAD",
        cache: "no-store",
      });
      const date = Date.parse(response.headers.get("Date"));
      // The header has whole seconds, so ignore differences smaller than that
      if (date && Math.abs(date - Date.now()) > 2000) skew = date - Date.now();
      return response.ok;
    } catch {
      return false; // offline for a moment, the next try may work
    }
  },

  async knock() {
    // After several refusals reload anyway: the start time may have been moved
    if ((await this.check()) || ++this.tries > 8) {
      window.location.reload();
      return;
    }
    setTimeout(() => this.knock(), 2000 + Math.random() * 1000);
  },
}));

Alpine.data("Leaders", () => ({
  rows: [],
  async init() {
    const data = (await getData("/api/v1/scoreboard")) || [];
    this.rows = data.slice(0, 5);
  },
}));

Alpine.data("Palette", () => ({
  query: "",
  index: 0,
  links: [],
  challenges: [],
  people: [],
  loaded: false,

  init() {
    window.addEventListener("keydown", e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        this.$refs.dialog.open ? this.$refs.dialog.close() : this.open();
      }
    });
    this.$watch("query", () => {
      this.index = 0;
      this.findPeople();
    });
  },

  async open() {
    this.query = "";
    this.index = 0;
    const seen = new Set();
    this.links = [...document.querySelectorAll("#base-navbars a[href]")]
      .map(a => ({ label: a.textContent.trim().replace(/\s+/g, " "), href: a.href }))
      .filter(l => l.label && !seen.has(l.href) && seen.add(l.href))
      .map(l => ({ ...l, kind: "Page" }));
    this.$refs.dialog.showModal();
    this.$refs.input.focus();
    if (this.loaded) return;
    this.loaded = true;
    const base = `${window.init.urlRoot}/challenges`;
    this.challenges = ((await getData("/api/v1/challenges")) || [])
      .filter(c => c.type !== "hidden")
      .map(c => ({
        label: c.name,
        kind: c.category,
        challenge: c.id,
        href: `${base}#${encodeURIComponent(`${c.name}-${c.id}`)}`,
      }));
  },

  async findPeople() {
    const asked = this.query.trim();
    if (asked.length < 2) {
      this.people = [];
      return;
    }
    await new Promise(resolve => setTimeout(resolve, 250));
    if (asked !== this.query.trim()) return;
    const kind = window.init.userMode === "teams" ? "teams" : "users";
    const found = await getData(
      `/api/v1/${kind}?field=name&q=${encodeURIComponent(asked)}`,
    );
    if (asked !== this.query.trim()) return;
    this.people = (found || []).slice(0, 5).map(p => ({
      label: p.name,
      kind: kind === "teams" ? "Team" : "User",
      href: `${window.init.urlRoot}/${kind}/${p.id}`,
    }));
  },

  results() {
    const q = this.query.trim().toLowerCase();
    const actions = [
      { label: "Toggle sound", kind: soundOn() ? "On" : "Off", run: toggleSound },
      {
        label: "Toggle animations",
        kind: animated() ? "On" : "Off",
        run: () => {
          const next = animated() ? "off" : "full";
          store.set("motion", next);
          document.documentElement.dataset.motion = next;
          window.dispatchEvent(new Event("attackpath:appearance"));
        },
      },
    ];
    if (document.querySelector(".theme-switch")) {
      actions.push({
        label: "Toggle light and dark",
        kind: "Action",
        run: () => document.querySelector(".theme-switch").click(),
      });
    }
    const matches = item => `${item.label} ${item.kind}`.toLowerCase().includes(q);
    const pool = [...this.links, ...this.challenges, ...actions];
    return [...(q ? pool.filter(matches) : pool), ...this.people].slice(0, 12);
  },

  move(step) {
    const count = this.results().length;
    if (count) this.index = (this.index + step + count) % count;
    this.$nextTick(() =>
      this.$refs.list
        .querySelector("[aria-selected=true]")
        ?.scrollIntoView({ block: "nearest" }),
    );
  },

  choose(item) {
    if (!item) return;
    this.$refs.dialog.close();
    if (item.run) return item.run();
    if (item.challenge && document.querySelector("#challenge-window")) {
      return this.$dispatch("load-challenge", item.challenge);
    }
    window.location.href = item.href;
  },
}));

// Numbers run up to their value the first time and whenever they change.
Alpine.directive("count", (el, { expression }, { evaluateLater, effect }) => {
  const read = evaluateLater(expression);
  let shown = 0;
  let run = 0;
  effect(() =>
    read(value => {
      const target = Number(value) || 0;
      const from = shown;
      const id = ++run;
      shown = target;
      if (motion() !== "full" || from === target) {
        el.textContent = target;
        return;
      }
      const began = performance.now();
      (function step(now) {
        if (id !== run) return;
        const t = Math.min(1, Math.max(0, (now - began) / 450));
        el.textContent = Math.round(from + (target - from) * (1 - (1 - t) ** 4));
        if (t < 1) requestAnimationFrame(step);
      })(began);
    }),
  );
});
