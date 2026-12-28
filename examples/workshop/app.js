"use strict";
(() => {
  const $ = (s, root = document) => root.querySelector(s), $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const store = { get() { try { return JSON.parse(localStorage.getItem("fis")); } catch { return null; } }, set(v) { try { v ? localStorage.setItem("fis", JSON.stringify(v)) : localStorage.removeItem("fis"); } catch {} } };
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const lira = n => n ? `${n.toLocaleString("tr-TR")} ₺` : "ücretsiz";
  const span = m => m < 60 ? `${m} dakika` : m % 60 ? `${Math.floor(m / 60)},5 saat` : `${m / 60} saat`;

  // The price list in the HTML is the only source; the drawing reads from it.
  const jobs = new Map($$("#jobs input").map(box => {
    const row = box.closest(".row");
    return [box.value, { id: box.value, box, name: $("b", row).textContent, work: $("small", row).textContent, price: +box.dataset.fiyat, min: +box.dataset.dk }];
  }));
  const picked = () => [...jobs.values()].filter(j => j.box.checked);
  const total = list => list.reduce((n, j) => n + j.price, 0);

  /* ---------- bike ---------- */
  // x, y in the drawing's own units; the marks sit on it in percent.
  const spots = [["on-lastik", -169, -385], ["fren", -216, -262], ["jant", -58, -318], ["gidon", -272, -238], ["pedal", -84, -132], ["zincir", -118, -62], ["sele", -271, -80], ["vites", -64, 23], ["arka-lastik", -169, 67]];
  let now = "arka-lastik";
  const marks = $(".marks");
  for (const [id, x, y] of spots) {
    const b = document.createElement("button");
    b.type = "button"; b.className = "mark"; b.dataset.id = id;
    b.style.left = `${(x + 330) / 3.3}%`; b.style.top = `${(y + 448) / 5.66}%`;
    b.addEventListener("click", () => { now = id; near(true); draw(); });
    b.addEventListener("focus", () => { if (closer && b.matches(":focus-visible")) near(true, id); }); // never focus what is out of the picture
    marks.append(b);
  }

  // The camera. Where the stage is too low for a close-up, the whole bike stays.
  const stage = $("#bisiklet"), bike = $(".bike"), back = $("#back"), ride = $("#ride");
  let closer = false;
  // Frame the part itself, together with its ring, not the ring alone. Shares of the drawing, measured once, whole.
  const whole = bike.getBoundingClientRect(), frames = new Map(spots.map(([id, x, y]) => {
    const r = $(`#p-${id}`).getBoundingClientRect(), mx = (x + 330) / 330, my = (y + 448) / 566;
    const l = Math.min((r.left - whole.left) / whole.width, mx), t = Math.min((r.top - whole.top) / whole.height, my), w = Math.max((r.right - whole.left) / whole.width, mx) - l, h = Math.max((r.bottom - whole.top) / whole.height, my) - t;
    return [id, { x: l + w / 2, y: t + h / 2, w, h }];
  }));
  function near(on, id = now) {
    closer = on && innerHeight >= 600;
    stage.classList.toggle("close", closer); ride.hidden = !closer;
    const room = stage.clientWidth, low = ride.offsetTop + parseFloat(getComputedStyle(ride).translate.split(" ")[1] ?? 0) - bike.offsetTop, f = frames.get(id);
    const zoom = closer ? Math.max(1.35, Math.min(room < 600 ? 2.1 : 1.8, room * 0.86 / (f.w * bike.offsetWidth), low * 0.86 / (f.h * bike.offsetHeight))) : 1;
    bike.style.setProperty("--near", zoom);
    bike.style.transform = closer ? `translate(${room / 2 - bike.offsetLeft - f.x * bike.offsetWidth * zoom}px, ${low / 2 - f.y * bike.offsetHeight * zoom}px) scale(${zoom})` : "";
  }
  back.addEventListener("click", () => { near(false); $(`.mark[data-id="${now}"]`).focus({ preventScroll: true }); });
  const PARTS = { "on-lastik": "Ön lastik", fren: "Fren", jant: "Jant", gidon: "Gidon", pedal: "Pedal", zincir: "Zincir", sele: "Sele", vites: "Vites", "arka-lastik": "Arka lastik" };
  const beside = n => spots[(spots.findIndex(s => s[0] === now) + n + spots.length) % spots.length][0];
  const step = n => { now = beside(n); near(true); draw(); };
  $("#prev").addEventListener("click", () => step(-1)); $("#next").addEventListener("click", () => step(1));
  addEventListener("resize", () => near(closer));

  function draw() {
    for (const b of $$(".mark")) {
      const job = jobs.get(b.dataset.id), on = b.dataset.id === now, added = job.box.checked;
      b.setAttribute("aria-pressed", on); b.classList.toggle("added", added);
      b.setAttribute("aria-label", `${job.name}, ${lira(job.price)}${added ? ", fişte" : ""}`);
      const broken = on && !added;
      $(`#p-${job.id}`).classList.toggle("broken", broken);
      if (job.id === "pedal") $(".p-pedal-far").classList.toggle("broken", broken);
      if (job.id === "jant") $("#g-jant").classList.toggle("on", broken);
      $(`.puff[data-for="${job.id}"]`)?.classList.toggle("on", broken);
    }
    const job = jobs.get(now), list = picked(), sum = total(list);
    const say = (id, text) => { const el = $(id); if (el.textContent === text) return; el.textContent = text; if (id === "#a-fiyat" && !calm.matches) el.animate([{ transform: "translateY(-10px)" }, { transform: "none" }], { duration: 180, easing: "ease-out" }); };
    say("#a-belirti", job.name); say("#a-fiyat", lira(job.price)); say("#a-is", `${job.work}. ${span(job.min)}.`);
    const add = $("#add"), go = $("#go"), booked = store.get(), same = booked && booked.ids.join() === list.map(j => j.id).join();
    add.textContent = job.box.checked ? "Fişten çıkar" : "Fişe ekle";
    add.setAttribute("aria-pressed", job.box.checked);
    add.classList.toggle("quiet", job.box.checked);
    go.classList.toggle("quiet", !job.box.checked); // one loud button at a time
    const running = document.createElement("small"); running.textContent = list.length ? `${list.length} iş, ${lira(sum)}` : "";
    go.replaceChildren(same ? "Fişi aç" : booked ? "Fişi güncelle" : "Saat seç", ...(list.length ? [" ", running] : []));
    $("#next-name").textContent = PARTS[beside(1)]; $("#prev").setAttribute("aria-label", `Önceki parça: ${PARTS[beside(-1)]}`);
    $("#bar-sum").hidden = !list.length && !booked;
    $("#bar-sum").textContent = same ? `${dayName(booked.day)} ${clock(booked.at)}` : `${list.length} iş, ${lira(sum)}`;
    $("#go-late").hidden = !!list.length || !!booked; // the bar already offers it
    $("#bar").classList.toggle("empty", !list.length && !booked);
  }
  $("#add").addEventListener("click", () => {
    const box = jobs.get(now).box; box.checked = !box.checked;
    navigator.vibrate?.(8); draw();
  });
  $("#jobs").addEventListener("change", e => {
    if (e.target.checked && spots.some(s => s[0] === e.target.value)) now = e.target.value;
    draw();
  });
  $("#jobs").addEventListener("submit", e => e.preventDefault());

  /* ---------- time: always the shop's clock, UTC+3 ---------- */
  const OPEN = 9 * 60, SHUT = 18 * 60 + 30, QUEUE = 120;
  const here = () => new Date(Date.now() + 3 * 36e5);
  const iso = d => d.toISOString().slice(0, 10);
  const date = s => new Date(`${s}T00:00:00Z`);
  const shift = (s, n) => iso(new Date(+date(s) + n * 864e5));
  const works = s => date(s).getUTCDay() !== 0;
  const fmt = (s, o) => new Intl.DateTimeFormat("tr-TR", { timeZone: "UTC", ...o }).format(date(s));
  const clock = m => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  const dayName = s => s === iso(here()) ? "Bugün" : s === shift(iso(here()), 1) ? "Yarın" : fmt(s, { weekday: "long" });
  const minutesNow = () => here().getUTCHours() * 60 + here().getUTCMinutes();
  const slotsOn = s => Array.from({ length: 9 }, (_, i) => OPEN + i * 60).filter(m => s !== iso(here()) || m > minutesNow() + 20);
  function days() { const out = []; for (let s = iso(here()); out.length < 6; s = shift(s, 1)) if (works(s) && slotsOn(s).length) out.push(s); return out; }
  // Two hours of queue, then the work itself. What does not fit waits for 11:00 next working day.
  function ready(day, at, min) {
    const end = Math.ceil((at + QUEUE + min) / 30) * 30;
    if (end <= SHUT) return { day, at: end };
    let next = shift(day, 1); while (!works(next)) next = shift(next, 1);
    return { day: next, at: 660 };
  }
  const readyText = (day, at, min) => { const r = ready(day, at, min); return r.day === day ? `aynı gün ${clock(r.at)}` : `${dayName(r.day).toLocaleLowerCase("tr")} ${clock(r.at)}`; };
  const needed = list => list.reduce((n, j) => n + j.min, 0) || 15;

  const open = $("#open-now"), today = iso(here());
  if (works(today) && minutesNow() >= OPEN && minutesNow() < SHUT) open.textContent = `Şu an açık. Pazar kapalı`;
  else open.textContent = "Şu an kapalı. Pazar hariç her gün";

  /* ---------- sheet ---------- */
  const sheet = $("#sheet"), form = $("#book");
  let day = null, at = null, undoable = null, leaving = 0;
  const show = id => { for (const el of $$(".body", sheet)) el.hidden = el.id !== id; sheet.setAttribute("aria-labelledby", id === "s-form" ? "s-title" : "r-when"); };

  function radio(name, value, big, small, on, label) {
    const l = document.createElement("label"), i = document.createElement("input"), s = document.createElement("span"), t = document.createElement("small");
    l.className = "pick"; i.type = "radio"; i.name = name; i.value = value; i.checked = on; i.setAttribute("aria-label", label);
    t.textContent = small; s.append(...(name === "gun" ? [t, big] : [big, t])); l.append(i, s); return l;
  }
  function fillDays() {
    const list = days(); if (!list.includes(day)) { day = list[0]; at = null; }
    $("#days").replaceChildren(...list.map(s => radio("gun", s, fmt(s, { day: "numeric" }), dayName(s) === "Bugün" || dayName(s) === "Yarın" ? dayName(s) : fmt(s, { weekday: "short" }), s === day, fmt(s, { weekday: "long", day: "numeric", month: "long" }))));
  }
  function fillSlots() {
    const min = needed(picked()), list = slotsOn(day); if (!list.includes(at)) at = null;
    $("#slots").replaceChildren(...list.map(m => { const r = ready(day, m, min); return radio("saat", m, clock(m), r.day === day ? `${clock(r.at)} hazır` : `${fmt(r.day, { weekday: "short" })} ${clock(r.at)} hazır`, m === at, `${clock(m)} bırak, ${readyText(day, m, min)} hazır`); }));
  }
  function plan() {
    const list = picked(), min = needed(list), strong = document.createElement("strong");
    const cost = list.length && total(list) ? `${list.length} iş, ${lira(total(list))}. Dükkânda ödersin.` : "Fiyatı bakınca söyleriz. Bakması ücretsiz.";
    strong.textContent = at === null ? `${dayName(day)}, saat seçilmedi` : `${dayName(day)} ${clock(at)} bırak, ${readyText(day, at, min)} al`;
    $("#plan").replaceChildren(strong, document.createElement("br"), cost);
    $("#s-items").textContent = list.length ? list.map(j => j.name).join(", ") : "Fişte iş yok: getir, bakalım, fiyatı söyleyelim.";
    $("#send").textContent = at === null ? "Yer ayır" : `${dayName(day)} ${clock(at)} için yer ayır`;
  }
  const refill = () => { fillDays(); fillSlots(); plan(); };
  $("#days").addEventListener("change", e => { day = e.target.value; fillSlots(); plan(); });
  $("#slots").addEventListener("change", e => { at = +e.target.value; mistake("#e-slot", false); $("#slot-set").classList.remove("bad"); plan(); });

  function receipt(b) {
    const list = b.ids.map(id => jobs.get(id)).filter(Boolean), min = needed(list);
    $("#r-when").textContent = `${dayName(b.day)} ${clock(b.at)}`;
    $("#r-ready").replaceChildren(fmt(b.day, { weekday: "long", day: "numeric", month: "long" }), document.createElement("br"), `Hazır: ${readyText(b.day, b.at, min)}`);
    $("#r-items").replaceChildren(...(list.length ? list : [jobs.get("bak")]).map(j => { const li = document.createElement("li"), n = document.createElement("span"), p = document.createElement("span"); n.textContent = j.name; p.textContent = lira(j.price); li.append(n, p); return li; }));
    $("#r-pay").textContent = total(list) ? "Dükkânda ödersin" : "Onarım fiyatını başlamadan söyleriz";
    $("#r-total").textContent = total(list) ? lira(total(list)) : "";
    $("#r-who").textContent = `${b.name}. Örnek Mahallesi, Zincir Sokağı No: 0. Leğenli dükkân.`;
    const stamp = m => `${b.day.replaceAll("-", "")}T${clock(m).replace(":", "")}00`;
    const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Pedal Tamirhanesi//TR", "BEGIN:VEVENT", `UID:${b.day}-${b.at}@pedal.example`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, "")}`, `DTSTART;TZID=Europe/Istanbul:${stamp(b.at)}`, `DTEND;TZID=Europe/Istanbul:${stamp(b.at + 15)}`, "SUMMARY:Bisikleti Pedal Tamirhanesi’ne bırak", `DESCRIPTION:Hazır: ${readyText(b.day, b.at, min)}`, "LOCATION:Örnek Mahallesi\\, Zincir Sokağı No: 0\\, İzmir", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
    $("#cal").href = `data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`;
  }

  const place = y => { sheet.style.setProperty("--y", `${y < 0 ? -(Math.abs(y) ** 0.72) : y}px`); sheet.style.setProperty("--veil", Math.max(0, 1 - Math.max(0, y) / sheet.offsetHeight)); };
  const reset = () => { sheet.style.removeProperty("--y"); sheet.style.removeProperty("--veil"); };
  function openSheet(push = true) {
    clearTimeout(leaving); sheet.classList.remove("leaving"); reset();
    const b = store.get(), same = b && b.ids.join() === picked().map(j => j.id).join();
    if (b) ({ day, at } = b);
    refill();
    if (same) { receipt(b); show("s-done"); } else show("s-form");
    if (!sheet.open) sheet.showModal();
    $(".body:not([hidden])", sheet).scrollTop = 0;
    if (push && location.hash !== "#fis") history.pushState({ fis: 1 }, "", "#fis");
  }
  // Closing always ends here, whether it came from the button, a flick, Esc or Back.
  function shut() {
    if (!sheet.open || sheet.classList.contains("leaving")) return;
    const done = () => { sheet.close(); sheet.classList.remove("leaving"); reset(); };
    if (calm.matches) return done();
    sheet.classList.add("leaving"); place(sheet.offsetHeight); leaving = setTimeout(done, 200);
  }
  const close = () => { shut(); if (history.state?.fis) history.back(); else if (location.hash === "#fis") history.replaceState(null, "", location.pathname + location.search); };
  addEventListener("popstate", () => location.hash === "#fis" ? openSheet(false) : shut());
  for (const b of $$("[data-open=sheet]")) b.addEventListener("click", () => openSheet());
  $("#close").addEventListener("click", close); $("#off-close").addEventListener("click", close);
  sheet.addEventListener("cancel", e => { e.preventDefault(); close(); });
  sheet.addEventListener("click", e => { const r = sheet.getBoundingClientRect(); if (e.target === sheet && (e.clientY < r.top || e.clientX < r.left || e.clientX > r.right)) close(); });

  const grip = $(".grip"); let start = 0, last = 0, lastTime = 0, speed = 0, dragging = false;
  grip.addEventListener("pointerdown", e => { if (e.target.closest("button") || matchMedia("(min-width: 960px) and (min-height: 600px)").matches) return; dragging = true; start = last = e.clientY; lastTime = e.timeStamp; speed = 0; grip.setPointerCapture(e.pointerId); sheet.classList.add("dragging"); });
  grip.addEventListener("pointermove", e => { if (!dragging) return; speed = 0.7 * ((e.clientY - last) / Math.max(1, e.timeStamp - lastTime)) + 0.3 * speed; last = e.clientY; lastTime = e.timeStamp; place(e.clientY - start); });
  const drop = e => {
    if (!dragging) return; dragging = false; sheet.classList.remove("dragging");
    if (e.timeStamp - lastTime > 80) speed = 0;
    e.type === "pointerup" && (speed > 0.5 || (last - start > sheet.offsetHeight * 0.4 && speed > -0.2)) ? close() : reset();
  };
  grip.addEventListener("pointerup", drop); grip.addEventListener("pointercancel", drop);

  /* ---------- booking ---------- */
  const digits = v => { const d = v.replace(/\D/g, "").replace(/^(0090|90)(?=5)/, "0"); return /^5/.test(d) ? `0${d}` : d; };
  function mistake(id, on, field) { $(id).hidden = !on; if (field) field.setAttribute("aria-invalid", on); }
  const nameOk = () => $("#ad").value.trim().length > 1, telOk = () => /^05\d{9}$/.test(digits($("#tel").value));
  $("#ad").addEventListener("input", () => nameOk() && mistake("#e-ad", false, $("#ad")));
  $("#tel").addEventListener("input", () => telOk() && mistake("#e-tel", false, $("#tel")));
  $("#tel").addEventListener("blur", () => { if (telOk()) $("#tel").value = digits($("#tel").value).replace(/(\d{4})(\d{3})(\d{2})(\d{2})/, "$1 $2 $3 $4"); });

  // No server behind this sample. A real shop replaces this with its own request and lets it reject on failure.
  const send = async booking => booking;

  form.addEventListener("submit", async e => {
    e.preventDefault();
    const button = $("#send"); if (button.disabled) return;
    mistake("#e-slot", at === null); $("#slot-set").classList.toggle("bad", at === null);
    mistake("#e-ad", !nameOk(), $("#ad")); mistake("#e-tel", !telOk(), $("#tel"));
    const wrong = at === null ? $("#slots input") : !nameOk() ? $("#ad") : !telOk() ? $("#tel") : null;
    if (wrong) { wrong.focus({ preventScroll: true }); (at === null ? $("#slot-set") : wrong.parentElement).scrollIntoView({ block: "center", behavior: calm.matches ? "instant" : "smooth" }); return; }
    // The page may have been open for hours: is that time still ahead?
    if (!days().includes(day) || !slotsOn(day).includes(at)) { at = null; refill(); mistake("#e-slot", true); return; }
    button.disabled = true;
    const booking = { ids: picked().map(j => j.id), day, at, name: $("#ad").value.trim() };
    try { await send(booking); store.set(booking); receipt(booking); show("s-done"); $("#s-done").focus(); $("#s-done").scrollTop = 0; navigator.vibrate?.(8); draw(); }
    catch { $("#plan").textContent = "Gönderilemedi, bilgilerin duruyor. Yeniden dene ya da 0232 000 00 00’ı ara."; }
    button.disabled = false;
  });
  $("#change").addEventListener("click", () => { refill(); show("s-form"); $("#s-form").scrollTop = 0; });
  $("#cancel").addEventListener("click", () => {
    undoable = store.get(); store.set(null); draw();
    $("#off-text").textContent = `${dayName(undoable.day)} ${clock(undoable.at)} iptal edildi. Fişindeki işler duruyor.`;
    show("s-off"); $("#s-off").focus();
  });
  $("#undo").addEventListener("click", () => { store.set(undoable); receipt(undoable); show("s-done"); $("#s-done").focus(); draw(); });

  /* ---------- where am I ---------- */
  const places = [["bisiklet", "Arıza"], ["fiyatlar", "Bütün fiyatlar"], ["dukkan", "Dükkân"]];
  const menu = $("#bolumler");
  const look = () => {
    const here = places.filter(([id]) => $(`#${id}`).getBoundingClientRect().top < innerHeight * 0.45).at(-1) ?? places[0];
    $("#where").textContent = here[1];
    for (const a of $$("a", menu)) a.hash === `#${here[0]}` ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current");
    $("#bar").classList.toggle("away", $(".answer").getBoundingClientRect().top < 40);
  };
  let queued = false;
  addEventListener("scroll", () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; look(); }); } }, { passive: true });
  addEventListener("resize", look);
  menu.addEventListener("click", e => { if (e.target.closest("a")) menu.hidePopover?.(); });

  document.addEventListener("touchstart", () => {}, { passive: true }); // iOS needs this for :active
  const old = store.get();
  if (old && (old.day < today || !Array.isArray(old.ids))) store.set(null);
  else if (old) for (const id of old.ids) if (jobs.has(id)) jobs.get(id).box.checked = true;
  draw(); look();
  if (location.hash === "#fis") openSheet(false);
  // Back from another page, the browser fills the fields in after all this has run. Read them again.
  addEventListener("pageshow", () => {
    const chosen = name => $(`input[name=${name}]:checked`, sheet)?.value;
    if (sheet.open) { day = chosen("gun") ?? day; at = chosen("saat") ? +chosen("saat") : at; refill(); }
    draw();
  });
})();
