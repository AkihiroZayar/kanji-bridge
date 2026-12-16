// AkihiroLabs anonymous visitor counter. Sends a random browser id and the site key about every 30 seconds
// while the page is visible. No names, no emails, no IP is stored. Include with:
// <script src="/al-visit.js" data-site="site-key" defer></script>
(function () {
  var tag = document.currentScript;
  var site = tag && tag.getAttribute("data-site");
  if (!site) return;
  var URL = "https://vsroxfgrgiljdjyxcksp.supabase.co/rest/v1/rpc/ping_site";
  var KEY = "sb_publishable_lOgmnuxmsCTM9BCrhbxw0w_kAdyGUvs";
  var id;
  try {
    id = localStorage.getItem("al_vid");
    if (!id) {
      id = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : (String(Math.random()).slice(2) + String(Date.now()));
      localStorage.setItem("al_vid", id);
    }
  } catch (e) { id = String(Math.random()).slice(2) + String(Date.now()); }
  function ping() {
    if (document.hidden) return;
    try {
      fetch(URL, {
        method: "POST",
        headers: { "apikey": KEY, "Content-Type": "application/json" },
        body: JSON.stringify({ p_site: site, p_visitor: id }),
        keepalive: true
      }).catch(function () {});
    } catch (e) {}
  }
  ping();
  setInterval(ping, 30000);
  document.addEventListener("visibilitychange", ping);
})();
