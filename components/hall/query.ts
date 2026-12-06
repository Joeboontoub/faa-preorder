// Small-screen layout switch, shared by the CSS (hall.css) and the 3D engine.
// Kept in its own file so importing it does not pull three.js into the first load.
export const SMALL_QUERY =
  "(max-width: 819px), (orientation: portrait) and (max-width: 1100px), (orientation: landscape) and (max-height: 500px)";
