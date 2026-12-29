/* V11.1: local interactive features, no new API or tracking. */
(function () {
  "use strict";
  const validNumber = (n, max) => Number.isInteger(n) && n >= 1 && n <= max;
  function validISO(iso) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || "")) return false;
    const d = new Date(iso + "T12:00:00Z");
    return !Number.isNaN(d.valueOf()) && d.toISOString().slice(0, 10) === iso;
  }
  function parseCombination(value, chance) {
    const raw = String(value).trim();
    if (!/^\d{1,2}(?:[\s,;\-]+\d{1,2}){4}$/.test(raw)) return null;
    const numbers = raw.split(/[\s,;\-]+/).map(Number);
    const c = Number(chance);
    if (numbers.length !== 5 || new Set(numbers).size !== 5 || !numbers.every(n => validNumber(n,49)) || !validNumber(c,10)) return null;
    return {numbers, chance:c};
  }
  function compareCombination(ticket, draw) {
    const matches = ticket.numbers.filter(n => draw.numbers.includes(n)).sort((a,b) => a-b);
    return { matches, chance:ticket.chance===draw.chance };
  }
  function normalizeDraw(draw) {
    if (!draw || typeof draw.dateDeTirage !== "string") return null;
    const d = draw.dateDeTirage.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (!d) return null;
    const iso = d[3]+"-"+d[2]+"-"+d[1];
    const numbers=[draw.boule1,draw.boule2,draw.boule3,draw.boule4,draw.boule5];
    const chance=draw.numeroChance;
    return validISO(iso) && numbers.every(n=>validNumber(n,49)) && new Set(numbers).size===5 && validNumber(chance,10) ? {iso,numbers,chance} : null;
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports={parseCombination,compareCombination,normalizeDraw,validISO}; return;
  }
  const $ = id => document.getElementById(id);
  if (!document.body.classList.contains("dashboard-v11")) return;
  const themeKey = "loto-dashboard-theme-v11";
  let theme="dark",latest=null;
  try { theme=localStorage.getItem(themeKey)==="light"?"light":"dark"; } catch (_) {}
  function updateTheme(next) {
    theme=next; document.body.dataset.dashboardTheme=next;
    const b=$("dashboardTheme");
    if (b) {
      b.setAttribute("aria-pressed",String(next==="light"));
      b.setAttribute("aria-label",next==="light"?"Activer le thème sombre":"Activer le thème clair");
      b.querySelector("i").className=next==="light"?"fa-solid fa-moon":"fa-solid fa-sun";
      b.querySelector("span").textContent=next==="light"?"Thème sombre":"Thème clair";
    }
    try { localStorage.setItem(themeKey,next); } catch (_) {}
  }
  updateTheme(theme);
  $("dashboardTheme")?.addEventListener("click",()=>updateTheme(theme==="dark"?"light":"dark"));

  const status = text => { if ($("latestStatus")) $("latestStatus").textContent=text; };
  const formattedDate=iso=>new Intl.DateTimeFormat("fr-FR",{dateStyle:"full",timeZone:"Europe/Paris"}).format(new Date(iso+"T12:00:00Z"));
  function enableTools() {
    $("copyLatest").disabled=!latest;
    $("checkTicketBtn").disabled=!latest;
  }
  function renderDraw(draw) {
    latest=draw;
    $("latestDrawDate").textContent=formattedDate(draw.iso);
    const container=$("latestWinningNumbers");
    container.replaceChildren();
    [...draw.numbers,draw.chance].forEach((value,i)=>{
      const ball=document.createElement("span");
      ball.className=i===5?"dashboard-ball dashboard-chance":"dashboard-ball";
      ball.textContent=String(value);
      ball.setAttribute("aria-label",i===5?"Numéro Chance "+value:"Numéro "+value);
      container.append(ball);
    });
    $("latestDrawLink").href="/dernier-tirage";
    $("seoLastDraw").textContent="Numéros : "+draw.numbers.join(", ")+" · Numéro Chance : "+draw.chance+".";
    $("quickTicketResult").textContent="";
    enableTools();
  }
  // Existing SSR result is usable even when the API fails.
  const ssr=$("serverLatestDraw");
  if (ssr) {
    const numbers=[...ssr.querySelectorAll("[data-number]")].map(e=>Number(e.dataset.number));
    const iso=ssr.dataset.date, chance=Number(ssr.dataset.chance);
    if (validISO(iso)&&numbers.length===5&&new Set(numbers).size===5&&numbers.every(n=>validNumber(n,49))&&validNumber(chance,10)) {
      latest={iso,numbers,chance}; enableTools(); status("Résultat chargé depuis le serveur.");
    }
  }
  window.addEventListener("loto:results-state",event=>{
    const d=event.detail||{};
    $("refreshLatest").disabled=d.state==="loading";
    if(d.state==="loading"){status("Actualisation en cours…");return;}
    if(d.state==="success"){
      const draw=(d.draws||[]).map(normalizeDraw).filter(Boolean).sort((a,b)=>b.iso.localeCompare(a.iso))[0];
      if(draw){renderDraw(draw);status("Résultat vérifié dans la base du site.");return;}
    }
    if(latest) status("Actualisation indisponible ; dernier résultat chargé conservé.");
    else { $("latestDrawDate").textContent="Résultat actuellement indisponible";status("Réessayez ou consultez la source officielle."); }
    enableTools();
  });
  $("copyLatest")?.addEventListener("click",async()=>{
    if(!latest)return;
    const value="Résultat Loto du "+formattedDate(latest.iso)+" : "+latest.numbers.join(", ")+" | Chance : "+latest.chance+" — https://loto-tracker.fr/tirage/"+latest.iso;
    try {
      if(navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(value);
      else {
        const input=document.createElement("textarea");input.value=value;input.setAttribute("readonly","");input.style.position="fixed";input.style.left="-9999px";document.body.append(input);input.select();
        const ok=document.execCommand("copy");input.remove();if(!ok)throw new Error("Copy unavailable");
      }
      status("Résultat copié.");
    } catch (_) { status("Impossible de copier automatiquement ; sélectionnez le texte des résultats."); }
  });
  $("quickTicketCheck")?.addEventListener("submit",event=>{
    event.preventDefault();
    const out=$("quickTicketResult");
    if(!latest){out.textContent="Aucun résultat disponible pour la comparaison.";return;}
    const combination=parseCombination($("quickNumbers").value,$("quickChance").value);
    if(!combination){out.textContent="Saisissez 5 numéros distincts entre 1 et 49 et un numéro Chance entre 1 et 10.";return;}
    const result=compareCombination(combination,latest);
    out.textContent=result.matches.length+" / 5 numéro(s) correspondant(s)"+
      (result.matches.length?" ("+result.matches.join(", ")+")":"")+". Numéro Chance : "+(result.chance?"correspond":"ne correspond pas")+". Tirage du "+formattedDate(latest.iso)+". Cette comparaison ne confirme aucun gain.";
  });
  function parisToday(){
    const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Paris",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());
    const get=type=>parts.find(p=>p.type===type)?.value;
    return get("year")+"-"+get("month")+"-"+get("day");
  }
  document.querySelectorAll("[data-range-days]").forEach(b=>b.addEventListener("click",()=>{
    const days=Number(b.dataset.rangeDays); if(![7,30].includes(days))return;
    const end=parisToday();const start=new Date(end+"T12:00:00Z");start.setUTCDate(start.getUTCDate()-days+1);
    $("startDate").value=start.toISOString().slice(0,10);$("endDate").value=end;$("searchDrawsBtnSeo").click();
  }));
})();
