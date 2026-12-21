import "@testing-library/jest-dom/vitest";

// jsdom does not implement scrollIntoView.
// A test with `@vitest-environment node` has no DOM at all.
if (typeof Element !== "undefined") {
  Element.prototype.scrollIntoView ??= () => {};
}
