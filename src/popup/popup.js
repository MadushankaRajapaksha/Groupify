const api = globalThis.browser ?? globalThis.chrome; //definded apis firefox and chrome browsers and self pick which browsers and make api 

const status = document.querySelector(".status");

async function send(type){
    const res = await api.runtime.sendMessage({type});
    status.textContent = res?.message ?? "Done";

}

document.querySelector('.group').addEventListener('click',()=> send("groupAll"))
document.querySelector('.ungroup').addEventListener('click',()=> send("ungroupAll"))

