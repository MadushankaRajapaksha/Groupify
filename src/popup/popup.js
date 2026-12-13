const api = globalThis.browser ?? globalThis.chrome; //definded apis firefox and chrome browsers and self pick which browsers and make api 

const status = document.querySelector(".status");

// auto groupe 
const toggle = document.querySelector(".autoGroup");
api.storage.local.get({autoGroup: true}).then(({autoGroup}) =>{
    toggle.checked = autoGroup
})

toggle.addEventListener("change",()=>{
    api.storage.local.set({autoGroup: toggle.checked})
})



async function send(type){
    const res = await api.runtime.sendMessage({type});
    status.textContent = res?.message ?? "Done";

}

document.querySelector('.group').addEventListener('click',()=> send("groupAll"))
document.querySelector('.ungroup').addEventListener('click',()=> send("ungroupAll"))

//option pange nvigate click
document.querySelector(".openOptions").onclick = e =>{
    e.preventDefault();
    api.runtime.openOptionsPage()

}