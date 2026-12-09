/**
 normalize domain/url to clear host name
 */
function normalizeDomain(inp) {
  let d = String(inp).trim().toLowerCase(); // remove white spaces and turn all charactors lowercase
  d = d.replace(/^[a-z][a-z0-9+.-]*:\/\//, ""); //remove protocall from url  "https://www.google.com -> www.google.com "
  d = d.split(/[/?#]/)[0]; // strip url from path and qureys and get first element "www.google.com/search?query=seached" -> ['www.google.com', 'search...'.....] -> 'www.google.com'
  d = d.split(":")[0]; // remove port numbers "localhost:3000" -> "localhost"
  d = d.replace(/^www\./, ""); //remove www.subdomains
  d = d.replace(/\.$/, ""); //remove traling dots
  return d;
}

/**
 * extract Host name from URL
 *
 */

function getHost(url) {
  try {
    const u = new URL(url); //turn string url to URL object
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    return u.hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return null;
  }
}

function hostMatches(host, domain) {
  return host === domain || host.endsWith("." + domain);
}

/**
    Search host maches rules and get rule
 
 */
function matchRule(url, rules) {
  const host = getHost(url);
  if (!host) return null;
  for (const r of rules) {
    for (const d of r.domains) {
      const normalized_domain = normalizeDomain(d);
      if (normalized_domain && hostMatches(host, normalized_domain)) {
        return r;
      }
    }
  }
  return null;
}

// -------TEST --------

function test() {
  const rules = [
    {
      name: "google",
      color: "blue",
      domains: [
        "www.google.com",
        "https://docs.google.com",
        "http://search.google.com",
        "gemini.google.com",
      ],
    },
    {
      name: "hackclub",
      color: "red",
      domains: ["hackclub.com"],
    },
  ];

  const cases = [
    ["https://docs.google.com", "google"],
    ["https://www.google.com/search?v=test", "google"],
    ["https://gemini.google.com", "google"],
    [
      "https://hackatime.hackclub.com/my/projects/Groupify?interval=today",
      "hackclub",
    ],
    ["https://carnival.hackclub.com/devlog-guide", "hackclub"],
    ["https://google.com.evil.io", null],
    ["https://hackclub.com.attacker.net", null],
    ["https://evil.google.com.attacker.io", null],
    ["chrome://settings", null], // Invalid protocol
    ["about:blank", null], // Invalid protocol
  ];

  const results = cases.map(([url, expected]) => {
    const find = matchRule(url, rules)?.name ?? null;
    return { url, expected, find, pass: find === expected };
  });

  console.table(results);

  const allPassed = results.every((r) => r.pass);
  console.log("All tests passed:", allPassed);

  return allPassed
}
