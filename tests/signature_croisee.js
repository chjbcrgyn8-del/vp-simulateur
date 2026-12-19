/* Test du moteur de la page signature-croisee.html. Usage : node tests/signature_croisee.js
   Vérifie, sur des tirages pseudo-aléatoires reproductibles :
   1. au repos, aucune valeur ne sort de sa zone ;
   2. chaque scénario lancé est désigné comme origine la plus cohérente, jamais un autre ;
   3. les sens observés suivent la matrice, et rien ne dépasse la tolérance processus ;
   4. après « Revenir à la référence », tout revient au calme. */
const V=require('../signature-croisee-moteur.js');
function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
let fail=0;const N=300;

let faux=0,hors=0;
for(let seed=1;seed<=40;seed++){const r=rng(seed),s=V.create(r);for(let i=0;i<600;i++){if(V.step(s,r).active)faux++;V.MEAS.forEach(m=>{if(V.level(s,m)!=='ok')hors++;});}}
console.log('Repos : cycles avec faux écart',faux,'· niveaux hors zone',hors);if(faux||hors)fail++;

for(const sc of V.SCEN){let ok=0,autre=0,aucune=0,tp=0,complet=0,retour=0,premier=0;const t=[];
 for(let seed=1;seed<=N;seed++){const r=rng(1000+seed),s=V.create(r);for(let i=0;i<5;i++)V.step(s,r);V.launch(s,sc.id);const debut=s.cycle;
  for(let i=0;i<60;i++){V.step(s,r);V.MEAS.forEach(m=>{if(V.level(s,m)==='tp')tp++;});}
  if(!s.concl)aucune++;else if(s.concl.id===sc.id){ok++;t.push(s.concl.cycle-debut);if(s.concl.first&&s.concl.first.id===sc.o)premier++;}else autre++;
  if(V.MEAS.every(m=>s.dir[m.id]===(sc.e[m.id]?sc.e[m.id][1]:0)))complet++;
  V.stop(s);for(let i=0;i<40;i++)V.step(s,r);if(!s.drift&&!s.concl&&V.read(s).active===0)retour++;}
 t.sort((a,b)=>a-b);
 console.log(sc.n,'· origine désignée',ok+'/'+N,'· autre',autre,'· aucune',aucune,'· cycles (min/médiane/max)',t[0]+'/'+t[t.length>>1]+'/'+t.at(-1),'· origine sortie en premier',premier,'· hors tolérance',tp,'· signature complète',complet+'/'+N,'· retour au calme',retour+'/'+N);
 if(ok!==N||tp||complet!==N||retour!==N)fail++;}
console.log(fail?'ÉCHEC':'TOUT OK');process.exit(fail?1:0);
