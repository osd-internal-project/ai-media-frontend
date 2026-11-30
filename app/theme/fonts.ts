import "./fonts.css";

// Self-hosted (fonts.css): Google Fonts is unreachable behind the office HTTPS proxy.
// `variable` keeps the shape next/font returned, so callers stay unchanged.

/** UI face for the signed-in app; globals.css reads it through `--font-app-sans`. */
export const appSans = { variable: "font-app-sans-vars" };

/** Marketing face; LandingShell points `--font-app-sans` at it for the public pages. */
export const brandSans = { variable: "font-brand-sans-vars" };
