// Naye design ke extra parts. Sab data matches-data.js se aata hai.
document.addEventListener("DOMContentLoaded", () => {
  const $ = id => document.getElementById(id);
  const color = name => name === "Kings" ? "k" : "r";
  const short = d => new Date(d + "T00:00:00").toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
  const verdict = m => { const r = matchResult(m); return r.isTie ? "Match tie" : `${r.winner} jeete`; };
  const latest = MATCHES[0];

  $("lastResult").innerHTML = `<p>Pichhla match, ${short(latest.date)}</p><strong>${verdict(latest)}</strong>
    <p>${Object.entries(latest.scores).map(e => e.join(" ")).join("  |  ")}</p>`;

  // season race: har row ke peeche bar
  ["seasonBattingBody", "seasonBowlingBody"].forEach(id => {
    const rows = [...$(id).rows];
    const max = Number(rows[0]?.cells[1]?.textContent) || 1;
    rows.forEach(r => r.style.setProperty("--w", `${(Number(r.cells[1]?.textContent) || 0) / max * 100}%`));
  });

  // squad card par team ka rang
  document.querySelectorAll(".player-card").forEach(card => {
    const name = card.querySelector(".player-name").textContent;
    const team = TEAMS.find(t => t.members.includes(name));
    if (team) card.classList.add(color(team.name));
  });
  document.querySelectorAll(".team-card").forEach(c => c.classList.add(color(c.querySelector("h3").textContent)));

  const more = $("moreRecords");
  more.addEventListener("click", () => { $("recordsList").classList.add("all"); more.hidden = true; });
  $("recordsSelect").addEventListener("change", () => more.click());

  // ---------- gully tunnel ----------
  const list = MATCHES.filter(m => m.scores).slice(0, 7).reverse();
  const section = $("journey"), cv = $("gully"), ctx = cv.getContext("2d");
  $("timeline").innerHTML = list.map(m => `<span>${short(m.date)}</span>`).join("");
  $("cards").innerHTML = list.map(m => `<div class="card"><p>${short(m.date)}, ${verdict(m)}</p>
    ${Object.entries(m.scores).map(([n, r]) => `<div class="row ${color(n)}"><span>${n}</span><b>${r}</b></div>`).join("")}</div>`).join("");
  const cards = [...$("cards").children], marks = [...$("timeline").children];
  let W, H, queued = false;

  function quad(points, fill){
    ctx.fillStyle = fill;
    ctx.beginPath();
    points.forEach((p, i) => i ? ctx.lineTo(...p) : ctx.moveTo(...p));
    ctx.closePath();
    ctx.fill();
  }

  function draw(){
    queued = false;
    const box = section.getBoundingClientRect();
    if (box.bottom < 0 || box.top > innerHeight) return;
    const progress = Math.min(1, Math.max(0, -box.top / (box.height - innerHeight)));
    const pos = progress * (list.length - 1);
    const pt = (u, v, z) => [W / 2 + u * W * .62 / z, H / 2 + v * H * .62 / z];
    const sky = ctx.createLinearGradient(0, 0, 0, H / 2);
    sky.addColorStop(0, "#2b1838"); sky.addColorStop(1, "#f6a14c");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    const move = pos * 4, off = move % 1, base = Math.floor(move);
    for (let i = 24; i >= 0; i--){
      const z1 = Math.max(.35, i - off + .35), z2 = i + 1 - off + .35;
      const shade = Math.max(.2, 1 - i / 26), n = i + base, odd = n % 2;
      const rgb = (r, g, b) => `rgb(${r * shade | 0},${g * shade | 0},${b * shade | 0})`;
      quad([pt(-1,1,z1), pt(1,1,z1), pt(1,1,z2), pt(-1,1,z2)], odd ? rgb(196,150,98) : rgb(184,138,88));
      quad([pt(-.28,1,z1), pt(.28,1,z1), pt(.28,1,z2), pt(-.28,1,z2)], rgb(230,194,132));
      for (const s of [-1, 1]){
        quad([pt(s,-.55,z1), pt(s,1,z1), pt(s,1,z2), pt(s,-.55,z2)], rgb(70,30,24));
        for (let row = 0; row < 8; row++){
          const v = -.55 + row * .194, shift = (row % 2) * .25;
          for (let h = 0; h < 2; h++){
            const a = z1 + (z2 - z1) * (h / 2 + shift), b = Math.min(z2, a + (z2 - z1) * .46);
            quad([pt(s,v+.015,a), pt(s,v+.18,a), pt(s,v+.18,b), pt(s,v+.015,b)], rgb(178 + ((row + h + n) % 3) * 18, 80, 52));
          }
        }
        // har chauthe hisse par ghar ki roshan khidki
        if (n % 4 === (s < 0 ? 0 : 2)){
          quad([pt(s,-.2,z1), pt(s,.3,z1), pt(s,.3,z2), pt(s,-.2,z2)], "#271208");
          quad([pt(s,-.16,z1*1.02), pt(s,.26,z1*1.02), pt(s,.26,z2*.98), pt(s,-.16,z2*.98)], `rgba(255,214,120,${shade})`);
        }
      }
      if (odd){
        ctx.fillStyle = "#ffe29a";
        for (const u of [-.75, -.25, .25, .75]){
          const q = pt(u, -.55 + .08 * (1 - u * u), z1);
          ctx.beginPath(); ctx.arc(q[0], q[1], Math.min(9, 7 / z1), 0, 7); ctx.fill();
        }
      }
    }
    cards.forEach((c, i) => {
      const d = i - pos;
      const scale = d >= 0 ? 1 / (1 + d * 1.6) : 1 - d * 1.4;
      const opacity = d >= 0 ? Math.max(0, 1 - d * .9) : Math.max(0, 1 + d * 2.2);
      c.style.transform = `translate(-50%,-50%) scale(${scale})`;
      c.style.opacity = opacity;
      c.style.zIndex = 100 - Math.round(Math.abs(d) * 10);
      c.style.visibility = opacity ? "visible" : "hidden";
    });
    marks.forEach((m, i) => m.classList.toggle("on", i === Math.round(pos)));
  }

  const queue = () => { if (!queued){ queued = true; requestAnimationFrame(draw); } };
  function size(){
    const d = Math.min(devicePixelRatio || 1, 2);
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = W * d; cv.height = H * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    queue();
  }
  addEventListener("scroll", queue, { passive: true });
  addEventListener("resize", size);
  size();
});
