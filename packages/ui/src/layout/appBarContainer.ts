/**
 * The top bar is a CSS size container, so its controls adapt to the bar's own
 * width rather than the viewport's. That way opening the side drawer, which
 * narrows the bar, switches to the compact layout too.
 *
 * Use these as keys inside `sx`, e.g.
 * `{ [APP_BAR_COMPACT]: { display: "none" } }`.
 */
export const APP_BAR_CONTAINER_NAME = "ontoverse-appbar";

/** Below this bar width, labels give way to icons (tooltips keep the text). */
export const APP_BAR_COMPACT = `@container ${APP_BAR_CONTAINER_NAME} (max-width: 1199.98px)`;

/** Below this bar width, secondary detail (e.g. the logo suffix) is hidden as well. */
export const APP_BAR_NARROW = `@container ${APP_BAR_CONTAINER_NAME} (max-width: 899.98px)`;
