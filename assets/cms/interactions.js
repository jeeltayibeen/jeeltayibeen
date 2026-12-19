(() => {
  const el = (id) => document.getElementById(id),
    dialog = el("jt-interactions"),
    out = el("jt-polls"),
    status = el("jt-result");
  let seq = 0;
  const authenticated = () =>
    document.documentElement.classList.contains("tv-auth-ok");
  async function api(path, body) {
    const r = await fetch(JT_API + "" + path, {
      credentials: "include",
      cache: "no-store",
      method: body ? "POST" : "GET",
      ...(body
        ? {
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          }
        : {}),
    });
    const d = await r.json();
    if (!r.ok) throw Error(d.error || "تعذر الاتصال");
    return d;
  }
  function close() {
    dialog.hidden = true;
    status.textContent = "";
    el("jt-message").value = "";
  }
  el("jt-close").onclick = close;
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) close();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !dialog.hidden) close();
  });
  async function refresh() {
    const stamp = ++seq;
    out.textContent = "جارٍ التحميل…";
    try {
      const d = await api("interactions");
      if (stamp !== seq || !authenticated()) return;
      out.replaceChildren();
      if (!d.items.length) out.textContent = "لا توجد مشاركات مفتوحة حالياً";
      for (const x of d.items) {
        const a = document.createElement("article"),
          p = document.createElement("p");
        p.textContent = x.prompt;
        a.append(p);
        if (x.my_answer !== null && x.my_answer !== undefined) {
          const done = document.createElement("p");
          done.textContent = "تمت المشاركة: " + x.my_answer;
          a.append(done);
        } else {
          const f = document.createElement("form");
          let field;
          if (x.kind === "poll") {
            for (const option of x.options) {
              const l = document.createElement("label"),
                r = document.createElement("input");
              r.type = "radio";
              r.name = "answer";
              r.required = true;
              r.value = option;
              l.append(r, document.createTextNode(" " + option));
              f.append(l);
            }
          } else {
            field = document.createElement("textarea");
            field.required = true;
            field.maxLength = 1000;
            field.placeholder = "اكتب إجابتك";
            f.append(field);
          }
          const b = document.createElement("button");
          b.textContent = x.kind === "poll" ? "تصويت" : "إرسال الإجابة";
          f.append(b);
          f.onsubmit = async (e) => {
            e.preventDefault();
            b.disabled = true;
            try {
              await api("interactions", {
                id: x.id,
                answer: field
                  ? field.value
                  : f.querySelector("input:checked").value,
              });
              document.getElementById("jt-opinion-status").textContent =
                "تم تسجيل مشاركتك";
              await refresh();
            } catch (e) {
              document.getElementById("jt-opinion-status").textContent =
                e.message;
            } finally {
              b.disabled = false;
            }
          };
          a.append(f);
        }
        out.append(a);
      }
    } catch (e) {
      if (stamp === seq) out.textContent = e.message;
    }
  }
  window.jtRefreshPolls = refresh;
  window.jtOpenInteractions = () => {
    if (!authenticated()) return;
    dialog.hidden = false;
    status.textContent = "";
  };
  el("jt-suggestion").onsubmit = async (e) => {
    e.preventDefault();
    const b = e.target.querySelector("button");
    b.disabled = true;
    try {
      await api("suggestions", {
        kind: el("jt-kind").value,
        message: el("jt-message").value,
      });
      el("jt-message").value = "";
      status.textContent = "تم إرسال طلبك إلى الإدارة";
    } catch (e) {
      status.textContent = e.message;
    } finally {
      b.disabled = false;
    }
  };
  new MutationObserver(() => {
    if (!authenticated()) close();
  }).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });
})();
