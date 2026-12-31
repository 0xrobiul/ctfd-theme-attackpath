import { animated } from "./options";

// Content is visible by default. It is only hidden here, once we know the
// script is running and the element is still below the fold.
export default () => {
  if (!animated()) return;
  const targets = document.querySelectorAll("[data-reveal], .page-content > *");
  const observer = new IntersectionObserver(
    entries =>
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.dataset.state = "in";
        observer.unobserve(entry.target);
      }),
    { rootMargin: "0px 0px -8% 0px" },
  );
  targets.forEach(el => {
    if (el.getBoundingClientRect().top < window.innerHeight) return;
    el.dataset.state = "out";
    observer.observe(el);
  });
};
