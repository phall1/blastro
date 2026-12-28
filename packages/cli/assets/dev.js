// Only `blastro dev` adds this. It reloads when a build succeeds and shows the mistake when one doesn't.
let seen, board;
const show = (text) => {
  if (!text) { board?.remove(); board = null; return; }
  if (!board) {
    board = document.createElement("pre"); board.setAttribute("role", "alert");
    board.style.cssText = "position:fixed;inset:auto 0 0 0;z-index:2147483647;margin:0;padding:1.25rem 1.5rem;max-height:60vh;overflow:auto;white-space:pre-wrap;font:13px/1.55 ui-monospace,Menlo,Consolas,monospace;color:#fff;background:#1b0b0e;border-top:3px solid #e0213c";
    document.documentElement.append(board);
  }
  board.textContent = text;
};
const look = async () => {
  try {
    const said = await (await fetch("/_b/version", { cache: "no-store" })).text(), cut = said.indexOf("\n");
    const now = said.slice(0, cut), wrong = said.slice(cut + 1).trim();
    if (cut < 0) return;
    if (!wrong && seen && now !== seen) location.reload();
    show(wrong); seen = now;
  } catch {}
};
look(); setInterval(look, 400);

// `?skip=60` opens a live page a minute in.
const skip = Number(new URLSearchParams(location.search).get("skip"));
if (skip > 0) document.querySelectorAll("b-stage").forEach((s) => s.addEventListener("blastro:start", () => s.skip(skip), { once: true }));
