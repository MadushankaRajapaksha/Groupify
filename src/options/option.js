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
async function save(){
    return api.storage.local.set({rules})

}

/**
 * render rule list in ui
 */
function render() {
  const list = $("list");
  list.innerHTML = ""; //clear list

  // listin ui rules and ad each rule iteme edit and delete button
  for (const r of rules) {
    const li = document.createElement("li");
    li.textContent = `${r.name} (${r.color} : ${r.domains.join(", ")})`;

    const edit = document.createElement("button");
    edit.textContent = "Edit";
    edit.onclick = () => editRule(r);

    const del = document.createElement("button");
    del.textContent = "Delete";
    del.onclick = () => deleteRule(r);
    
    li.append(edit, del);
    list.append(li);
  }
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
async function deleteRule(r){
    rules = rules.filter(x=> x.id !== r.id)
    await save()
    render()
}


/**
 * resett for helper
 */

function resetForm(){
    editingRuleId = null;
    $("form").reset();
    $("saveBtn").textContent = "Add rule";
    $("cancelBtn").hidden = true;
    $("error").textContent = "";

}

// handle edit cancel
$("cancelBtn").onclick = () => resetForm()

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
  await save()
  resetForm() 
  render()

};

//ui error show helper
function sendError(err) {
  $("error").textContent = err;
}

load();
