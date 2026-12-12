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

let rules = [];
let editingRuleId = null;

/**
 *  helper function get elemnt by className ,
 *  This will help to selct elemts don not repeat document.qureyselctor(blblbllblblb)
 */
const $ = (className) => document.querySelector(`.${className}`);

//set color selector to options
COLORS.forEach((c) => $("color").add(new Option(c, c)));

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
}

//helper function create buttons
const button = (label, fn) => {
  const b = document.createElement("button");
  b.textContent = label;
  b.onclick = fn;
  return b;
};

/**
 * render rule list in ui
 */
function render() {
  const list = $("list");
  list.innerHTML = ""; //clear list

  rules.forEach((r, i) => {
    const li = document.createElement("li");
    // li.textContent = `${r.name} (${r.color} : ${r.domains.join(", ")})`;

    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = r.enabled !== false;
    cb.onchange = async () => {
      r.enabled = cb.checked;
      await save();
    };

    li.append(cb, `${r.name} (${r.color} : ${r.domains.join(", ")})`);

    // list button following rule
    li.append(
      button("up", () => move(i, -1)),
      button("down", () => move(i, 1)),
      button("edit", () => editRule(r)),
      button("delete", () => deleteRule(r))
    );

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
  $("color").value = r.color;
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
}

/**
 * resett for helper
 */

function resetForm() {
  editingRuleId = null;
  $("form").reset();
  $("saveBtn").textContent = "Add rule";
  $("cancelBtn").hidden = true;
  $("error").textContent = "";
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
  const color = $("color").value;

  if (!domains.length) return sendError("Add least one domain");
  if (!name) return sendError("Group should have a name!");
  if (!COLORS.includes(color))
    return sendError("pick valid color from this list");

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
  // sendError()
  render();
}

PRESETS.forEach((p) =>
  $("presets").append(button(`add ${p.label}`, () => addPresets(p)))
); //map presets in UI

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

$("importFile").onclick = async e =>{
  try{
    const file = e.target.files[0]
    if(!file) return

    const imported = validateImport(JSON.parse(await file.text()))
    rules = imported
    await save()
    render()

  }catch (err){
    sendError(`Imported ${imported.length} rules.`);
  }finally{
    e.target.value = "";
   
  }
}

//ui error show helper
function sendError(err) {
  $("error").textContent = err;
}

load();
