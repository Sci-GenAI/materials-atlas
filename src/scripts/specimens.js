const tau = Math.PI * 2;
const colors = { Sr: "#e79c78", Ti: "#86d8d4", O: "#f2e4bd", C: "#9ed6bd", H: "#eff2db", Li: "#9fd8ed", N: "#9eadde", F: "#ceaddf" };
const atom = (x, y, z, kind, r) => ({ x, y, z, kind, r });

function crystal() {
  const atoms = [];
  const edges = [];
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) atoms.push(atom(x, y, z, "Sr", .147));
  for (let i = 0; i < 8; i++) for (const axis of [1, 2, 4]) if (i < (i ^ axis)) edges.push([i, i ^ axis, true]);
  atoms.push(atom(0, 0, 0, "Ti", .244));
  for (const sign of [-1, 1]) for (const axis of [0, 1, 2]) {
    const p = [0, 0, 0];
    p[axis] = sign;
    atoms.push(atom(...p, "O", .122));
    edges.push([8, atoms.length - 1, false]);
  }
  return { atoms, edges, scale: .24 };
}

function polymer() {
  const atoms = [];
  const edges = [];
  for (let i = 0; i < 15; i++) {
    const t = i * .76;
    atoms.push(atom((i - 7) * .25, .64 * Math.cos(t), .66 * Math.sin(t), i % 4 === 0 ? "O" : "C", .13));
    if (i) edges.push([i - 1, i]);
  }
  for (let i = 1; i < 14; i += 2) {
    const a = atoms[i];
    edges.push([i, atoms.length]);
    atoms.push(atom(a.x + .08, a.y * 1.46, a.z * 1.46, "H", .078));
  }
  return { atoms, edges, scale: .35, tilt: .41 };
}

function electrolyte() {
  const atoms = [atom(0, 0, 0, "Li", .245)];
  const edges = [];
  const points = [[.83, .83, .83], [.83, -.83, -.83], [-.83, .83, -.83], [-.83, -.83, .83]];
  for (const [x, y, z] of points) {
    let i = atoms.length;
    atoms.push(atom(x * .59, y * .59, z * .59, "O", .15));
    atoms.push(atom(x, y, z, "C", .145));
    atoms.push(atom(x + .29, y - .12, z + .08, "F", .1));
    atoms.push(atom(x - .22, y + .06, z - .17, "N", .1));
    edges.push([0, i, true], [i, i + 1], [i + 1, i + 2], [i + 1, i + 3]);
  }
  return { atoms, edges, scale: .36 };
}

function evaluate() {
  const { atoms, edges } = crystal();
  return { atoms: atoms.map((a, i) => ({ ...a, z: a.z + (i % 3 === 0 ? .18 : -.02), kind: i > 7 ? "F" : "N" })), edges, scale: .24 };
}

const models = { crystal: crystal(), polymer: polymer(), electrolyte: electrolyte(), evaluate: evaluate() };

function rgba(hex, opacity) {
  const color = parseInt(hex.slice(1), 16);
  return "rgba(" + ((color >> 16) & 255) + "," + ((color >> 8) & 255) + "," + (color & 255) + "," + opacity + ")";
}

function paintGuide(ctx, width, height, accent) {
  const inset = Math.min(width, height) * .11;
  ctx.lineWidth = 1;
  ctx.strokeStyle = rgba(accent, .29);
  const x0 = inset, x1 = width - inset, y0 = inset, y1 = height - inset;
  for (const [x, y, sx, sy] of [[x0,y0,1,1],[x1,y0,-1,1],[x0,y1,1,-1],[x1,y1,-1,-1]]) {
    ctx.beginPath();
    ctx.moveTo(x, y + sy * 12);
    ctx.lineTo(x, y);
    ctx.lineTo(x + sx * 12, y);
    ctx.stroke();
  }
  ctx.strokeStyle = rgba(accent, .15);
  ctx.beginPath();
  ctx.arc(width / 2, height / 2, Math.min(width, height) * .43, 0, tau);
  ctx.stroke();
  ctx.strokeStyle = rgba(accent, .07);
  ctx.beginPath();
  ctx.arc(width / 2, height / 2, Math.min(width, height) * .36, 0, tau);
  ctx.stroke();
}

function paintWorkflow(ctx, width, height, accent, phase) {
  const r = Math.min(width, height) * .29;
  const pts = [[-.78,-.41,"PLAN"],[.78,-.41,"COMPUTE"],[.78,.41,"AUDIT"],[-.78,.41,"REVISE"]]
    .map(([x,y,label]) => [width / 2 + x*r*1.52,height / 2 + y*r*1.5,label]);
  const active = Math.floor(phase * 1.85) % 4;
  for (let i = 0; i < pts.length; i++) {
    const [x, y] = pts[i], [xx, yy] = pts[(i + 1) % 4];
    ctx.strokeStyle = rgba(accent, i === active ? .77 : .26);
    ctx.setLineDash([3, 6]);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(xx, yy); ctx.stroke();
    ctx.setLineDash([]);
  }
  for (let i = 0; i < pts.length; i++) {
    const [x, y, label] = pts[i], halfWidth = r * .47;
    ctx.beginPath();
    ctx.roundRect(x - halfWidth, y - 15, halfWidth * 2, 30, 4);
    ctx.fillStyle = i === active ? "#433c2b" : "#1a2220"; ctx.fill();
    ctx.strokeStyle = rgba(accent, i === active ? .95 : .6); ctx.stroke();
    ctx.fillStyle = accent;
    ctx.font = "500 " + Math.max(8, Math.min(12, halfWidth * .35)) + "px monospace";
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(label, x, y + .5);
  }
}

export function mountSpecimen(canvas, { scene = "crystal", accent = "#91b8ac", rotating = true, interactive = false } = {}) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return { setScene() {}, setPlaying() {}, setActive() {} };
  let frame = 0, visible = true, active = true, last = 0, angleX = -.34, angleY = .52, running = rotating, phase = 0, point;
  let w = 0, h = 0, ratio = 1;
  const perspective = 6.7;

  function render() {
    if (!w || !h) return;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, w, h);
    paintGuide(ctx, w, h, accent);
    if (scene === "agents") return paintWorkflow(ctx, w, h, accent, phase);
    const model = models[scene] ?? models.crystal;
    const tilt = angleX + (model.tilt ?? 0);
    const cosY = Math.cos(angleY), sinY = Math.sin(angleY), cosX = Math.cos(tilt), sinX = Math.sin(tilt);
    const size = Math.min(w, h) * model.scale;
    const points = model.atoms.map((a) => {
      const x = a.x * cosY + a.z * sinY;
      const z = a.z * cosY - a.x * sinY;
      const yy = a.y * cosX - z * sinX;
      const zz = a.y * sinX + z * cosX;
      const depth = perspective / (perspective - zz);
      return { ...a, x: w * .5 + x * depth * size, y: h * .5 + yy * depth * size, z: zz, radius: a.r * size * depth };
    });
    const paint = [
      ...model.edges.map(([i, j, ghost]) => ({ a: points[i], b: points[j], ghost, depth: (points[i].z + points[j].z) / 2 })),
      ...points.map((a) => ({ a, depth: a.z + .045 })),
    ].sort((a, b) => a.depth - b.depth);
    for (const { a, b, ghost } of paint) {
      if (b) {
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
        ctx.lineCap = "round";
        ctx.lineWidth = ghost ? 1.1 : Math.max(1.4, size * .025);
        if (ghost) {
          ctx.strokeStyle = rgba(accent, .35);
          ctx.setLineDash([3, 5]);
        } else {
          const gradient = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
          gradient.addColorStop(0, rgba(colors[a.kind], .63));
          gradient.addColorStop(1, rgba(colors[b.kind], .6));
          ctx.strokeStyle = gradient;
        }
        ctx.stroke();
        if (ghost) ctx.setLineDash([]);
      } else {
        const c = colors[a.kind], r = a.radius;
        const light = ctx.createRadialGradient(a.x - .31*r, a.y - .43*r, .035*r, a.x, a.y, r * 1.02);
        light.addColorStop(0, "#fffae9");
        light.addColorStop(.30, c);
        light.addColorStop(.75, c);
        light.addColorStop(1, "#263634");
        ctx.beginPath(); ctx.arc(a.x, a.y, r, 0, tau);
        ctx.fillStyle = light; ctx.fill();
        ctx.strokeStyle = rgba(c, .48); ctx.lineWidth = .72; ctx.stroke();
      }
    }
  }

  function refresh() {
    const bounds = canvas.getBoundingClientRect();
    w = bounds.width; h = bounds.height;
    if (!w || !h) return;
    ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio);
    render();
  }

  function tick(now) {
    frame = 0;
    if (!(visible && active && running)) return;
    const step = Math.min(.05, (now - (last || now)) / 1000);
    last = now;
    if (!point) { angleY += step * .32; phase += step; }
    render();
    frame = requestAnimationFrame(tick);
  }
  function wake() {
    if (!frame && visible && active && running) { last = 0; frame = requestAnimationFrame(tick); }
  }

  new ResizeObserver(refresh).observe(canvas);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; wake(); }).observe(canvas);
  if (interactive) {
    canvas.addEventListener("pointerdown", (e) => {
      if (!e.isPrimary || e.button !== 0) return;
      point = { x: e.clientX, y: e.clientY };
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener("pointermove", (e) => {
      if (!point || !e.isPrimary) return;
      angleY += (e.clientX - point.x) * .009;
      angleX = Math.max(-1.5, Math.min(1.5, angleX + (e.clientY - point.y) * .009));
      point = { x: e.clientX, y: e.clientY };
      render();
    });
    for (const end of ["pointerup", "pointercancel", "lostpointercapture"]) canvas.addEventListener(end, () => { point = null; });
  }
  refresh(); wake();
  return {
    setScene(value, color) { scene = value; accent = color; phase = 0; angleX = -.34; angleY = .52; render(); },
    setActive(value) { active = value; if (value) refresh(); wake(); },
    setPlaying(value) { running = value; wake(); },
  };
}
