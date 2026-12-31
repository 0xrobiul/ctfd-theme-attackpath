// Theme options come from Admin > Config > Theme > Theme Settings.
// They are null until an admin saves them once, so every read needs a default.
const saved = (window.init && window.init.themeSettings) || {};

export const option = (key, fallback) => saved[key] || fallback;
export const enabled = (key, fallback = "on") => option(key, fallback) === "on";

export const motion = () => document.documentElement.dataset.motion || "full";
export const animated = () => motion() !== "off";

export const token = name =>
  getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim();

// Private browsing modes can throw on storage access.
export const store = {
  get(key) {
    try {
      return localStorage.getItem(`attackpath:${key}`);
    } catch {
      return null;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(`attackpath:${key}`, value);
    } catch {
      /* preference just won't persist */
    }
  },
};
