'use strict';
/* spacer: mapa z trasą dnia, pozycja na żywo, pasek postępu i czytanie o miejscu po dojściu.
   Ekran musi zostać włączony (może być przyciemniony). Trasy są zapisane w trasy.js. */
(()=>{
const PROMIEN=80,DOKL=60,DALEKO=2.5;
let el=null,mapa=null,ja=null,kolo=null,linie=null,watch=null,lock=null,centruj=true;
let ogladam=false,kolejka=[],teraz=null,ost=null,traf={},nr=0,stuk=0,poz=null,dokl=0,naMiejscu=null,cofka=[],S=null;
const byle=new Set();
const $s=s=>el.querySelector(s);
const metry=(a,b)=>Math.hypot((a[0]-b[0])*111000,(a[1]-b[1])*87000);
const ileKm=m=>m<950?Math.max(10,Math.round(m/10)*10)+' m':km(m/1000);

/* stan dnia: które miejsca zaliczone ('byl') albo pominięte ('pomin') */
const dzisId=()=>klucz()+'|'+hisz().d;
function wczytaj(){S=get('marsz',null);if(!S||S.id!==dzisId())S={id:dzisId(),m:{}};}
const zapiszStan=()=>set('marsz',S);
const cele=()=>plan().l.map(x=>kto(x.r)).filter((k,i,a)=>k&&a.indexOf(k)===i);
const cel=()=>cele().find(k=>!S.m[k]);

/* linia trasy między dwoma miejscami */
function rozkoduj(s){const P2=[];let i=0,la=0,ln=0;const n=()=>{let r=0,p=0,b;do{b=s.charCodeAt(i++)-63;r|=(b&31)<<p;p+=5}while(b>=32);return r&1?~(r>>1):r>>1};while(i<s.length){la+=n();ln+=n();P2.push([la/1e5,ln/1e5])}return P2}
function odcinek(a,b){const t=window.TRASA_MIEDZY?.(a,b);if(t){const l=rozkoduj(t[1]);if(a>b)l.reverse();return{m:t[0],l:[P[a].ll,...l,P[b].ll],pewna:true}}return{m:metry(P[a].ll,P[b].ll)*1.3,l:[P[a].ll,P[b].ll],pewna:false}}
const jazda=(a,b)=>odcinek(a,b).m>DALEKO*1000;

/* najbliższy punkt na linii: ile do końca i jak daleko od linii */
function naLinii(p,l){const xy=q=>[(q[1]-p[1])*87000,(q[0]-p[0])*111000];let best=null,dl=[0];for(let i=1;i<l.length;i++)dl[i]=dl[i-1]+metry(l[i-1],l[i]);
 for(let i=1;i<l.length;i++){const [ax,ay]=xy(l[i-1]),[bx,by]=xy(l[i]),dx=bx-ax,dy=by-ay,q=dx||dy?Math.max(0,Math.min(1,-(ax*dx+ay*dy)/(dx*dx+dy*dy))):0,o=Math.hypot(ax+q*dx,ay+q*dy);
  if(!best||o<best.obok)best={obok:o,za:dl[i-1]+q*(dl[i]-dl[i-1])}}
 return{obok:best.obok,zostalo:dl[dl.length-1]-best.za,ulamek:dl[dl.length-1]?best.za/dl[dl.length-1]:0}}

function licz(){const C=cele(),c=cel(),i=C.indexOf(c);let za=0,przed=0,doCelu=null,przybl=false,obok=false;
 for(let j=1;j<C.length;j++){const a=C[j-1],b=C[j];if(jazda(a,b))continue;const m=odcinek(a,b).m;
  if(S.m[b]){if(S.m[b]==='byl')za+=m}else przed+=m}
 if(c&&poz){const prosto=metry(poz,P[c].ll)*1.3;doCelu=prosto;przybl=true;
  if(i>0&&!jazda(C[i-1],c)){const o=odcinek(C[i-1],c),n=naLinii(poz,o.l);
   if(n.obok<=60&&o.pewna){doCelu=n.zostalo;przybl=false;const zrob=o.m*n.ulamek;za+=zrob;przed=Math.max(0,przed-zrob)}else if(n.obok>60&&prosto<o.m*1.5)obok=true}}
 return{C,c,i,za,przed,doCelu,przybl,obok}}

function odswiez(){if(!el||ogladam)return;const {C,c,i,za,przed,doCelu,przybl,obok}=licz(),jedz=c&&i>0&&jazda(C[i-1],c);
 let g;
 if(naMiejscu)g=`<span>Jesteście na miejscu</span><h2>${esc(P[naMiejscu].n)}</h2>`;
 else if(!c)g='<span>Koniec na dziś</span><h2>Wszystkie miejsca za Wami. Brawo!</h2>';
 else g=`<span>Teraz ${jedz?'jedziecie':'idziecie'} do:</span><h2>${i+1}. ${esc(P[c].n)}</h2>`+(doCelu===null?'<p>Szukam Waszej pozycji…</p>':jedz&&doCelu>1000?`<p class="sp-duze">${przybl?'ok. ':''}${ileKm(doCelu)}</p><p>Komunikacją lub taksówką.</p>`:`<p class="sp-duze">${przybl?'ok. ':''}${ileKm(doCelu)} · ${cz(Math.max(1,Math.round(doCelu*15/1000)))}</p>${obok?'<p>Jesteście trochę obok trasy.</p>':''}`);
 if(poz&&dokl>DOKL)g+='<p class="sp-slabo">Słaby sygnał GPS. Liczby mogą się mylić.</p>';
 $s('#sp-gora').innerHTML=g;
 const all=za+przed;$s('#sp-pasek i').style.width=(all?Math.min(100,za/all*100):c?0:100)+'%';
 $s('#sp-ile').innerHTML=`<span>Przeszliście <b>${ileKm0(za)}</b></span><span>Zostało <b>${ileKm0(przed)}</b></span>`;
 $s('#sp-glowny').textContent=naMiejscu?'Idziemy dalej':c?'Jesteśmy na miejscu':'Zakończ spacer';
 $s('#sp-pomin').hidden=!c||!!naMiejscu;$s('#sp-mapy').hidden=!c||!!naMiejscu;$s('#sp-cofnij').hidden=!cofka.length;
 if(c)$s('#sp-mapy').href=jedz?jak(P[c].q,'transit'):nawi(P[c].q);
 $s('#sp-mapy').textContent=jedz?'Dojazd w Mapach':'Prowadź w Mapach';
 $s('#sp-czytaj').textContent=teraz?'Przestań czytać':'Przeczytaj';
 $s('#sp-czytaj').disabled=!(teraz||ost||c)}
const ileKm0=m=>m<50?'0 km':ileKm(m);

function rysuj(dopasuj){if(!mapa)return;odswiez();mapa.invalidateSize({animate:false});linie.clearLayers();const C=cele(),c=cel(),i=C.indexOf(c);
 C.forEach((k,j)=>{if(j){const a=C[j-1],o=odcinek(a,k),d=jazda(a,k),styl=S.m[k]?{color:'#8a94a6',weight:4}:j===i?{color:'#c1462b',weight:7}:{color:'#14566b',weight:4,opacity:.7};
   L.polyline(o.l,{...styl,dashArray:d||!o.pewna?'6 10':null}).addTo(linie)}
  L.marker(P[k].ll,{title:P[k].n,keyboard:false,icon:L.divIcon({className:'',iconSize:[34,34],html:`<div class="sp-nr ${S.m[k]?'byl':k===c?'cel':''}">${S.m[k]==='byl'?'✓':j+1}</div>`})}).bindPopup(`<b>${j+1}. ${esc(P[k].n)}</b>`).addTo(linie)});
 if(dopasuj){const pkt=c&&!ogladam?(i>0&&!jazda(C[i-1],c)?odcinek(C[i-1],c).l:[P[c].ll]):C.map(k=>P[k].ll);if(poz&&metry(poz,pkt[pkt.length-1])<5000)mapa.fitBounds([...pkt,poz],{padding:[30,30],maxZoom:17,animate:false});else mapa.fitBounds(pkt,{padding:[30,30],maxZoom:16,animate:false})}}

/* czytanie */
function mow(teksty,po){const n=++nr;syn.cancel();const z=teksty.join(' ').match(/[^.!?]+[.!?]*/g);z.forEach((s,i)=>{const u=new SpeechSynthesisUtterance(s.trim());u.lang='pl-PL';u.rate=.94;const v=syn.getVoices().find(x=>/^pl/i.test(x.lang));if(v)u.voice=v;if(i===z.length-1)u.onend=u.onerror=()=>{if(n===nr&&po)po()};syn.speak(u)})}
function czytajMiejsce(k){teraz=ost=k;odswiez();mow(['Jesteście przy: '+P[k].n+'.',...P[k].r],()=>{teraz=null;if(kolejka.length)czytajMiejsce(kolejka.shift());else odswiez()})}
const ucisz=()=>{nr++;syn.cancel();teraz=null;kolejka=[]};

function zalicz(k,jak2){cofka.push([k,S.m[k]]);S.m[k]=jak2;zapiszStan()}

function pozycja(g){if(!el)return;const c=g.coords;poz=[c.latitude,c.longitude];dokl=c.accuracy;$s('#sp-blad').textContent='';
 if(!ja){kolo=L.circle(poz,{radius:dokl,color:'#1a73e8',weight:1,fillOpacity:.1}).addTo(mapa);ja=L.circleMarker(poz,{radius:11,color:'#fff',weight:4,fillColor:'#1a73e8',fillOpacity:1}).addTo(mapa);if(centruj)rysuj(true)}
 else{ja.setLatLng(poz);kolo.setLatLng(poz).setRadius(dokl);if(centruj&&!mapa.getBounds().pad(-.15).contains(poz))mapa.panTo(poz)}
 if(dokl<=DOKL){
  if(naMiejscu&&metry(poz,P[naMiejscu].ll)>150){naMiejscu=null;rysuj(true)}
  const nowe={};for(const k in P){if(byle.has(k)||metry(poz,P[k].ll)>PROMIEN)continue;nowe[k]=(traf[k]||0)+1;
   if(nowe[k]>=2){byle.add(k);if(cele().includes(k)&&!S.m[k]){zalicz(k,'byl');naMiejscu=k;rysuj()}if(teraz)kolejka.push(k);else czytajMiejsce(k)}}
  traf=nowe}
 odswiez()}
function blad(e){if(el)$s('#sp-blad').textContent=e.code===1?'Brak zgody na położenie. W przeglądarce dotknijcie kłódki przy adresie i włączcie „Lokalizację”. Przyciski działają też bez niej.':'Nie mogę ustalić położenia. Sprawdźcie, czy GPS jest włączony.'}
async function blokada(){try{if(el&&navigator.wakeLock&&document.visibilityState==='visible')lock=await navigator.wakeLock.request('screen')}catch(e){lock=null}}

/* sam podgląd trasy wybranego dnia: bez GPS i czytania */
function podglad(){if(el)return;if(!window.L)return toast('Mapa jeszcze się nie wczytała.');S={m:{}};const C=cele();if(!C.length)return toast('Ten dzień nie ma miejsc na mapie. Wybierzcie inny dzień.');
 let razem=0,dojazd_=false;for(let j=1;j<C.length;j++){if(jazda(C[j-1],C[j]))dojazd_=true;else razem+=odcinek(C[j-1],C[j]).m}
 const d=dzien(day);ogladam=true;poz=null;el=document.createElement('div');el.id='spacer';el.setAttribute('role','dialog');el.setAttribute('aria-label','Mapa dnia');
 el.innerHTML=`<div id="sp-gora"><span>Mapa dnia: ${WDF[d.w]}${d.l?' '+d.l:''}</span><h2>${esc(wariant(day)==='B'?DNI[zam[day]].B.n:DNI[zam[day]].t)}</h2><p>Przejścia między miejscami: ok. ${km(razem/1000)}.${dojazd_?' Linia przerywana to dojazd.':''}</p></div>
 <div id="sp-pole"><div id="sp-mapa"></div></div><ol id="sp-lista">${C.map((k,j)=>`<li><button data-pkt="${k}">${j+1}. ${esc(P[k].n)}</button></li>`).join('')}</ol><button id="sp-koniec" class="yel">Wróć do planu</button>`;
 document.body.append(el);document.body.style.overflow='hidden';history.pushState({s:1},'');
 mapa=L.map($s('#sp-mapa'));L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© autorzy OpenStreetMap'}).addTo(mapa);linie=L.layerGroup().addTo(mapa);rysuj(true);
 el.querySelectorAll('[data-pkt]').forEach(b=>b.onclick=()=>mapa.setView(P[b.dataset.pkt].ll,16));
 $s('#sp-koniec').onclick=()=>history.back()}
function start(){if(el)return;ogladam=false;if(!window.L||!window.speechSynthesis||!navigator.geolocation)return toast('Ten telefon nie obsłuży spaceru z mapą.');
 wczytaj();if(!cele().length)return toast('Ten dzień nie ma miejsc do spaceru. Wybierzcie inny dzień w Planie.');
 cisza();el=document.createElement('div');el.id='spacer';el.setAttribute('role','dialog');el.setAttribute('aria-label','Spacer z mapą');
 el.innerHTML=`<div id="sp-gora" aria-live="polite"></div><div id="sp-pasek"><i></i></div><div id="sp-ile"></div><p id="sp-blad" role="alert"></p>
 <div id="sp-pole"><div id="sp-mapa"></div><button id="sp-srodek">Pokaż, gdzie jestem</button></div>
 <div id="sp-dol"><button id="sp-glowny" class="yel"></button><div class="sp-dwa"><button id="sp-czytaj"></button><a id="sp-mapy" class="btn" target="_blank" rel="noopener"></a><button id="sp-pomin">Pomiń to miejsce</button><button id="sp-cofnij">Cofnij</button><button id="sp-ciemno">Przyciemnij ekran</button><button id="sp-koniec">Zakończ</button></div></div>
 <div id="sp-czarny" hidden><p>Spacer trwa.<br>Dotknijcie dwa razy, żeby rozjaśnić.<br><br>Nie gaście ekranu przyciskiem z boku.</p></div>`;
 document.body.append(el);document.body.style.overflow='hidden';history.pushState({s:1},'');
 mapa=L.map($s('#sp-mapa'),{zoomControl:false});L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© autorzy OpenStreetMap'}).addTo(mapa);linie=L.layerGroup().addTo(mapa);
 teraz=ost=naMiejscu=poz=ja=kolo=null;kolejka=[];traf={};cofka=[];centruj=true;byle.clear();for(const k in S.m)byle.add(k);
 rysuj(true);odswiez();
 mapa.on('dragstart',()=>{centruj=false;$s('#sp-srodek').style.display='block'});
 $s('#sp-srodek').onclick=()=>{centruj=true;$s('#sp-srodek').style.display='';if(poz)mapa.setView(poz,17);else rysuj(true)};
 $s('#sp-glowny').onclick=()=>{if(naMiejscu){naMiejscu=null;ucisz()}else{const c=cel();if(!c)return history.back();byle.add(c);zalicz(c,'byl');naMiejscu=c;czytajMiejsce(c)}rysuj(true);odswiez()};
 $s('#sp-pomin').onclick=()=>{const c=cel();if(!c)return;byle.add(c);zalicz(c,'pomin');ucisz();rysuj(true);odswiez();toast('Pominięte: '+P[c].n)};
 $s('#sp-cofnij').onclick=()=>{const x=cofka.pop();if(!x)return;const [k,v]=x;if(v)S.m[k]=v;else{delete S.m[k];byle.delete(k)}zapiszStan();naMiejscu=null;ucisz();rysuj(true);odswiez()};
 $s('#sp-czytaj').onclick=()=>{if(teraz){ucisz();return odswiez()}const k=naMiejscu||ost||cel();if(k){ost=k;teraz=k;odswiez();mow([P[k].n+'.',...P[k].r],()=>{teraz=null;odswiez()})}};
 $s('#sp-ciemno').onclick=()=>$s('#sp-czarny').hidden=false;
 $s('#sp-czarny').onclick=()=>{const t=Date.now();if(t-stuk<600)$s('#sp-czarny').hidden=true;stuk=t};
 $s('#sp-koniec').onclick=()=>history.back();
 mow(['Spacer włączony.']);
 watch=navigator.geolocation.watchPosition(pozycja,blad,{enableHighAccuracy:true,maximumAge:2000,timeout:30000});blokada()}
function koniec(){if(!el)return;ogladam=false;navigator.geolocation.clearWatch(watch);ucisz();lock?.release().catch(()=>{});lock=null;mapa.remove();mapa=null;el.remove();el=null;document.body.style.overflow=''}
addEventListener('popstate',koniec);
document.addEventListener('visibilitychange',()=>{if(el&&document.visibilityState==='visible')blokada()});
document.addEventListener('click',e=>{if(e.target.closest('[data-spacer]'))start();else if(e.target.closest('[data-podglad]'))podglad()});
})();
