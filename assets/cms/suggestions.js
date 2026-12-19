(() => {
  const box = document.getElementById("jt-opinion");
  const polls = document.getElementById("jt-polls");
  box.insertBefore(polls, box.lastElementChild);
  let was = false;
  function sync() {
    const ok = document.documentElement.classList.contains("tv-auth-ok");
    box.hidden = !ok;
    if (ok && !was) window.jtRefreshPolls();
    was = ok;
  }
  new MutationObserver(sync).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });
  sync();
  setInterval(() => {
    sync();
    if (was && !box.querySelector("input:checked,textarea:focus"))
      window.jtRefreshPolls();
  }, 60000);
})();
