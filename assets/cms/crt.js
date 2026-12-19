(() => {
  const button = document.getElementById("crt-toggle");
  const key = "crt-off:" + window.JT_BASE;
  function apply(disabled) {
    document.documentElement.classList.toggle("crt-off", disabled);
    button.textContent = disabled ? "إظهار خطوط الشاشة" : "إخفاء خطوط الشاشة";
    button.setAttribute("aria-pressed", String(disabled));
  }
  if (!button) return;
  try {
    apply(localStorage.getItem(key) === "1");
  } catch {
    apply(false);
  }
  button.addEventListener("click", () => {
    const disabled = !document.documentElement.classList.contains("crt-off");
    apply(disabled);
    try {
      localStorage.setItem(key, disabled ? "1" : "0");
    } catch {
      // The setting still applies to the current page in private mode.
    }
  });
  window.addEventListener("storage", event => {
    if (event.key === key) apply(event.newValue === "1");
  });
})();
