'use strict';
/* tryb spaceru: GPS czyta o miejscu po dojściu; ekran musi zostać włączony (może być przyciemniony) */
(()=>{
const PROMIEN=80,DOKL=60,byle=new Set();
let el=null,watch=null,lock=null,kolejka=[],teraz=null,ost=null,traf={},nr=0,stuk=0;
const metry=(a,b)=>Math.hypot((a[0]-b[0])*111000,(a[1]-b[1])*87000);
const $s=s=>el.querySelector(s);
const info=t=>{if(el)$s('#sp-info').textContent=t};
function mow(teksty,po){const n=++nr;syn.cancel();const z=teksty.join(' ').match(/[^.!?]+[.!?]*/g);z.forEach((s,i)=>{const u=new SpeechSynthesisUtterance(s.trim());u.lang='pl-PL';u.rate=.94;const v=syn.getVoices().find(x=>/^pl/i.test(x.lang));if(v)u.voice=v;if(i===z.length-1)u.onend=u.onerror=()=>{if(n===nr&&po)po()};syn.speak(u)})}
function czytajMiejsce(k){const p=P[k];teraz=k;ost=k;$s('#sp-miejsce').textContent=p.n;$s('#sp-znow').disabled=false;mow(['Jesteście przy: '+p.n+'.',...p.r],()=>{teraz=null;nastepne()})}
function nastepne(){if(el&&!teraz&&kolejka.length)czytajMiejsce(kolejka.shift())}
function pozycja(g){if(!el)return;const c=g.coords,l=[c.latitude,c.longitude];
 const O=Object.keys(P).map(k=>[k,metry(l,P[k].ll)]).sort((a,b)=>a[1]-b[1]);
 if(c.accuracy>DOKL){info(`Słaby sygnał GPS (błąd ok. ${Math.round(c.accuracy)} m). Wyjdźcie na otwartą przestrzeń.`);return}
 const dalej=O.find(([k])=>!byle.has(k));
 info(dalej?`Najbliżej: ${P[dalej[0]].n}, ${dalej[1]<1000?Math.round(dalej[1]/10)*10+' m':km(dalej[1]/1000)}.`:'Wszystkie miejsca już przeczytane.');
 const nowe={};for(const [k,m] of O){if(m>PROMIEN)break;if(byle.has(k))continue;nowe[k]=(traf[k]||0)+1;if(nowe[k]>=2){byle.add(k);kolejka.push(k)}}
 traf=nowe;nastepne()}
function blad(e){info(e.code===1?'Brak zgody na położenie. Włączcie lokalizację dla tej strony w ustawieniach przeglądarki.':'Nie mogę ustalić położenia. Sprawdźcie, czy GPS jest włączony.')}
async function blokada(){try{if(el&&navigator.wakeLock&&document.visibilityState==='visible')lock=await navigator.wakeLock.request('screen')}catch(e){lock=null}}
function start(){if(el)return;if(!window.speechSynthesis)return toast('Ten telefon nie potrafi czytać na głos.');if(!navigator.geolocation)return toast('Telefon nie podaje położenia.');
 cisza();el=document.createElement('div');el.id='spacer';el.setAttribute('role','dialog');el.setAttribute('aria-label','Tryb spaceru');
 el.innerHTML=`<div class="sp-in"><h1>Tryb spaceru</h1><p>Idźcie spokojnie. Gdy dojdziecie do miejsca, przeczytam o nim na głos.</p><p class="uw">Nie blokujcie telefonu przyciskiem z boku i nie przechodźcie do innej aplikacji. Żeby oszczędzać baterię, przyciemnijcie ekran.</p>${navigator.wakeLock?'':'<p class="uw">Ustawcie w telefonie długi czas wygaszania ekranu.</p>'}<h2 id="sp-miejsce"></h2><p id="sp-info" role="status">Szukam was…</p><button id="sp-ciemno" class="blue szer">Przyciemnij ekran</button><button id="sp-znow" class="szer" disabled>Przeczytaj jeszcze raz</button><button id="sp-cicho" class="szer">Przestań czytać</button><button id="sp-koniec" class="yel szer">Zakończ spacer</button></div><div id="sp-czarny" hidden><p>Spacer trwa.<br>Dotknijcie dwa razy, żeby rozjaśnić.</p></div>`;
 document.body.append(el);document.body.style.overflow='hidden';history.pushState({s:1},'');
 $s('#sp-ciemno').onclick=()=>$s('#sp-czarny').hidden=false;
 $s('#sp-czarny').onclick=()=>{const t=Date.now();if(t-stuk<600)$s('#sp-czarny').hidden=true;stuk=t};
 $s('#sp-znow').onclick=()=>{if(ost)czytajMiejsce(ost)};
 $s('#sp-cicho').onclick=()=>{nr++;syn.cancel();teraz=null;kolejka=[]};
 $s('#sp-koniec').onclick=()=>history.back();
 teraz=ost=null;kolejka=[];traf={};mow(['Tryb spaceru włączony.']);
 watch=navigator.geolocation.watchPosition(pozycja,blad,{enableHighAccuracy:true,maximumAge:2000,timeout:30000});blokada()}
function koniec(){if(!el)return;navigator.geolocation.clearWatch(watch);nr++;syn.cancel();lock?.release().catch(()=>{});lock=null;el.remove();el=null;document.body.style.overflow=''}
addEventListener('popstate',koniec);
document.addEventListener('visibilitychange',()=>{if(el&&document.visibilityState==='visible')blokada()});
document.addEventListener('click',e=>{if(e.target.closest('[data-spacer]'))start()});
})();
