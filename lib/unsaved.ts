/** Tiny client-side flag shared by the settings form and admin navigation. */
let dirty = false;

export function setUnsavedChanges(value: boolean): void {
  dirty = value;
}

export function hasUnsavedChanges(): boolean {
  return dirty;
}
