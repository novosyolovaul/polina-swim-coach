const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const styles = getComputedStyle(document.documentElement);
const duration = Number.parseFloat(styles.getPropertyValue("--motion-duration")) || 280;
const easing = styles.getPropertyValue("--motion-easing").trim() || "ease-out";

for (const details of document.querySelectorAll(".kit")) {
  const summary = details.querySelector("summary");
  const content = details.querySelector(".kit-content");
  let expanded = details.open;
  let animation;

  function settle() {
    details.open = expanded;
    details.removeAttribute("data-closing");
    animation?.cancel();
    animation = undefined;
  }

  summary.addEventListener("click", (event) => {
    event.preventDefault();
    const from = details.open ? content.getBoundingClientRect().height : 0;
    expanded = animation ? !expanded : !details.open;

    if (reducedMotion.matches) {
      settle();
      return;
    }

    animation?.cancel();
    details.open = true;
    details.toggleAttribute("data-closing", !expanded);
    const to = expanded ? content.getBoundingClientRect().height : 0;
    animation = content.animate({ height: [`${from}px`, `${to}px`] }, { duration, easing, fill: "both" });
    animation.onfinish = settle;
  });

  reducedMotion.addEventListener("change", () => {
    if (reducedMotion.matches && animation) settle();
  });
}

let scrollFrame = 0;

function cancelAnchorScroll() {
  cancelAnimationFrame(scrollFrame);
  scrollFrame = 0;
}

function scrollToSection(target) {
  cancelAnchorScroll();
  const page = target.closest(".page-scroll");
  const root = document.scrollingElement;
  const scroller = page && getComputedStyle(page).overflowY === "auto" ? page : root;
  const from = scroller.scrollTop;
  const start = performance.now();
  const topPadding = Number.parseFloat(getComputedStyle(scroller).scrollPaddingTop) || 0;

  function step(now) {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - (1 - progress) ** 3;
    const scrollerTop = scroller === root ? 0 : scroller.getBoundingClientRect().top;
    const targetTop = target.getBoundingClientRect().top - scrollerTop + scroller.scrollTop - topPadding;
    const maxScroll = scroller.scrollHeight - scroller.clientHeight;
    const destination = Math.max(0, Math.min(targetTop, maxScroll));
    scroller.scrollTop = from + (destination - from) * eased;
    scrollFrame = progress < 1 ? requestAnimationFrame(step) : 0;
  }

  scrollFrame = requestAnimationFrame(step);
}

document.addEventListener("click", (event) => {
  const link = event.target.closest('a[href^="#"]');
  if (!link || link.target || link.hasAttribute("download") || reducedMotion.matches || event.defaultPrevented ||
      event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

  const target = document.getElementById(link.hash.slice(1));
  if (!target) return;

  event.preventDefault();
  if (location.hash !== link.hash) history.pushState(null, "", link.hash);
  target.focus({ preventScroll: true });
  scrollToSection(target);
});

for (const event of ["wheel", "touchstart", "keydown", "popstate"]) {
  window.addEventListener(event, cancelAnchorScroll, { passive: true });
}
reducedMotion.addEventListener("change", cancelAnchorScroll);
