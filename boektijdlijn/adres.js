/* Eigen adres voor Gebeurtenissen, Tijdlijn en Stamboom: openen zet het adres, terug sluit de weergave, het adres opent hem direct.
   Kijkt alleen naar wat er open staat, dus boektijdlijn.js en stamboom.js hoeven niets te weten van adressen. */
(function(){
if(window.__onkAdres)return;window.__onkAdres=1;
var V={ev:{nl:"gebeurtenissen",en:"events",t:["Gebeurtenissen","Events"],sel:"#otl-ev.show",uit:"#oev-back"},
       tl:{nl:"bijbeltijdlijn",en:"bible-timeline",t:["Tijdlijn","Timeline"],sel:"#otl-panel.otl-open",uit:"#otl-close"},
       st:{nl:"stamboom",en:"family-tree",t:["Stamboom","Family tree"],sel:"#onk-stam.show",uit:null}};
var PAD=/(gebeurtenissen|events|bijbeltijdlijn|bible-timeline|stamboom|family-tree)\/(index\.html)?$/;
function en(){try{return window.__onkLocale?window.__onkLocale==="en":localStorage.getItem("bible-locale")==="en"}catch(e){return false}}
function vanPad(p){var m=(p||location.pathname).match(PAD);if(!m)return null;for(var k in V)if(V[k].nl===m[1]||V[k].en===m[1])return k;return null}
function basis(){return window.__onkRoot?new URL(window.__onkRoot,location.href).pathname:location.pathname.replace(PAD,"").replace(/[^\/]*$/,"")}
function open(){if(document.querySelector(V.st.sel))return "st";if(document.querySelector(V.ev.sel))return "ev";if(document.querySelector(V.tl.sel))return "tl";return null}
function sluit(k){if(k==="st"){window.__onkStam&&window.__onkStam.close();return}var b=document.querySelector(V[k].uit);if(b)b.click()}
var direct=vanPad(window.__onkDirect),nu=null,vorige=null,geduwd=false,verder=false,titel="",weg=0,t0=Date.now(),gebruikt=false,eigenTerug=0;
function zet(k){
  var doel=basis()+V[k][en()?"en":"nl"]+"/";
  if(location.pathname!==doel){
    if(!nu&&!vanPad()){vorige=location.pathname+location.search+location.hash;history.pushState(history.state,"",doel);geduwd=true}
    else{/* de lezer is intussen naar een ander hoofdstuk: dat adres onthouden */if(nu&&!vanPad()){vorige=location.pathname+location.search+location.hash;verder=true}history.replaceState(history.state,"",doel)}
    window.__onkLeesAdres=vorige}
  var t=V[k].t[en()?1:0]+" | "+(en()?"The Bible Online":"De Bijbel Online");
  if(document.title!==t){if(!nu){var w=document.title.split(" | ")[0],eigen=Object.keys(V).some(function(x){return V[x].t.indexOf(w)>-1});titel=eigen?(en()?"The Bible Online":"De Bijbel Online"):document.title}document.title=t}
}
function dicht(){
  if(titel){document.title=titel;titel=""}
  window.__onkLeesAdres=null;var vd=verder;verder=false;
  /* Heeft de app zelf al een ander adres gezet (bijvoorbeeld "Lees in de tekst"), dan niets doen. */
  if(!vanPad()){geduwd=false;return}
  if(vd&&vorige){geduwd=false;history.replaceState(history.state,"",vorige);return}
  if(geduwd){geduwd=false;window.__onkAppPath=vorige.split(/[?#]/)[0];eigenTerug=Date.now();history.back()}
  else history.replaceState(history.state,"",basis())
}
function kijk(){
  if(direct)return;
  var k=open();
  if(k){weg=0;zet(k);nu=k}
  else if(nu&&++weg>1){nu=null;weg=0;dicht()}
}
/* Terug van ons eigen adres naar dezelfde leesplek is geen paginawissel. De app vraagt dit in zijn popstate (bible.js);
   zonder die vraag bouwt hij de tekst opnieuw op en spring je naar boven. */
window.__onkPopStil=function(){return !!(eigenTerug&&Date.now()-eigenTerug<2000)||!!(nu&&!vanPad()&&location.pathname+location.search+location.hash===vorige)};
/* Terug-knop: het adres is geen weergave meer, dus de weergave sluit. */
addEventListener("popstate",function(){if(nu&&!vanPad()){var k=nu;nu=null;geduwd=false;verder=false;window.__onkLeesAdres=null;if(titel){document.title=titel;titel=""}if(open()===k)sluit(k)}},true);
/* Adres direct geopend: laad de tijdlijn en open de gevraagde weergave. */
function start(){
  if(!direct)return;
  if(window.__onkTLGo&&window.__onkTLStam&&document.querySelector("#root > *")){
    if(direct==="st"){direct=null;window.__onkTLStam();return}
    /* Gebeurtenissen en Tijdlijn horen bij de leesweergave: eerst daarheen (de knop Bijbel), dan openen. */
    if(document.querySelector(".onk-read-top,.bible-verse-flow")){var k=direct;direct=null;window.__onkTLGo(k);return}
    var bij=[].filter.call(document.querySelectorAll("nav button, nav a"),function(x){return /^(Bijbel|Bible)$/.test(x.textContent.trim())})[0];
    if(bij&&!gebruikt){gebruikt=true;bij.click()}}
  if(!window.__onkTL&&!document.querySelector('script[src*="boektijdlijn.js"]')){
    var bs=document.querySelector('script[src*="bible.js"]'),tg=bs&&bs.src.match(/[?&]v=([A-Za-z0-9]+)/),s=document.createElement("script");
    s.src=(window.__onkRoot||basis())+"boektijdlijn/boektijdlijn.js"+(tg?"?v="+tg[1]:"");document.head.appendChild(s)}
  if(Date.now()-t0<30000)setTimeout(start,200);else direct=null
}
setInterval(kijk,250);start();
})();
