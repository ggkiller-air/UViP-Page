{
  const D = window.UVIP_DATA,
    T = window.UVIP_TRACES;
  const $ = (id) => document.getElementById(id);
  const signed = (v, d = 0) => (+v.toFixed(d) === 0 ? "" : v < 0 ? "−" : "+") + Math.abs(v).toFixed(d);
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const run = (v) => v.play().catch(() => {});
  const press = (box, test) => {
    for (const b of box.querySelectorAll("button")) b.setAttribute("aria-pressed", test(b));
  };

  /* Trials: every rate is out of 20, so 5 points is one dot. */
  const pips = (
    label,
    rate,
  ) => `<div class="trial${label === "UViP" ? " us" : ""}"><p><span>${label === "Original" ? "GR00T" : label}</span><span class="count">${rate / 5}/20</span><b>${rate}%</b></p>
  <div class="pips" role="img" aria-label="${rate / 5} of 20 trials succeeded">${Array.from({ length: 20 }, (_, i) => `<i class="pip${i < rate / 5 ? " on" : ""}${label === "UViP" ? " us" : ""}"></i>`).join("")}</div></div>`;
  const trials = ({ title, ...rates }) =>
    (title ? `<h6>${title}</h6>` : "") +
    Object.entries(rates)
      .map(([k, v]) => pips(k, v))
      .join("");

  /* Navigation. */
  const paperUrl = document.querySelector('meta[name="paper-url"]').content.trim();
  if (paperUrl) {
    for (const link of document.querySelectorAll("[data-paper]")) {
      link.href = paperUrl;
      link.hidden = false;
    }
  }
  const menu = $("menu");
  const menuState = (on) => menu.setAttribute("aria-expanded", String(on));
  menu.onclick = () => menuState(menu.getAttribute("aria-expanded") !== "true");
  document.addEventListener("click", (e) => {
    if (!menu.contains(e.target)) menuState(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
      menuState(false);
      menu.focus();
    }
  });
  /* Mark the current chapter in the nav */
  const links = [...document.querySelectorAll(".nav nav a")],
    chapters = links.map((a) => document.querySelector(a.hash));
  let current = null;
  function spy() {
    const end = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
    let i = 0;
    chapters.forEach((c, n) => {
      if (c.getBoundingClientRect().top <= innerHeight * 0.27) i = n;
    });
    if (end) i = links.length - 1;
    if (links[i] === current) return;
    current?.removeAttribute("aria-current");
    current = links[i];
    if (!current) return;
    current.setAttribute("aria-current", "true");
    const bar = current.parentElement;
    if (menu.offsetWidth) return;
    bar.scrollTo({ left: current.offsetLeft - bar.offsetLeft - 24 });
  }
  addEventListener("scroll", spy, { passive: true });
  addEventListener("resize", spy);

  /* The three frames illustrate the task. Quantitative curves start in the simulation. */
  $("phases").innerHTML = D.phases
    .map(
      (p) => `<figure class="phase">
  <div class="shot"><img src="static/images/teaser/${p.id}.jpg" loading="lazy" alt="Wrist camera during ${p.name.toLowerCase()}"></div>
  <figcaption><h3>${p.name}</h3><p>${p.text}</p></figcaption></figure>`,
    )
    .join("");

  /* Real robots: each clip sits above its own results */
  const clips = D.robots.flatMap((r) => [
    ...r.tasks.map((t) => ({ ...t, robot: r.name })),
    ...(r.compare?.clips ?? []).map((c) => ({
      id: c.id,
      name: `Bimanual wiping · ${c.name}`,
      goal: `${c.text} Shown at 2× speed.`,
      robot: r.name,
    })),
  ]);
  const compare = (c) =>
    c
      ? `<div class="compare"><h5>${c.title}</h5><p class="goal">${c.text}</p><div>${c.clips
          .map(
            (
              v,
            ) => `<figure><button class="clip" type="button" data-id="${v.id}" aria-label="Enlarge wiping with ${v.name}">
  <video src="static/videos/${v.id}.mp4" poster="static/posters/${v.id}.jpg" muted playsinline preload="none" tabindex="-1"></video></button><figcaption><b class="${v.name === "UViP" ? "highlight" : ""}">${v.name}</b> ${v.text}</figcaption></figure>`,
          )
          .join("")}</div><p class="note">${c.note}</p></div>`
      : "";
  $("robotGroups").innerHTML = D.robots
    .map(
      (
        r,
      ) => `<section class="robot"><header><div><h3>${r.name}</h3><p>${r.what}</p></div><div class="robot-mean"><span>Mean success</span><p>${r.mean}</p></div><p class="lede">${r.lead}</p></header>
  <div class="robot-tasks">${r.tasks
    .map(
      (
        t,
      ) => `<article class="${t.sets.length > 1 ? "pair-set" : ""}"><button class="clip" type="button" data-id="${t.id}" aria-label="Enlarge ${t.name} on ${r.name}">
  <video src="static/videos/${t.id}.mp4" poster="static/posters/${t.id}.jpg" muted loop playsinline preload="none" tabindex="-1"></video></button>
  <h5>${t.name}</h5><p class="goal">${t.goal}</p><div class="sets">${t.sets.map((s) => `<div>${trials(s)}</div>`).join("")}</div></article>`,
    )
    .join("")}</div>${compare(r.compare)}</section>`,
    )
    .join("");
  const modal = $("modal"),
    big = $("modalVideo"),
    inView = new Set();
  const ambient = [$("heroVideo"), ...document.querySelectorAll(".clip video")];
  const toggles = document.querySelectorAll(".motion");
  let moving = !calm;

  /* The policy clips run as one: they wait for each other to load, drift is corrected, and they restart together */
  const trio = [...document.querySelectorAll(".compare video")];
  const trioReady = () => trio.every((v) => v.readyState > 2 || v.ended);
  for (const v of trio) {
    v.addEventListener("canplay", () => syncVideos());
    v.addEventListener("ended", () => {
      if (trio.every((o) => o.ended))
        setTimeout(() => {
          for (const o of trio) o.currentTime = 0;
          syncVideos();
        }, 1500);
    });
  }
  trio[0]?.addEventListener("timeupdate", () => {
    for (const v of trio.slice(1))
      if (!v.ended && !trio[0].ended && Math.abs(v.currentTime - trio[0].currentTime) > 0.2)
        v.currentTime = trio[0].currentTime;
  });

  function syncVideos() {
    const on = moving && !modal.open && !document.hidden,
      show = on && trio.some((v) => inView.has(v));
    for (const v of ambient) if (!trio.includes(v)) on && inView.has(v) ? run(v) : v.pause();
    if (show)
      for (const v of trio)
        if (v.preload !== "auto") {
          v.preload = "auto";
          v.load();
        }
    for (const v of trio) show && trioReady() ? v.ended || run(v) : v.pause();
    for (const b of toggles) b.textContent = (moving ? "Pause" : "Play") + (b.closest(".hero") ? "" : " videos");
  }
  const seen = new IntersectionObserver(
    (es) => {
      for (const e of es) e.isIntersecting ? inView.add(e.target) : inView.delete(e.target);
      syncVideos();
    },
    { threshold: 0.15 },
  );
  for (const v of ambient) {
    v.muted = true;
    seen.observe(v);
  }
  syncVideos();
  for (const b of toggles)
    b.onclick = () => {
      moving = !moving;
      syncVideos();
    };
  function openClip(id) {
    const c = clips.find((x) => x.id === id);
    $("modalTitle").textContent = `${c.name}, ${c.robot}`;
    $("modalGoal").textContent = c.goal;
    big.poster = `static/posters/${id}.jpg`;
    big.src = `static/videos/${id}.mp4`;
    stop();
    modal.showModal();
    syncVideos();
    if (!calm) run(big);
  }
  $("robotGroups").onclick = (e) => {
    const b = e.target.closest(".clip");
    if (b) openClip(b.dataset.id);
  };
  $("modalClose").onclick = () => modal.close();
  modal.onclick = (e) => {
    if (e.target === modal) modal.close();
  };
  modal.onclose = () => {
    big.pause();
    big.removeAttribute("src");
    big.load();
    syncVideos();
    resume();
  };

  /* Replay. Series columns: anchor, progress, teacher v/t, student v/t, attention shift v/t/p. */
  let task,
    seq,
    at = 0,
    timer = 0,
    plot = null,
    ticket = 0,
    sens = false,
    shiftMax = 1;
  const line = (rows, j, x, y) =>
    rows.map((r, i) => (i ? "L" : "M") + x(r[1]).toFixed(1) + " " + y(r[j]).toFixed(1)).join("");
  const cache = new Map(),
    ready = new Set();
  const image = (src) => {
    if (!cache.has(src))
      cache.set(
        src,
        new Promise((ok, no) => {
          const i = new Image();
          i.onload = () => {
            ready.add(src);
            ok(i);
          };
          i.onerror = () => {
            cache.delete(src);
            no();
          };
          i.src = src;
        }),
      );
    return cache.get(src);
  };
  $("tasks").innerHTML = D.replay
    .map((t) => {
      const s = T[t.id].series,
        end = s.at(-1)[1],
        vals = s.flatMap((r) => [r[2], r[3]]),
        lo = Math.min(0, ...vals),
        hi = Math.max(...vals);
      const x = (p) => (p / end) * 120,
        y = (v) => 36 - ((v - lo) / (hi - lo)) * 34;
      return `<button type="button" data-id="${t.id}"><svg viewBox="0 0 120 38" preserveAspectRatio="none" aria-hidden="true">${[
        ["v", 2],
        ["t", 3],
      ]
        .map(([c, j]) => `<path d="${line(s, j, x, y)}" stroke="var(--${c})" vector-effect="non-scaling-stroke"/>`)
        .join("")}</svg>${T[t.id].name}</button>`;
    })
    .join("");

  /* Use only pictures from the current window, even on a slow connection. */
  function frames() {
    const mine = ++ticket,
      i = at,
      r = seq[i],
      a = r[0],
      dir = `static/replay/${task.id}/`,
      key = a in task.keys;
    const put = (id, img, ...crop) => {
      const c = $(id);
      c.getContext("2d").drawImage(img, ...crop, 0, 0, c.width, c.height);
    };
    for (const k of ["rgb", "touch"]) {
      const s = $(k + "S"),
        on = sens && key;
      s.hidden = !on;
      s.parentNode.classList.toggle("lens", on);
      if (on) s.src = `${dir}a${a}-${k}-film.png`;
      s.parentNode.parentNode.classList.toggle("with-map", on);
    }
    const page = Math.floor(i / 80),
      file = (n) => `${dir}${String(n + 1).padStart(2, "0")}.jpg`,
      sheet = file(page);
    const x = 180 * (i % 8),
      y = 30 + 114 * Math.floor((i % 80) / 8);
    const still = key && !timer;
    const sources = still ? [`${dir}a${a}-rgb.png`, `${dir}a${a}-touch.png`] : [sheet];
    const stage = document.querySelector(".stage");
    stage.classList.toggle("waiting", !sources.every((f) => ready.has(f)));
    if ((page + 1) * 80 < seq.length) image(file(page + 1)).catch(() => {});
    return Promise.all(sources.map(image))
      .then(([v, t]) => {
        if (mine !== ticket) return;
        if (still) {
          put("rgb", v);
          put("touch", t);
        } else {
          put("rgb", v, x + 1, y, 95, 95);
          put("touch", v, x + 100, y, 72, 96);
        }
        stage.classList.remove("waiting");
      })
      .catch(() => {
        if (mine === ticket) stage.classList.add("waiting");
      });
  }

  async function draw() {
    const svg = $("chart"),
      strip = $("strip"),
      W = svg.clientWidth,
      H = svg.clientHeight;
    if (!W) return;
    const L = 34,
      R = 12,
      top = 14,
      B = 30,
      end = seq.at(-1)[1],
      vals = seq.flatMap((r) => r.slice(2, 6));
    const lo = Math.min(0, ...vals),
      hi = Math.max(...vals),
      rough = (hi - lo) / 4,
      p10 = 10 ** Math.floor(Math.log10(rough));
    const step = [1, 2, 2.5, 5, 10].find((m) => m * p10 >= rough) * p10,
      pad = (hi - lo) * 0.04;
    const x = (p) => L + (p / end) * (W - L - R),
      y = (v) => top + ((hi + pad - v) / (hi - lo + 2 * pad)) * (H - top - B);
    let g = "";
    for (let v = Math.ceil(lo / step) * step; v <= hi; v += step)
      g += `<path d="M${L} ${y(v)}H${W - R}" stroke="var(${Math.abs(v) < 1e-9 ? "--base" : "--line"})"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${+v.toFixed(2)}</text>`;
    for (const p of [0, 25, 50, 75].filter((v) => x(end) - x(v) > 46))
      g += `<text x="${x(p)}" y="${H - 9}" text-anchor="${p ? "middle" : "start"}">${p}%</text>`;
    g += `<text x="${x(end)}" y="${H - 9}" text-anchor="end">${Math.round(end)}%</text>`;
    for (const k of Object.keys(task.keys)) {
      const r = seq.find((r) => r[0] == k);
      g += `<path d="M${x(r[1])} 0v8" stroke="var(--soft)" stroke-width="2"/>`;
    }
    for (const [c, j, b] of [
      ["v", 2],
      ["t", 3],
    ])
      g += `<path d="${line(seq, j, x, y)}L${x(end)} ${y(0)}L${x(seq[0][1])} ${y(0)}Z" fill="var(--${c})" opacity=".12"/>`;
    for (const [c, j] of [
      ["v", 4],
      ["t", 5],
    ])
      g += `<path d="${line(seq, j, x, y)}" class="student" stroke="var(--${c})"/>`;
    for (const [c, j] of [
      ["v", 2],
      ["t", 3],
    ])
      g += `<path d="${line(seq, j, x, y)}" class="teacher" stroke="var(--${c})"/>`;
    svg.innerHTML = g + `<circle id="cv" r="5.5" fill="var(--v)"/><circle id="ct" r="5.5" fill="var(--t)"/>`;
    plot = { x, y, inv: (px) => ((px - L) / (W - L - R)) * end };
    mark();

    // Film strip on the same horizontal scale. Phones get every other frame.
    const id = task.id,
      film = await image(`static/replay/${id}/strip.jpg`).catch(() => null);
    if (!film || id !== task.id) return;
    const n = W > 700 ? 16 : 8,
      cw = (W - L - R) / n,
      ch = (cw * 224) / 96,
      q = Math.min(devicePixelRatio || 1, 2);
    strip.width = W * q;
    strip.height = ch * q;
    strip.style.height = ch + "px";
    const ctx = strip.getContext("2d");
    ctx.scale(q, q);
    ctx.imageSmoothingQuality = "high";
    for (let i = 0; i < n; i++) {
      const s = ((i * 16) / n) * 96;
      ctx.drawImage(film, s, 0, 96, 96, L + i * cw + 1, 0, cw - 2, cw - 2);
      ctx.drawImage(film, s, 96, 96, 128, L + i * cw + 1, cw, cw - 2, (cw * 128) / 96);
    }
  }
  function mark() {
    const r = seq[at];
    if (!plot) return;
    $("playhead").style.transform = `translateX(${plot.x(r[1])}px)`;
    for (const [id, j] of [
      ["cv", 2],
      ["ct", 3],
    ]) {
      $(id).setAttribute("cx", plot.x(r[1]));
      $(id).setAttribute("cy", plot.y(r[j]));
    }
  }
  function show(i) {
    at = Math.max(0, Math.min(seq.length - 1, i));
    const r = seq[at];
    if (sens && !(r[0] in task.keys)) setSens(false);
    mark();
    const drawn = frames();
    [
      ["mv", 2],
      ["mt", 3],
      ["sv", 4],
      ["st", 5],
    ].forEach(([id, j]) => {
      $(id).textContent = signed(r[j], 1);
    });
    $("shift").innerHTML = [
      ["Vision", "v"],
      ["Touch", "t"],
      ["Proprioception", "base"],
    ]
      .map(([n, c], j) => {
        const v = r[6 + j],
          w = (Math.abs(v) / shiftMax) * 50;
        return `<div><span>${n}</span><i><b style="left:${v < 0 ? 50 - w : 50}%;width:${w}%;background:var(--${c})"></b></i><em>${signed(v, 2)}</em></div>`;
      })
      .join("");
    $("progress").textContent = Math.round(r[1]) + "% of demonstration";
    const tl = $("timeline");
    tl.setAttribute("aria-valuemax", Math.round(seq.at(-1)[1]));
    tl.setAttribute("aria-valuenow", Math.round(r[1]));
    tl.setAttribute("aria-valuetext", `${Math.round(r[1])}%, vision ${signed(r[2], 1)}, touch ${signed(r[3], 1)}`);
    press($("keys"), (b) => +b.dataset.k === r[0]);
    if (task.tour) press($("note"), (b) => r[0] >= +b.dataset.from && r[0] <= +b.dataset.to);
    return drawn;
  }
  function stop() {
    clearInterval(timer);
    timer = 0;
    $("play").textContent = "Play";
  }
  /* Plays by itself while on screen. Choosing a moment or pressing Pause holds it until Play. */
  let held = calm;
  const near = new Set();
  const hold = () => {
    held = true;
    stop();
    frames();
  };
  const resume = () => {
    near.size && !held && !modal.open && !document.hidden ? play() : stop();
  };
  function play() {
    if (timer) return;
    if (sens) setSens(false);
    $("play").textContent = "Pause";
    const hop = Math.max(1, Math.round(seq.length / 150)); // long demonstrations skip windows
    let busy = false; // on a slow connection the curve waits for its pictures
    timer = setInterval(async () => {
      if (busy) return;
      busy = true;
      await show(at + hop >= seq.length ? 0 : at + hop);
      busy = false;
    }, 100);
  }
  const goTo = (k) => {
    hold();
    show(seq.findIndex((r) => r[0] === +k));
  };
  function setSens(on) {
    sens = on;
    $("sens").setAttribute("aria-pressed", on);
    $("sens").textContent = on ? "Hide sensitivity change" : "Show sensitivity change";
    if (!on) return frames();
    const ks = Object.keys(task.keys).map(Number); // maps exist only at key frames
    goTo(ks.reduce((b, k) => (Math.abs(k - seq[at][0]) < Math.abs(b - seq[at][0]) ? k : b)));
  }
  function pick(id) {
    stop();
    if (sens) setSens(false);
    task = D.replay.find((t) => t.id === id);
    seq = T[id].series;
    $("currentTask").textContent = T[id].name;
    shiftMax = Math.max(0.1, ...seq.flatMap((r) => r.slice(6).map(Math.abs)));
    press($("tasks"), (b) => b.dataset.id === id);
    $("camera").textContent = T[id].camera + " camera";
    $("note").innerHTML = task.tour
      ? `<p>Three moments to look for</p><div class="tour">` +
        task.tour
          .map(
            (s) =>
              `<button type="button" data-k="${s.k}" data-from="${s.from}" data-to="${s.to}"><b>${s.name}</b> ${s.text}</button>`,
          )
          .join("") +
        "</div>"
      : `<p>What to look for</p><p>${task.note}</p>`;
    $("keys").innerHTML = Object.entries(task.keys)
      .map(([k, n]) => `<button type="button" data-k="${k}">${n}</button>`)
      .join("");
    at = seq.findIndex((r) => r[0] === task.start);
    show(at);
    draw();
  }
  $("tasks").onclick = (e) => {
    const b = e.target.closest("button");
    if (b) {
      pick(b.dataset.id);
      resume();
    }
  };
  $("keys").onclick = (e) => {
    if (e.target.dataset.k) goTo(e.target.dataset.k);
  };
  $("note").onclick = (e) => {
    const b = e.target.closest("button");
    if (b) goTo(b.dataset.k);
  };
  $("play").onclick = () => {
    if (timer) hold();
    else {
      held = false;
      play();
    }
  };
  $("sens").onclick = () => {
    setSens(!sens);
    if (sens) document.querySelector(".stage").scrollIntoView({ block: "center" });
  };
  document.querySelector(".how").ontoggle = (e) => {
    if (!e.currentTarget.open && sens) setSens(false);
  };
  const tl = $("timeline");
  const scrub = (e) => {
    const p = plot.inv(e.clientX - tl.getBoundingClientRect().left);
    hold();
    show(seq.reduce((b, r, i) => (Math.abs(r[1] - p) < Math.abs(seq[b][1] - p) ? i : b), 0));
  };
  tl.onpointerdown = (e) => {
    tl.setPointerCapture(e.pointerId);
    scrub(e);
  };
  tl.onpointermove = (e) => {
    if (tl.hasPointerCapture(e.pointerId)) scrub(e);
  };
  tl.onkeydown = (e) => {
    const d = {
      ArrowRight: 1,
      ArrowUp: 1,
      ArrowLeft: -1,
      ArrowDown: -1,
      PageUp: 10,
      PageDown: -10,
      Home: -1e5,
      End: 1e5,
    }[e.key];
    if (d) {
      e.preventDefault();
      hold();
      show(at + d);
    }
  };
  pick("ball_sorting");
  addEventListener("load", () => image("static/replay/ball_sorting/01.jpg").catch(() => {}));
  new ResizeObserver(() => draw()).observe($("chart"));
  const watch = new IntersectionObserver(
    (es) => {
      for (const e of es) e.isIntersecting ? near.add(e.target) : near.delete(e.target);
      resume();
    },
    { threshold: 0.3 },
  );
  watch.observe(tl);
  watch.observe(document.querySelector(".stage"));
  document.addEventListener("visibilitychange", () => {
    resume();
    syncVideos();
  });

  /* Masking demo */
  let which = "t",
    when = "30";
  function mask() {
    const u = D.mask[when],
      name = which === "v" ? "vision" : "touch",
      src = (k) => `static/replay/ball_sorting/a${when}-${k}.png`;
    const pair = (hide) =>
      [
        ["rgb", "v", 256, 256, "Front camera"],
        ["touch", "t", 240, 320, "Right fingertip"],
      ]
        .map(([k, m, w, h, alt]) =>
          hide === m
            ? `<span class="hole ${k}">Masked</span>`
            : `<img class="${k}" src="${src(k)}" width="${w}" height="${h}" alt="${alt}">`,
        )
        .join("");
    $("pairMasked").innerHTML = pair(which);
    $("pairFull").innerHTML = pair();
    $("maskName").textContent = name;
    $("maskLabel").innerHTML = `<span class="sw ${which}"></span>Utility of ${name}`;
    $("maskNote").textContent = D.maskNotes[which + when];
    $("maskValue").className = which;
    $("maskValue").textContent = signed(u[which], 1);
    $("maskBars").innerHTML = [
      ["v", "Vision"],
      ["t", "Touch"],
    ]
      .map(
        ([k, n]) =>
          `<div class="${k === which ? "" : "off"}"><span>${n}</span><i><b style="width:${(u[k] / 69.2) * 100}%;background:var(--${k})"></b></i><em>${u[k].toFixed(1)}</em></div>`,
      )
      .join("");
    press($("maskWhich"), (b) => b.dataset.k === which);
    press($("maskWhen"), (b) => b.dataset.k === when);
  }
  $("maskWhich").onclick = (e) => {
    if (e.target.dataset.k) {
      which = e.target.dataset.k;
      mask();
    }
  };
  $("maskWhen").onclick = (e) => {
    if (e.target.dataset.k) {
      when = e.target.dataset.k;
      mask();
    }
  };
  mask();

  /* Simulation and ablations */
  /* Pair the endpoints with their numbers, keeping the difference visible without hovering. */
  function compareScores(id, labels, rows, decimals = 2, customGain) {
    const header = `<div class="db labels"><span>Task</span><span class="bar-label">Success rate</span>
    <span>${labels[0]}</span><span>${labels[1]}</span><span>Δ pp</span></div>`;
    const items = rows
      .map(([name, a, b], i) => {
        const d = i === 0 ? decimals : 0;
        const gain = i === 0 && customGain ? customGain : signed(b - a, d);
        return `<div class="db ${i === 0 ? "mean" : ""}">
      <span>${name}</span><div class="track" aria-hidden="true">
      <i class="span-line" style="left:${Math.min(a, b)}%;width:${Math.abs(a - b)}%"></i>
      <i class="pt" style="left:${a}%"></i><i class="pt ours" style="left:${b}%"></i></div>
      <span>${a.toFixed(d)}%</span><b>${b.toFixed(d)}%</b><span class="delta${b < a ? " down" : ""}">${gain}</span></div>`;
      })
      .join("");
    const ticks = id === "manifeel" ? [0, 25, 50, 75, 100] : [0, 50, 100];
    const axis = `<div class="db axis"><span></span><div class="track">${ticks.map((n) => `<span style="left:${n}%">${n}%</span>`).join("")}</div></div>`;
    $(id).innerHTML = header + items + axis;
  }
  const M = D.manifeel;
  const byGain = [...M.rows].sort((a, b) => b[5] - b[4] - (a[5] - a[4]));
  compareScores(
    "manifeel",
    ["DP", "UViP"],
    [["Mean", ...M.mean.slice(3)], ...byGain.map((r) => [r[0], r[4], r[5]])],
    2,
    M.meanGain,
  );
  for (const [id, i] of [
    ["univtacDP", 1],
    ["univtacST", 3],
  ])
    compareScores(
      id,
      ["Base", "+ UViP"],
      D.univtac.map((r) => [r[0], r[i], r[i + 1]]),
      1,
    );
  compareScores("align", ["Shuffled", "Aligned"], D.align);

  const table = (head, rows, us) =>
    `<table><thead><tr>${head.map((h) => `<th scope="col">${h}</th>`).join("")}</tr></thead><tbody>${rows.map((r, i) => `<tr${us === i ? ' class="us"' : ""}>${r.map((c, j) => (j ? `<td>${c}</td>` : `<th scope="row">${c}</th>`)).join("")}</tr>`).join("")}</tbody></table>`;
  $("manifeelTable").innerHTML = table(
    ["Success rate, %", ...M.methods],
    [...M.rows, ["Mean", ...M.mean.map((m) => m.toFixed(2))]],
    M.rows.length,
  );
  $("taberoTable").innerHTML = table(
    ["Method", "Gentle<br>success", "Gentle<br>force", "Firm<br>success", "Firm<br>force"],
    D.tabero,
    2,
  );
  $("ablationTable").innerHTML = table(
    ["Success rate, %", "Neither", "Context FiLM", "Utility in query", "Utility in both"],
    D.ablation,
    D.ablation.length - 1,
  );

  /* Use two short tables on phones so success and force stay side by side. */
  $("taberoTable").insertAdjacentHTML(
    "afterend",
    `<div id="taberoMobile">${["Gentle", "Firm"]
      .map(
        (name, i) =>
          `<div><h5>${name}</h5>${table(
            ["Method", "Success", "Force"],
            D.tabero.map((r) => [r[0], r[1 + 2 * i], r[2 + 2 * i]]),
            2,
          )}</div>`,
      )
      .join("")}</div>`,
  );

  /* Grip force by third of the episode, both panels on one scale */
  $("force").innerHTML =
    D.force
      .map((f) => {
        const x = (i) => 44 + i * 104,
          y = (v) => 206 - (v / 40) * 180,
          pts = (a) => a.map((v, i) => `${x(i)},${y(v)}`).join(" ");
        const apart = Math.abs(f.uvip[2] - f.base[2]) > 4;
        const dots = (a, c) =>
          a
            .map(
              (v, i) =>
                `<circle cx="${x(i)}" cy="${y(v)}" r="5" fill="var(--${c})" stroke="#fff" stroke-width="2"/>`,
            )
            .join("");
        return `<figure>
  <figcaption><b>${f.name}</b><span>Mean ${f.mean}</span><span><strong>${f.delta}</strong> (${f.ci})</span></figcaption>
  <svg viewBox="0 0 327 240" role="img" aria-label="Grip force under ${f.name} by third of the episode. Field+FS ${f.base.join(", ")} N. With UViP ${f.uvip.join(", ")} N.">
  ${[0, 10, 20, 30, 40].map((v) => `<path d="M34 ${y(v)}H262" stroke="var(${v ? "--grid" : "--base"})"/><text x="28" y="${y(v) + 4}" text-anchor="end">${v}</text>`).join("")}
  ${["First", "Middle", "Final"].map((n, i) => `<text x="${x(i)}" y="228" text-anchor="middle">${n}</text>`).join("")}
  <polyline points="${pts(f.base)}" stroke="var(--base)"/><polyline points="${pts(f.uvip)}" stroke="var(--accent)"/>${dots(f.base, "base")}${dots(f.uvip, "accent")}
  <text class="end us" x="266" y="${y(f.uvip[2]) + (apart ? 5 : -4)}">${f.uvip[2].toFixed(1)} N</text><text class="end" x="266" y="${y(f.base[2]) + (apart ? 5 : 14)}">${f.base[2].toFixed(1)} N</text></svg></figure>`;
      })
      .join("") + `<p class="axis-name">Mean grip force (N) by third of the episode</p>`;

  $("forceTable").innerHTML = table(
    ["Instruction", "Policy", "First (N)", "Middle (N)", "Final (N)"],
    D.force.flatMap((f) => [
      [f.name, "Field+FS", ...f.base.map((v) => v.toFixed(2))],
      [f.name, "+ UViP", ...f.uvip.map((v) => v.toFixed(2))],
    ]),
  );

  $("copy").onclick = async (e) => {
    const b = e.currentTarget;
    try {
      await navigator.clipboard.writeText($("bib").textContent);
      b.textContent = "Copied";
    } catch {
      getSelection().selectAllChildren($("bib"));
      b.textContent = "Selected";
    }
    setTimeout(() => {
      b.textContent = "Copy";
    }, 1600);
  };
  spy();
}
