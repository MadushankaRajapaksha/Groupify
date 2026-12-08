/**
 normalize domain/url to clear host name
 */
function normalizeDomain(inp){
    let d = String(inp).trim().toLowerCase(); // remove white spaces and turn all charactors lowercase
    d= d.replace(/^[a-z][a-z0-9+.-]*:\/\//,""); //remove protocall from url  "https://www.google.com -> www.google.com "
    d = d.split(/[/?#]/)[0] // strip url from path and qureys and get first element "www.google.com/search?query=seached" -> ['www.google.com', 'search...'.....] -> 'www.google.com'
    d = d.split(":")[0] // remove port numbers "localhost:3000" -> "localhost"
    d  = d.replace(/^www\./,"")  //remove www.subdomains
    d = d.replace(/\.$/,"") //remove traling dots 
    return d
}