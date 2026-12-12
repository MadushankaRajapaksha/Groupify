if (typeof importScripts === "function") importScripts("rules.js"); // improt function form rules.js

const api = globalThis.browser ?? globalThis.chrome; //definded apis firefox and chrome browsers and self pick which browsers and make api

// localstorage helper
const DEFAULTS = { autoGroup: true, rules: [] };

/**
 *
 * getState data from local storage nad return
 */
async function getState() {
  return await api.storage.local.get(DEFAULTS);
}
/**
 * set data to localstorage
 */
async function setState(data) {
  await api.storage.local.set(data);
}

//---------------set test rules data----------------
api.runtime.onInstalled.addListener(async () => {
  const { rules } = await getState();
  if (rules.length) return; //already have rule data skip this
  await setState({
    rules: [
      {
        id: "rule1",
        name: "code",
        color: "blue",
        domains: ["github.com", "hackclub.com"],
      },
      { id: "rule2", name: "watch", color: "red", domains: ["youtube.com"] },
    ],
  });
});

api.runtime.onMessage.addListener((msg, sender, senderResponse) => {
  handleMsg(msg).then(senderResponse);
  return true;
});

async function handleMsg(msg) {
  if (msg.type === "groupAll") return await groupAll()
  if (msg.type === "ungroupAll") return await ungroupAll()
  return { message: "unkonw Action" };
}

/**
 * Group all tabs relvent rules 
 */
async function groupAll() {
  const { rules } = await getState();
  const tabs = await api.tabs.query({});

  const buckets = new Map();

  for (const tab of tabs) {
    if (tab.pinned) continue; //skip pinned tabs
    const active  = rules.filter(r => r.enabled !== false) //filter eneabled rules only
    const rule = matchRule(tab.url, active);
    if (!rule) continue; //skip tab its not have in rules

    // store tab groupes, in map
    const key = tab.windowId + "|" + rule.id; // unique key for grouping
    if (!buckets.has(key)) buckets.set(key, { windowId: tab.windowId, rule, ids: [] }); //if already diidnt have tab groupe  create new one
    buckets.get(key).ids.push(tab.id); //add tab ids to group data

  } 

    //  proces each bucket/groupe data and make tab groupes
  let count =0
  for (const {windowId,rule,ids} of buckets.values()){
    // if exsisting tabgroup find, move tab into that group  
    const exsisting = await api.tabGroups.query({windowId,title: rule.name})
    const found = exsisting.find(g=> g.color === rule.color)
    if(found){
        await api.tabs.group({tabIds:ids,groupId:found.id})
    }else{ 
        //if dont have already creatd tab groupe create new tab groupe 
        const groupId = await api.tabs.group({tabIds:ids})
        await api.tabGroups.update(groupId,{title:rule.name, color: rule.color}) //tab groupe named and add color
    }
    count += ids.length; //count tabs count in groupe
  }
  return {message:`Grouped ${count} tabs into ${buckets.size} groupes`}
}


/**
 * 
ungroupe all grouped tabs
 */
async function ungroupAll(){
    const tabs = await api.tabs.query({});
    const ids = tabs.filter(t=> t.groupId !== -1).map(t => t.id) //get only grouped tabs 
    if (ids.length) await api.tabs.ungroup(ids) 
    return {message:`Ungrouped ${ids.length} tabs`}
}

// --- autogroupe 


let chain = Promise.resolve()

/**
 * Auto Groupe tabs  with rule 
 */
async function autoGroupeTab(tab){
  const { autoGroup = true, rules = [] } = await api.storage.local.get({
    autoGroup: true,
    rules: [],
  });
  if (!autoGroup || !tab.url) return; //when auto groupe off and

  const active = rules.filter((r) => r.enabled !== false); //filter eneabled rules only

  const rule = matchRule(tab.url, active);
  if (!rule) return; //skip tab is not in rule

  const groups = await api.tabGroups.query({
    windowId: tab.windowId,
    title: rule.name,
  });

  if (groups.length) {
    if (tab.groupId !== groups[0].id) {
      await api.tabs.group({ tabIds: [tab.id], groupId: groups[0].id });
    }
  } else {
    const id = await api.tabs.group({
      tabIds: [tab.id],
      createProperties: { windowId: tab.windowId },
    });

    await api.tabGroups.update(id, { title: rule.name, color: rule.color });
  }
}

/**
 * Auto Groupe when user create new tab
 */
api.tabs.onUpdated.addListener((tabId,info,tab)=>{
  if(info.url || info.status === "complete"){
    chain = chain.then(() => autoGroupeTab(tab)).catch(console.error); //promise chain to sequential execution
  }
})



