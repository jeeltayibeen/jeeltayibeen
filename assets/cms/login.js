const form = document.querySelector("form");
const fields = form.elements;
const get = (id) => document.getElementById(id);
const statusBox = get("tv-auth-message");
const labels = {
  login: "تسجيل الدخول",
  register: "إنشاء حساب جديد",
  reset: "استعادة كلمة المرور",
  change: "تغيير كلمة المرور",
};
let mode;
function setMode(value) {
  mode = value;
  form.reset();
  statusBox.textContent = "";
  const login = mode === "login";
  const change = mode === "change";
  const reset = mode === "reset";
  const needsKey = reset || (mode === "register" && form.dataset.key === "1");
  for (const [id, visible] of Object.entries({
    user: !change,
    current: change,
    confirm: !login,
    key: needsKey,
  })) {
    const row = get(id);
    row.hidden = !visible;
    row.querySelector("input").required = visible;
  }
  get("key").querySelector("span").textContent = reset
    ? "مفتاح الاستعادة"
    : "مفتاح التفعيل";
  get("help").hidden = !reset;
  get("pass-label").textContent = login
    ? "كلمة المرور"
    : "كلمة المرور الجديدة · 8 أحرف على الأقل";
  fields.password.autocomplete = login ? "current-password" : "new-password";
  get("tv-auth-submit").textContent = labels[mode];
  get("switch").hidden = change;
  get("switch").textContent = login
    ? labels.register
    : "العودة إلى تسجيل الدخول";
  get("forgot").hidden = !login;
}
get("switch").onclick = () => setMode(mode === "login" ? "register" : "login");
get("forgot").onclick = () => setMode("reset");
form.onsubmit = async (event) => {
  event.preventDefault();
  const password = fields.password.value;
  if (mode !== "login" && password !== fields.confirm.value) {
    statusBox.textContent = "كلمتا المرور غير متطابقتين";
    return;
  }
  const data = {
    username: fields.username.value.trim(),
    key: fields.key.value.trim(),
  };
  if (mode === "change" || mode === "reset") data.new_password = password;
  else data.password = password;
  if (mode === "change") data.current_password = fields.current.value;
  const action =
    { change: "change-password", reset: "reset-password" }[mode] || mode;
  for (const b of form.querySelectorAll("button")) b.disabled = true;
  try {
    const res = await fetch("./api/" + action, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const result = await res.json();
    if (!result.success) statusBox.textContent = result.error;
    else if (mode === "reset") {
      setMode("login");
      statusBox.textContent = "تم تغيير كلمة المرور. سجّل الدخول الآن.";
    } else {
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
        const gate = get("tv-auth-gate");
        const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
        const play = (id) =>
          get(id)
            .play()
            .catch(() => {});
        gate.classList.add("departing");
        await wait(400);
        gate.classList.add("sealed");
        play("machine-door-audio");
        await wait(650);
        gate.classList.add("steaming");
        play("machine-smoke");
        play("machine-steam-audio");
        await wait(3500);
        gate.classList.add("departed");
        await wait(900);
      }
      location.replace(form.dataset.next);
    }
  } catch {
    statusBox.textContent = "تعذّر الاتصال. حاول مرة أخرى.";
  } finally {
    for (const b of form.querySelectorAll("button")) b.disabled = false;
  }
};
setMode(form.dataset.mode);

const panel = get("tv-preview-panel");
if (panel) {
  const player = get("tv-preview-video");
  const choices = panel.querySelectorAll("[data-src]");
  const prompt = get("tv-preview-status");
  const card = document.querySelector(".auth-card");
  get("tv-preview-open").onclick = () => {
    panel.hidden = false;
    card.inert = true;
    prompt.textContent = choices.length
      ? "اختر قناة للمشاهدة"
      : "لا توجد معاينات متاحة";
    get("tv-preview-close").focus();
  };
  get("tv-preview-close").onclick = () => {
    player.pause();
    player.removeAttribute("src");
    player.load();
    choices.forEach((b) => b.removeAttribute("aria-pressed"));
    panel.hidden = true;
    card.inert = false;
    get("tv-preview-open").focus();
  };
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !panel.hidden) get("tv-preview-close").click();
  });
  for (const button of choices)
    button.onclick = () => {
      choices.forEach((b) =>
        b.setAttribute("aria-pressed", String(b === button)),
      );
      prompt.textContent = button.textContent;
      player.src = button.dataset.src;
      player.play().catch(() => {});
    };
}
