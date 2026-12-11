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
 * move rule potions/piority
 
 */
async function move(i,dir){
  const j  = i + dir
  if ( j<0 || j >= rules.length) return //invald rule 
  [rules[i], rules[j]] = [rules[j],rules[i]] 
  await save()
  render() //refesh ui

}

/**
 * render rule list in ui
 */
function render() {
  const list = $("list");
  list.innerHTML = ""; //clear list

  rules.forEach((r,i)=>{
    const li = document.createElement("li")
    li.textContent = `${r.name} (${r.color} : ${r.domains.join(", ")})`;

    //helper function create buttons 
    const mk = (label,fn) =>{
      const b = document.createElement("button")
      b.textContent = label
      b.onclick = fn
      return b
    }

    // list button following rule
    li.append(
      mk("up",()=>move(i,-1)),
      mk("down",()=> move(i,1)),
      mk("edit",()=> editRule(r)),
      mk("delete",()=> deleteRule(r))
    )

    list.append(li)
  })
}

/**
 * Edit Groupe / Rule
 */

function editRule(r) {
  editingRuleId = r.id;
  // fill form with editing rule data
  $("domains").value = r.domains.join(", ");
  $("groupName").value = r.name;s
  $("color").value = r.color;
  $("saveBtn").textContent = "Save Changes";
  $("cancelBtn").hidden = false;
}

/**
 * Delete rule
 */
function deleteRule(r){
    rules = rules.filter(x=> x.id !== r.id)
    save()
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
