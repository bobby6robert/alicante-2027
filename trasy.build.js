// jednorazowo: node trasy.build.js  (trasy piesze z OpenStreetMap, routing.openstreetmap.de, 1 zapytanie/s)
const fs=require('fs');const {P}=new Function('window',fs.readFileSync('dane.js','utf8')+';return {P}')({});
const K=Object.keys(P).sort(),T={};
// odcinki, gdzie punkt na mapie nie jest dobrym wejściem: [od, do] w kolejności klucza a>b
const WEJSCIA={'castillo>mercado':[[38.3467,-0.4769],[38.3483,-0.4857]],'castillo>ereta':[[38.349,-0.478],[38.3483,-0.4798]],'cruz>ereta':[[38.3465,-0.4815],[38.348,-0.4804]]};
(async()=>{let bad=0;for(const a of K)for(const b of K){if(a>=b)continue;const [x,y]=WEJSCIA[a+'>'+b]||[P[a].ll,P[b].ll];if(Math.hypot((x[0]-y[0])*111,(x[1]-y[1])*87)>2.5)continue;
 try{const r=await (await fetch(`https://routing.openstreetmap.de/routed-foot/route/v1/foot/${x[1]},${x[0]};${y[1]},${y[0]}?overview=simplified&geometries=polyline`,{headers:{'User-Agent':'travel-guide-build/1.0'}})).json();
  const t=r.routes[0];T[a+'>'+b]=[Math.round(t.distance),t.geometry]}catch(e){bad++}
 await new Promise(z=>setTimeout(z,1100))}
 fs.writeFileSync('trasy.js','/* trasy piesze © autorzy OpenStreetMap (ODbL), trasowanie: routing.openstreetmap.de */\nconst TRASY='+JSON.stringify(T)+';\n');console.log(Object.keys(T).length,'bledy',bad)})();
