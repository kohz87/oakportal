/** sessionStorage key that remembers the Ask Score window is maximised (read by the maximise hook and by the navigation check). */
export const ASK_SCORE_MAXIMISED_KEY = "oakportal.askScore.maximised";

/**
 * From this viewport width the open Ask Score window docks beside the page, which is padded to make room, so it covers
 * nothing. Below it the window is a side sheet (or a full-screen sheet on phones) that goes away when you navigate.
 * Keep in step with the 1700px media queries (tables switch layout by window width, so docking narrower would squeeze them) in score.css.
 */
export const ASK_SCORE_DOCK_MIN_WIDTH = 1700;
