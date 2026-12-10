/**
 * Colors shared by everything that renders a selected connection: the line, its
 * arrow marker, and the glow on the circles at either end. Kept in its own
 * dependency-free module so node styling can use it without importing the edge
 * renderer (which imports node styling).
 */

/** Stroke / arrow / endpoint-glow color for the selected connection. */
export const CONNECTION_SELECTED_COLOR = "#ff4081";
