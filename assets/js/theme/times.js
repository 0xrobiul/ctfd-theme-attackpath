import dayjs from "dayjs";
import advancedFormat from "dayjs/plugin/advancedFormat";

// TODO: CTFd 4.0 consider removing dayjs advancedFormat
dayjs.extend(advancedFormat);

// CTFd writes languages as "pt_BR" but browsers only accept "pt-BR", and other sites
// on the same address can save a "language" of their own. Neither may stop the page.
export function dateFormat(language, options) {
  for (const tag of [language?.replace(/_/g, "-"), navigator.language]) {
    try {
      if (tag) return new Intl.DateTimeFormat(tag, options);
    } catch {
      // not a language the browser knows, try the next one
    }
  }
  return new Intl.DateTimeFormat(undefined, options);
}

export const intl = dateFormat(localStorage.getItem("language"), {
  dateStyle: "long",
  timeStyle: "short",
});

export default () => {
  document.querySelectorAll("[data-time]").forEach($el => {
    const time = $el.getAttribute("data-time");
    const format = $el.getAttribute("data-time-format");
    if (format) {
      $el.innerText = dayjs(time).format(format);
    } else {
      $el.innerText = intl.format(new Date(time));
    }
  });
};
