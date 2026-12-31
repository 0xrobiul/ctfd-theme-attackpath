import Alpine from "alpinejs";
import CTFd from "./index";
import { animated, option as themeOption } from "./attackpath/options";

window.Alpine = Alpine;
window.CTFd = CTFd;

// Seconds between refreshes, never faster than every 10 seconds
const seconds = Math.max(10, Number(themeOption("scoreboard_refresh", 60)) || 60);
const scoreboardUpdateInterval = window.scoreboardUpdateInterval || seconds * 1000;

Alpine.data("ScoreboardList", () => ({
  standings: [],
  brackets: [],
  activeBracket: null,
  search: "",
  loaded: false,
  limit: 100,
  moved: {},
  updated: null,

  async update() {
    this.brackets = await CTFd.pages.scoreboard.getBrackets(CTFd.config.userMode);
    const next = (await CTFd.pages.scoreboard.getScoreboard()) || [];

    // Remember who climbed or dropped since the last refresh
    const before = Object.fromEntries(this.standings.map(s => [s.account_id, s.pos]));
    const moved = {};
    next.forEach(s => {
      if (before[s.account_id]) moved[s.account_id] = before[s.account_id] - s.pos;
    });
    this.moved = moved;

    const tops = this.positions();
    this.standings = next;
    this.updated = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
    this.loaded = true;
    this.$nextTick(() => this.slide(tops));
  },

  positions() {
    const rows = this.$root.querySelectorAll("tr[data-account]");
    return new Map(
      [...rows].map(r => [r.dataset.account, r.getBoundingClientRect().top]),
    );
  },

  // Rows glide from their old place to the new one
  slide(tops) {
    if (!animated()) return;
    this.$root.querySelectorAll("tr[data-account]").forEach(row => {
      const old = tops.get(row.dataset.account);
      const shift = old === undefined ? 0 : old - row.getBoundingClientRect().top;
      if (shift) {
        row.animate([{ transform: `translateY(${shift}px)` }, { transform: "none" }], {
          duration: 900,
          easing: "cubic-bezier(.16,1,.3,1)",
        });
      }
    });
  },

  // Standings for the chosen bracket with the place inside that bracket
  ranked() {
    return this.standings
      .filter(s => (this.activeBracket ? s.bracket_id == this.activeBracket : true))
      .map((s, i) => ({ ...s, place: i + 1 }));
  },

  rows() {
    const q = this.search.trim().toLowerCase();
    return this.ranked().filter(s => !q || s.name.toLowerCase().includes(q));
  },

  // Long boards start short; your own row is always included
  shownRows() {
    return this.rows().filter((s, i) => i < this.limit || this.isMe(s));
  },

  isMe(standing) {
    const id =
      CTFd.config.userMode === "teams" ? window.init.teamId : window.init.userId;
    return Boolean(id) && standing.account_id === id;
  },

  present() {
    const board = document.querySelector("#scoreboard-stage");
    document.fullscreenElement ? document.exitFullscreen() : board.requestFullscreen();
  },

  async init() {
    this.update();

    setInterval(() => {
      this.update();
    }, scoreboardUpdateInterval);
  },
}));

Alpine.start();
