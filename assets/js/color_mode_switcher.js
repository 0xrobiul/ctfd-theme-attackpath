"use strict";

// Runs in <head> before first paint: sets colour mode and motion level from the
// visitor's saved choice, then the admin default, then the operating system.
const root = document.documentElement;
const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");

function read(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function getPreferredTheme() {
  const saved = root.dataset.modeToggle === "on" ? read("theme") : null;
  if (saved) return saved;
  const fallback = root.dataset.modeDefault;
  if (fallback === "dark" || fallback === "light") return fallback;
  return darkQuery.matches ? "dark" : "light";
}

function apply(theme) {
  root.setAttribute("data-bs-theme", theme);
  document.querySelectorAll(".theme-switch i.fas").forEach(icon => {
    icon.classList.toggle("fa-moon", theme === "dark");
    icon.classList.toggle("fa-sun", theme !== "dark");
  });
  window.dispatchEvent(new Event("attackpath:appearance"));
}

const savedMotion = read("attackpath:motion");
if (savedMotion) {
  root.dataset.motion = savedMotion;
} else if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  root.dataset.motion = "off";
}

let currentTheme = getPreferredTheme();
apply(currentTheme);

darkQuery.addEventListener("change", () => {
  currentTheme = getPreferredTheme();
  apply(currentTheme);
});

document.addEventListener("DOMContentLoaded", () => {
  apply(currentTheme);
  document.querySelectorAll(".theme-switch").forEach(button => {
    button.addEventListener("click", event => {
      event.preventDefault();
      currentTheme = currentTheme === "light" ? "dark" : "light";
      try {
        localStorage.setItem("theme", currentTheme);
      } catch {
        /* preference just won't persist */
      }
      apply(currentTheme);
    });
  });
});
