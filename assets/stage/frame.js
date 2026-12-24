// What every page shares (frame.css): the whole menu on phones and small windows, and the logos' colours in Safari.

// Safari does not find the colours of a logo that comes from another file (assets/logos/works.svg): the page lends them to it
const logo = document.querySelector('use[href*="works.svg#"]');
if (logo && navigator.vendor.startsWith("Apple")) fetch(logo.getAttribute("href").split("#")[0]).then((r) => r.text()).then((t) => {
  const all = t.match(/<(linear|radial)Gradient[\s\S]*?<\/\1Gradient>/g); if (!all) return;
  const box = document.createElement("div"); box.style.cssText = "position:absolute;width:0;height:0;overflow:hidden"; box.setAttribute("aria-hidden", "true"); box.innerHTML = `<svg width="0" height="0"><defs>${all.join("")}</defs></svg>`; document.body.append(box);
  for (const u of document.querySelectorAll('use[href*="works.svg#"]')) u.setAttribute("href", u.getAttribute("href"));          // drawn again, now with them
}).catch(() => {});

const menu = document.getElementById("menu"), open = document.querySelector(".menu-b");
if (menu && open) {
  open.addEventListener("click", () => { menu.showModal(); document.body.style.overflow = "hidden"; });
  menu.addEventListener("close", () => { document.body.style.overflow = ""; });
  menu.addEventListener("click", (e) => { if (e.target.closest("a, .m-x")) menu.close(); });
}

// While the page is moving the headlines' colours stand still: nobody sees them wander then, and the graphics card is free for the way
{ let rest = 0; addEventListener("scroll", () => { if (!rest) document.body.classList.add("going"); clearTimeout(rest); rest = setTimeout(() => { rest = 0; document.body.classList.remove("going"); }, 220); }, { passive: true }); }
