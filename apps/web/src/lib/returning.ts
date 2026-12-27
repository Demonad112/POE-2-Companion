/**
 * In <head>, before first paint, from the saved state:
 * - PXB-2: <html data-returning> when it holds a character snapshot, so Home keeps room for the last-character card.
 * - <html data-progress> when it holds a tick. The server renders Home's next step for a new player; with this mark the
 *   panel keeps its place but hides its text until the saved ticks are read (styles/home.css).
 */
export const RETURNING_BOOTSTRAP = `(function(){try{var s=localStorage.getItem("poe2-endgame-companion:v1")||"",h=document.documentElement;if(/"snapshots":\\[\\{/.test(s))h.setAttribute("data-returning","");if(/"(done|completed)StepIds":\\["/.test(s))h.setAttribute("data-progress","")}catch(e){}})()`
