// Old links to the map (?q=, ?view=, ...) used to open at the site root; send them to map.html.
(function () {
  const p = new URLSearchParams(location.search);
  if (!document.documentElement.dataset.root) return;
  if (["q", "at", "view", "plan", "over"].some(k => p.has(k))) location.replace("map.html" + location.search + location.hash);
})();

// The switcher: tabs move with the arrow keys; without script every panel shows in order.
document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll("[data-switch]").forEach(sw => {
    const tabs = [...sw.querySelectorAll('[role="tab"]')];
    const show = (t, focus) => {
      tabs.forEach(x => {
        const on = x === t;
        x.setAttribute("aria-selected", String(on));
        x.tabIndex = on ? 0 : -1;
        document.getElementById(x.getAttribute("aria-controls")).hidden = !on;
      });
      if (focus) t.focus();
    };
    tabs.forEach((t, i) => {
      t.addEventListener("click", () => show(t, false));
      t.addEventListener("keydown", e => {
        const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
        if (e.key === "Home") { e.preventDefault(); show(tabs[0], true); }
        else if (e.key === "End") { e.preventDefault(); show(tabs[tabs.length - 1], true); }
        else if (d) { e.preventDefault(); show(tabs[(i + d + tabs.length) % tabs.length], true); }
      });
    });
    show(tabs.find(t => t.getAttribute("aria-selected") === "true") || tabs[0], false);
  });
});
