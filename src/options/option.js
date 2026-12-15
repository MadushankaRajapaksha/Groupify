const api = globalThis.browser ?? globalThis.chrome; //definded apis firefox and chrome browsers and self pick which browsers and make api

const COLORS = [
  "grey",
  "red",
  "blue",
  "green",
  "yellow",
  "pink",
  "purple",
  "cyan",
  "orange",
]; //crome groups colors
const COLOR_HEX = {
  grey: "#6b7280",
  red: "#ef4444",
  blue: "#3b82f6",
  green: "#22c55e",
  yellow: "#eab308",
  pink: "#ec4899",
  purple: "#a855f7",
  cyan: "#06b6d4",
  orange: "#f97316",
};
// SVG string → DOM node (Firefox CSP safe)
const toSVGNode = (svgString) => {
  if (!svgString || !svgString.trim()) return null;

  const doc = new DOMParser().parseFromString(svgString, "image/svg+xml");

  // parse error check — "Document is empty" wage errors catch karanna
  if (doc.querySelector("parsererror")) return null;

  return doc.documentElement;
};

// UI colors selctor
let selectedColor = "blue";

const colorCircles = document.querySelectorAll(".circle");
colorCircles.forEach((circle) => {
  circle.addEventListener("click", () => {
    colorCircles.forEach((c) => c.classList.remove("selected")); //remove alredy selcted effect
    circle.classList.add("selected");
    selectedColor = circle.dataset.color;
  });
});

let rules = [];
let editingRuleId = null;

/**
 *  helper function get elemnt by className ,
 *  This will help to selct elemts don not repeat document.qureyselctor(blblbllblblb)
 */
const $ = (className) => document.querySelector(`.${className}`);

//set color selector to options
// COLORS.forEach((c) => $("color").add(new Option(c, c)));

/**
 * Load data from local storage
 */
async function load() {
  const data = await api.storage.local.get({ rules: [] });
  rules = data.rules;
  render();
}

/**
 * save ata in local storage
 */
async function save() {
  return api.storage.local.set({ rules });
}
/**
find  domain list overlaps with exsisting rule
 */
function findOverlaps(domains, ignoreId) {
  const hits = [];
  for (const r of rules) {
    if (r.id === ignoreId) continue;
    for (const d of domains) {
      if (
        r.domains.some(
          (x) => d === x || d.endsWith("." + x) || x.endsWith("." + d)
        )
      ) {
        hits.push(`${d} overlaps with "${r.name}"`);
      }
    }
  }
  return hits;
}

/** 
 * move rule potions/piority
 
 */
async function move(i, dir) {
  const j = i + dir;
  if (j < 0 || j >= rules.length) return; //invald rule
  [rules[i], rules[j]] = [rules[j], rules[i]];
  await save();
  render(); //refesh ui
  sendMsg("success", `Rule order updated.`);
}

//helper function create buttons
const button = (label, fn) => {
  const b = document.createElement("button");
  const node = toSVGNode(label);
  if (node) b.appendChild(node);
  // b.innerHTML = `${label}`;
  b.onclick = fn;
  return b;
};

// icon helper
const ICONS = {
  up: `<path d="m18 15-6-6-6 6"/>`,
  down: `<path d="m6 9 6 6 6-6"/>`,
  edit: `<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/>`,
  trash: `<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/>`,
  check: `<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>`,
  alert: `<circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/>`,
};
const svg = (icon, size = 16) => `
  <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"
       viewBox="0 0 24 24" fill="none" stroke="currentColor"
       stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    ${ICONS[icon]}
  </svg>`;

/**
 * render rule list in ui
 */
function render() {
  const list = $("list");
  // list.innerHTML = ""; // clear list
  list.replaceChildren();

  rules.forEach((r, i) => {
    const li = document.createElement("li");
    li.className = "rule-item" + (r.enabled === false ? " disabled" : "");

    const left = document.createElement("div");
    left.className = "rule-left";

    // toggle switch
    const label = document.createElement("label");
    label.className = "toggle";

    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = r.enabled !== false;
    cb.onchange = async () => {
      r.enabled = cb.checked;
      li.classList.toggle("disabled", !cb.checked);
      await save();
      sendMsg("success", `"${r.name}" ${cb.checked ? "enabled" : "disabled"}.`);
    };

    const track = document.createElement("span");
    track.className = "track";
    label.append(cb, track);

    // color dot
    const colorDot = document.createElement("div");
    colorDot.className = "color-dot";
    colorDot.style.background = COLOR_HEX[r.color] || "#94a3b8";

    const info = document.createElement("div");
    info.className = "rule-info";

    const name = document.createElement("p");
    name.className = "rule-name";
    name.textContent = r.name;

    const domains = document.createElement("p");
    domains.className = "rule-domains";
    domains.textContent = r.domains.join(", ");

    info.append(name, domains);
    left.append(label, colorDot, info);

    const actions = document.createElement("div");
    actions.className = "rule-actions";
    actions.append(
      button(svg("up"), () => move(i, -1)),
      button(svg("down"), () => move(i, 1)),
      button(svg("edit"), () => editRule(r)),
      button(svg("trash"), () => deleteRule(r))
    );

    li.append(left, actions);
    list.append(li);
  });
}

/**
 * Edit Groupe / Rule
 */

function editRule(r) {
  editingRuleId = r.id;
  // fill form with editing rule data
  $("domains").value = r.domains.join(", ");
  $("groupName").value = r.name;

  colorCircles.forEach((c) => c.classList.remove("selected"));
  const match = document.querySelector(`.circle[data-color="${r.color}"]`);
  if (match) {
    match.classList.add("selected");
    selectedColor = r.color;
  }

  $("saveBtn").textContent = "Save Changes";

  $("cancelBtn").hidden = false;
}

/**
 * Delete rule
 */
function deleteRule(r) {
  rules = rules.filter((x) => x.id !== r.id);
  save();
  render();
  sendMsg("success", `Rule "${r.name}" deleted.`);
}

/**
 * resett for helper
 */

function resetForm() {
  editingRuleId = null;
  $("form").reset();
  $("saveBtn").textContent = "Add rule";
  $("cancelBtn").hidden = true;
  

  // colorreset
  selectedColor = "blue";
  colorCircles.forEach((c) => c.classList.remove("selected"));
  document
    .querySelector('.circle[data-color="blue"]')
    ?.classList.add("selected");
}

// handle edit cancel
$("cancelBtn").onclick = () => resetForm();

// handle save rule
$("form").onsubmit = async (e) => {
  e.preventDefault();

  const domains = $("domains")
    .value.split(",")
    .map(normalizeDomain)
    .filter(Boolean);
  const name = $("groupName").value.trim();
  const color = selectedColor;

  if (!domains.length) return sendMsg("error","Add least one domain");
  if (!name) return sendMsg("error", "Group should have a name!");
  if (!COLORS.includes(color))
    return sendMsg("error", "pick valid color from this list");

  // handle edit rule
  if (editingRuleId) {
    rules = rules.map((r) =>
      r.id === editingRuleId ? { ...r, domains, name, color } : r
    );
  } else {
    //add new rule
    rules.push({ id: crypto.randomUUID(), domains, name, color });
  }
  await save();
  resetForm();
  render();
  sendMsg(
    "success",
    `Rule "${name}" saved. Matching tabs will group automatically.`
  );
};
/**
 *
 * add preset rule
 */

async function addPresets(p) {
  const exsisting = rules.find((r) => r.name === p.name);
  if (exsisting) {
    exsisting.domains = [...new Set([...exsisting.domains, ...p.domains])];
  } else {
    rules.push({
      id: crypto.randomUUID(),
      enabled: true,
      name: p.name,
      color: p.color,
      domains: [...p.domains],
    });
  }
  await save();
  render();
  sendMsg("success", `Preset "${p.name}" added.`);
}
PRESETS.forEach((p) => {
  const btn = button("", () => addPresets(p));

  btn.appendChild(
    toSVGNode(`
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"
         viewBox="0 0 160 160" fill="none">
      <g stroke="#0f172a" stroke-width="8" stroke-linecap="butt">
        <path d="M20 42 H140"/><path d="M20 80 H140"/><path d="M20 118 H140"/>
      </g>
      <g fill="#0f172a" stroke-width="8">
        <circle cx="112" cy="42" r="21"/>
        <circle cx="80" cy="80" r="21"/>
        <circle cx="49" cy="118" r="21"/>
      </g>
      <g fill="#FFFFFF">
        <circle cx="112" cy="42" r="7"/>
        <circle cx="80" cy="80" r="7"/>
        <circle cx="49" cy="118" r="7"/>
      </g>
    </svg>
  `)
  );

  const span = document.createElement("span");
  span.textContent = p.label;  
  btn.appendChild(span);

  $("presets").append(btn);
});

// test url handle
$("testUrl").oninput = () => {
  const active = rules.filter((r) => r.enabled !== false);
  const rule = matchRule($("testUrl").value, active); // adapt to your signature
  $("testResult").textContent = rule
    ? `Matches "${rule.name}" (${rule.color})`
    : "No rule matches. This tab would be left alone.";
};

// handle export rules
$("exprtBtn").onclick = () => {
  const blob = new Blob([JSON.stringify(rules, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");

  a.href = url;
  a.download = "groupify-rules.json";
  a.click();
  URL.revokeObjectURL(url);
  sendMsg("success", `Exported ${rules.length} rules.`);
};

/**
 *
 * validate Improt json structure
 */

function validateImport(data) {
  if (!Array.isArray(data)) throw new Error("Invalid Rule File");
  return data.map((r, i) => {
    if (!r || typeof r.name !== "string" || !r.name.trim())
      throw new Error(`Rule ${i + 1} : missing name `);
    if (!COLORS.includes(r.color))
      throw new Error(`Rule ${i + 1} : Invalid Color`);
    if (!Array.isArray(r.domains))
      throw new Error(`Rule ${i + 1} : Domain names Invalid`);

    const domains = r.domains
      .map((d) => normalizeDomain(String(d)))
      .filter(Boolean);
    if (!domains.length) throw new Error(`Rule ${i + 1} : no valid domans`);

    return {
      id: crypto.randomUUID(),
      enabled: r.enabled !== false,
      name: r.name.trim(),
      color: r.color,
      domains,
    };
  });
}
/**
 *
 *  import rules handler
 */

$("importFile").onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  // $("file-label").textContent = file.name;
  try {
    const imported = validateImport(JSON.parse(await file.text()));
    rules = imported;
    await save();
    render();
    sendMsg("success", "Rules imported successfully!");
  } catch (err) {
    sendMsg("error", `Import failed: ${err.message}`);
  } finally {
    e.target.value = "";
  }
};

// //ui error show helper
// function sendError(err) {
//   $("error").textContent = err;
// }

function sendMsg(type = "success", Msg) {
  const box = $("msgContainer");
  const icon = $("icon");
  const text = $("msg");

  box.classList.remove("success", "error");
  icon.replaceChildren(toSVGNode(svg(type === "error" ? "alert" : "check")));
  text.textContent = Msg;
  box.classList.add(type);
  box.hidden = false;
  window.scrollTo({ top: 0, behavior: "smooth" });

}

load();
