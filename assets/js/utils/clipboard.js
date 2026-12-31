import { Tooltip } from "bootstrap";

// Browsers only offer navigator.clipboard on HTTPS and localhost. Many CTFs run on
// plain HTTP, so fall back to copying from a temporary field. It goes next to the
// button because an open window does not let focus leave it.
export async function writeText(text, near = document.body) {
  if (navigator.clipboard && window.isSecureContext) {
    return navigator.clipboard.writeText(text);
  }
  const focused = document.activeElement;
  const field = document.createElement("textarea");
  field.value = text;
  field.readOnly = true;
  field.style.cssText = "position:fixed;top:0;opacity:0";
  near.append(field);
  field.select();
  const copied = document.execCommand("copy");
  field.remove();
  focused?.focus({ preventScroll: true });
  if (!copied) throw new Error("The browser refused to copy");
}

export function copyToClipboard($input) {
  const tooltip = new Tooltip($input, {
    title: "Copied!",
    trigger: "manual",
  });

  writeText($input.value, $input.parentElement).then(() => {
    tooltip.show();
    setTimeout(() => {
      tooltip.hide();
    }, 1500);
  });
}
