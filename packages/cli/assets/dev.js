let seen;
setInterval(async () => {
  try {
    const now = await (await fetch("/_b/version", { cache: "no-store" })).text();
    if (seen && now !== seen) location.reload();
    seen = now;
  } catch {}
}, 400);
