import { writeText } from "./utils/clipboard";
import Alpine from "alpinejs";

import CTFd from "./index";

import { Modal, Tab, Tooltip } from "bootstrap";
import highlight from "./theme/highlight";
import { intl } from "./theme/times";
import { enabled, option, store } from "./attackpath/options";
import { celebrate, shake } from "./attackpath/celebrate";
import { play } from "./attackpath/sound";

function addTargetBlank(html) {
  let dom = new DOMParser();
  let view = dom.parseFromString(html, "text/html");
  let links = view.querySelectorAll('a[href*="://"]');
  links.forEach(link => {
    link.setAttribute("target", "_blank");
  });
  return view.documentElement.outerHTML;
}

window.Alpine = Alpine;

Alpine.store("challenge", {
  data: {
    view: "",
  },
});

Alpine.data("Hint", () => ({
  id: null,
  html: null,

  async showHint(event) {
    if (event.target.open) {
      let response = await CTFd.pages.challenge.loadHint(this.id);

      // Hint has some kind of prerequisite or access prevention
      if (response.errors) {
        event.target.open = false;
        CTFd._functions.challenge.displayUnlockError(response);
        return;
      }
      let hint = response.data;
      if (hint.content) {
        this.html = addTargetBlank(hint.html);
      } else {
        let answer = await CTFd.pages.challenge.displayUnlock(this.id);
        if (answer) {
          let unlock = await CTFd.pages.challenge.loadUnlock(this.id);

          if (unlock.success) {
            let response = await CTFd.pages.challenge.loadHint(this.id);
            let hint = response.data;
            this.html = addTargetBlank(hint.html);
          } else {
            event.target.open = false;
            CTFd._functions.challenge.displayUnlockError(unlock);
          }
        } else {
          event.target.open = false;
        }
      }
    }
  },
}));

Alpine.data("Challenge", () => ({
  id: null,
  next_id: null,
  submission: "",
  tab: null,
  solves: [],
  submissions: [],
  solution: null,
  response: null,
  share_url: null,
  max_attempts: 0,
  attempts: 0,
  ratingValue: 0,
  selectedRating: 0,
  ratingReview: "",
  ratingSubmitted: false,
  copied: false,

  getStyles() {
    let styles = {
      "modal-dialog": true,
    };
    try {
      let size = option("challenge_window_size", "lg");
      switch (size) {
        case "sm":
          styles["modal-sm"] = true;
          break;
        case "lg":
          styles["modal-lg"] = true;
          break;
        case "xl":
          styles["modal-xl"] = true;
          break;
        default:
          break;
      }
    } catch (error) {
      // Ignore errors with challenge window size
      console.log("Error processing challenge_window_size");
      console.log(error);
    }
    return styles;
  },

  async init() {
    highlight();
  },

  async showChallenge() {
    new Tab(this.$el).show();
  },

  async showSolves() {
    this.solves = await CTFd.pages.challenge.loadSolves(this.id);
    this.solves.forEach(solve => {
      solve.date = intl.format(new Date(solve.date));
      return solve;
    });
    new Tab(this.$el).show();
  },

  async showSubmissions() {
    let response = await CTFd.pages.users.userSubmissions("me", this.id);
    this.submissions = response.data;
    this.submissions.forEach(s => {
      s.date = intl.format(new Date(s.date));
      return s;
    });
    new Tab(this.$el).show();
  },

  getSolutionId() {
    let data = Alpine.store("challenge").data;
    return data.solution_id;
  },

  getSolutionState() {
    let data = Alpine.store("challenge").data;
    return data.solution_state;
  },

  setSolutionId(solutionId) {
    Alpine.store("challenge").data.solution_id = solutionId;
  },

  async showSolution() {
    let solution_id = this.getSolutionId();
    CTFd._functions.challenge.displaySolution = solution => {
      this.solution = solution.html;
      new Tab(this.$el).show();
    };
    await CTFd.pages.challenge.displaySolution(solution_id);
  },

  getNextId() {
    let data = Alpine.store("challenge").data;
    return data.next_id;
  },

  async nextChallenge() {
    let modal = Modal.getOrCreateInstance("[x-ref='challengeWindow']");

    // TODO: Get rid of this private attribute access
    // See https://github.com/twbs/bootstrap/issues/31266
    modal._element.addEventListener(
      "hidden.bs.modal",
      event => {
        // Dispatch load-challenge event to call loadChallenge in the ChallengeBoard
        Alpine.nextTick(() => {
          this.$dispatch("load-challenge", this.getNextId());
        });
      },
      { once: true },
    );
    modal.hide();
  },

  async getShareUrl() {
    let body = {
      type: "solve",
      challenge_id: this.id,
    };
    const response = await CTFd.fetch("/api/v1/shares", {
      method: "POST",
      body: JSON.stringify(body),
    });
    const data = await response.json();
    const url = data["data"]["url"];
    this.share_url = url;
  },

  copyShareUrl() {
    writeText(this.share_url, this.$root);
    let t = Tooltip.getOrCreateInstance(this.$el);
    t.enable();
    t.show();
    setTimeout(() => {
      t.hide();
      t.disable();
    }, 2000);
  },

  async submitChallenge() {
    this.response = await CTFd.pages.challenge.submitChallenge(
      this.id,
      this.submission,
    );

    // Challenges page might be visible to anonymous users, redirect to login on submit
    if (this.response.data.status === "authentication_required") {
      window.location = `${CTFd.config.urlRoot}/login?next=${CTFd.config.urlRoot}${window.location.pathname}${window.location.hash}`;
      return;
    }

    await this.renderSubmissionResponse();
  },

  async renderSubmissionResponse() {
    const status = this.response.data.status;
    if (status === "correct") {
      this.submission = "";
      play("correct");
      this.celebrateSolve();
    } else if (status === "incorrect") {
      play("incorrect");
      shake(this.$root.querySelector(".submit-row"));
    }

    // Decide whether to check for the solution
    if (this.getSolutionId() == null) {
      if (
        CTFd.pages.challenge.checkSolution(
          this.getSolutionState(),
          Alpine.store("challenge").data,
          this.response.data.status,
        )
      ) {
        let data = await CTFd.pages.challenge.getSolution(this.id);
        this.setSolutionId(data.id);
      }
    }

    // Increment attempts counter
    if (
      this.max_attempts > 0 &&
      this.response.data.status != "already_solved" &&
      this.response.data.status != "ratelimited"
    ) {
      this.attempts += 1;
    }

    // Dispatch load-challenges event to call loadChallenges in the ChallengeBoard
    this.$dispatch("load-challenges");
  },

  async celebrateSolve() {
    const { name, value } = Alpine.store("challenge").data;
    let headline = `+${value}`;
    try {
      // Only claim first blood once the server agrees we are the sole solver
      const solves = await CTFd.pages.challenge.loadSolves(this.id);
      if (solves.length === 1) headline = "First blood";
    } catch {
      /* solves are hidden */
    }
    celebrate(headline, name);
  },

  copyConnection() {
    const info = this.$root.querySelector(".challenge-connection-info");
    // Plugins put buttons and timers in here too, so copy only the address
    const address = info.querySelector("code, a") || info;
    writeText(address.innerText.trim(), this.$root).then(() => {
      this.copied = true;
      setTimeout(() => (this.copied = false), 1600);
    });
  },

  async submitRating() {
    const response = await CTFd.pages.challenge.submitRating(
      this.id,
      this.selectedRating,
      this.ratingReview,
    );
    if (response.value) {
      this.ratingValue = this.selectedRating;
      this.ratingSubmitted = true;
    } else {
      alert("Error submitting rating");
    }
  },
}));

Alpine.data("ChallengeBoard", () => ({
  loaded: false,
  challenges: [],
  challenge: null,

  search: "",
  status: "all",
  only: null,
  sort: "default",
  view: "grid",
  width: 0,

  async init() {
    const views = ["grid", "list", "map"];
    const saved = enabled("challenge_toolbar") ? store.get("view") : null;
    this.view = [saved, option("challenge_view", "grid")].find(v => views.includes(v));
    this.$watch("view", value => store.set("view", value));

    new ResizeObserver(([entry]) => {
      this.width = Math.floor(entry.contentRect.width);
    }).observe(this.$root);

    window.addEventListener("keydown", e => {
      const typing = e.target.closest?.("input, textarea, select, dialog, .modal");
      if (e.key === "/" && !typing && this.$refs.search) {
        e.preventDefault();
        this.$refs.search.focus();
      }
    });

    this.challenges = (await CTFd.pages.challenges.getChallenges()) || [];
    this.loaded = true;

    if (window.location.hash) {
      let chalHash = decodeURIComponent(window.location.hash.substring(1));
      let idx = chalHash.lastIndexOf("-");
      if (idx >= 0) {
        let pieces = [chalHash.slice(0, idx), chalHash.slice(idx + 1)];
        let id = pieces[1];
        await this.loadChallenge(id);
      }
    }
  },

  getCategories() {
    const categories = [];

    this.challenges.forEach(challenge => {
      const { category } = challenge;

      if (!categories.includes(category)) {
        categories.push(category);
      }
    });

    try {
      const f = option("challenge_category_order");
      if (f) {
        const getSort = new Function(`return (${f})`);
        categories.sort(getSort());
      }
    } catch (error) {
      // Ignore errors with theme category sorting
      console.log("Error running challenge_category_order function");
      console.log(error);
    }

    return categories;
  },

  // Categories that still have something to show under the current filters
  visibleCategories() {
    return this.getCategories().filter(
      c => (!this.only || this.only === c) && this.getChallenges(c).length,
    );
  },

  progress(category = null) {
    const all = this.challenges.filter(
      c => category === null || c.category === category,
    );
    const solved = all.filter(c => c.solved_by_me);
    const sum = list => list.reduce((total, c) => total + (Number(c.value) || 0), 0);
    return {
      total: all.length,
      solved: solved.length,
      points: sum(solved),
      available: sum(all),
      percent: all.length ? (solved.length / all.length) * 100 : 0,
    };
  },

  resetFilters() {
    this.search = "";
    this.status = "all";
    this.only = null;
  },

  matches(c) {
    if (this.status === "solved" && !c.solved_by_me) return false;
    if (this.status === "open" && c.solved_by_me) return false;
    const q = this.search.trim().toLowerCase();
    if (!q) return true;
    const tags = c.tags.map(tag => tag.value).join(" ");
    return `${c.name} ${c.category} ${tags}`.toLowerCase().includes(q);
  },

  solveLabel(c) {
    if (c.solves === null || c.solves === undefined) return "";
    if (c.solves === 0) return "No solves";
    return c.solves === 1 ? "1 solve" : `${c.solves} solves`;
  },

  // Lay a category out as a path that snakes across the available width.
  // Each hop is lit once the challenge it leads to has been solved.
  lane(category) {
    const list = this.getChallenges(category);
    const step = this.width < 600 ? 104 : 148;
    const rowHeight = 138;
    const columns = Math.max(2, Math.floor(this.width / step));
    const offset = (this.width - columns * step) / 2;
    const place = i => {
      const row = Math.floor(i / columns);
      const column = row % 2 ? columns - 1 - (i % columns) : i % columns;
      return { x: offset + (column + 0.5) * step, y: row * rowHeight + 46 };
    };
    let previous = place(0);
    let lit = "";
    let dim = "";
    const nodes = list.map((c, i) => {
      const at = place(i + 1);
      at.y += ((c.id * 37) % 29) - 14;
      const hop = `M${previous.x} ${previous.y}L${at.x} ${at.y}`;
      if (c.solved_by_me) lit += hop;
      else dim += hop;
      previous = at;
      return { c, ...at };
    });
    const rows = Math.ceil((list.length + 1) / columns);
    return { entry: place(0), nodes, lit, dim, height: rows * rowHeight };
  },

  getChallenges(category) {
    let challenges = this.challenges.filter(
      c => (category === null || c.category === category) && this.matches(c),
    );

    if (this.sort !== "default") {
      const by = {
        easy: (a, b) => a.value - b.value,
        hard: (a, b) => b.value - a.value,
        solves: (a, b) => (b.solves || 0) - (a.solves || 0),
        name: (a, b) => a.name.localeCompare(b.name),
      }[this.sort];
      return challenges.sort(by);
    }

    try {
      const f = option("challenge_order");
      if (f) {
        const getSort = new Function(`return (${f})`);
        challenges.sort(getSort());
      }
    } catch (error) {
      // Ignore errors with theme challenge sorting
      console.log("Error running challenge_order function");
      console.log(error);
    }

    return challenges;
  },

  async loadChallenges() {
    this.challenges = (await CTFd.pages.challenges.getChallenges()) || [];
  },

  async loadChallenge(challengeId) {
    await CTFd.pages.challenge.displayChallenge(challengeId, challenge => {
      challenge.data.view = addTargetBlank(challenge.data.view);
      Alpine.store("challenge").data = challenge.data;

      // nextTick is required here because we're working in a callback
      Alpine.nextTick(() => {
        let modal = Modal.getOrCreateInstance("[x-ref='challengeWindow']");
        // TODO: Get rid of this private attribute access
        // See https://github.com/twbs/bootstrap/issues/31266
        modal._element.addEventListener(
          "hidden.bs.modal",
          event => {
            // Remove location hash
            history.replaceState(null, null, " ");
          },
          { once: true },
        );
        modal.show();
        history.replaceState(null, null, `#${challenge.data.name}-${challengeId}`);
      });
    });
  },
}));

Alpine.start();
