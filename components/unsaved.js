// Lets the menu ask before leaving a page that has unsaved edits.
export const unsaved = { any: false };

export function askBeforeLeaving(event) {
  if (unsaved.any && !window.confirm("You have unsaved edits. Leave and lose them?")) event.preventDefault();
}
