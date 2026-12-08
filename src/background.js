if (typeof importScripts === "function") importScripts("rules.js") // improt function form rules.js

const api = globalThis.browser ?? globalThis.chrome; //definded apis firefox and chrome browsers and self pick which browsers and make api


api.runtime.onMessage.addListener((msg,sender,senderResponse)=>{
    handleMsg(msg).then(senderResponse)
    return true
    
})

async function handleMsg(msg){
    const tabs = await api.tabs.query({currentWindow:true});

    // handle msg with type 
    if (msg.type === "groupAll"){
        const ids  = tabs.map(t=> t.id) // list with all tabs id
         // if dont have any tabs
         if (!ids.length) return { message: "No tabs found" };
         const groupId = await api.tabs.group({tabIds:ids})
         await api.tabGroup.update(groupId,{title:"test",color:"blue"})
         return { message : `grouped ${ids.length} tabs`};


    }
    if (msg.type === "ungroupAll"){
        const ids = tabs.filter(t=> t.groupId !== -1).map(t => t.id)
        // is only tab has grouped ungroup all tabs 
        if (ids.length) await api.tabs.ungroup(ids);
        return {message:`unGrouped ${ids.length} tabs `}
  
    }

    
    return {message:"unkonw Action"}
}