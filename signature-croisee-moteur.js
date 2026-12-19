/* Signature croisée · moteur (19 décembre 2026)
   Simulation de sept mesures et de trois indicateurs résultants d'une presse à injection plastique,
   puis lecture de la signature croisée : comparaison des sens de variation observés aux scénarios de référence.
   Aucune dépendance à la page : ce fichier se charge aussi dans Node (voir tests/signature_croisee.js).

   Sources
   - Sens des variations et rôles (dérive imposée, variation induite, dérive consécutive, dérive propagée) :
     matrice de signature croisée de l'expert plasturgie partenaire, version de travail du 15 décembre 2026,
     scénarios 1, 3 et 5 sur 14. À valider avant tout usage sur site.
   - Variation technique (vt) et tolérance processus (tp) des sept mesures : même document de travail.
   Illustratif (choix Vella Partners, à caler avec l'expert) : valeurs nominales, amplitudes, retards entre
   mesures (LAG), bruit, règle de tendance (ON / OFF) et plages des trois indicateurs.
   Les décomptes « n sur m » comparent des sens de variation : ce ne sont pas des probabilités. */
var VPSignature=(function(){
  'use strict';
  // vt : variation technique, tp : tolérance processus (null si non spécifiée), en unité de la mesure.
  const MEAS=[
    {id:'tma',n:'Température matière',sh:'Température matière',u:'°C',c:240,vt:2,tp:10,dec:1,lim:'VT ±2 °C · TP ±10 °C'},
    {id:'tmo',n:'Température outillage',sh:'Température outillage',u:'°C',c:60,vt:2,tp:10,dec:1,lim:'VT ±2 °C · TP ±10 °C'},
    {id:'com',n:'Pression de commutation',sh:'Commutation',u:'bar',c:850,vt:.03*850,tp:.10*850,dec:0,lim:'VT ±3 % · TP ±10 %'},
    {id:'mat',n:'Matelas',sh:'Matelas',u:'mm',c:4.5,vt:.05*4.5,tp:.10*4.5,dec:2,lim:'VT ±5 % · TP ±10 %'},
    {id:'rem',n:'Temps de remplissage',sh:'Temps de remplissage',u:'s',c:1.2,vt:.005*1.2,tp:.05*1.2,dec:3,lim:'VT ±0,5 % · TP ±5 %'},
    {id:'dos',n:'Temps de dosage',sh:'Temps de dosage',u:'s',c:3.2,vt:.05*3.2,tp:.20*3.2,dec:2,lim:'VT ±5 % · TP ±20 %'},
    {id:'cyc',n:'Temps de cycle',sh:'Temps de cycle',u:'s',c:28,vt:.05*28,tp:null,dec:1,lim:'VT ±5 % · TP à définir'},
    {id:'reb',n:'Rebond de la vis au passage en maintien',sh:'Rebond de la vis',u:'mm',c:.8,vt:.05*.8,tp:null,dec:2,ind:true,lim:'Plage illustrative ±5 %'},
    {id:'pic',n:'Pic de pression au seuil d’alimentation',sh:'Pic de pression',u:'bar',c:620,vt:.05*620,tp:null,dec:0,ind:true,lim:'Plage illustrative ±5 %'},
    {id:'vis',n:'Viscosité apparente',sh:'Viscosité apparente',u:'indice',c:100,vt:5,tp:null,dec:1,ind:true,lim:'Plage illustrative ±5 %'}
  ];
  const ROLE={imp:'Origine',ind:'Variation induite',cons:'Dérive consécutive',prop:'Dérive propagée'};
  const LAG={imp:0,ind:1,cons:2,prop:3};          // cycles de retard, illustratifs
  // Sens repris de la matrice du 15 décembre 2026, scénarios 1, 3 et 5. [rôle, sens]
  const SCEN=[
    {id:'s1',n:'Température matière en hausse',o:'tma',e:{tma:['imp',1],com:['ind',-1],mat:['prop',1],dos:['ind',-1],reb:['prop',-1],vis:['ind',-1]}},
    {id:'s3',n:'Température outillage en hausse',o:'tmo',e:{tmo:['imp',1],com:['ind',-1],mat:['prop',1],dos:['prop',-1],reb:['prop',-1],vis:['ind',-1]}},
    {id:'s5',n:'Pression de commutation en hausse',o:'com',e:{com:['imp',1],mat:['ind',-1],dos:['cons',-1],reb:['ind',1]}}
  ];
  const REF_N=30,PREFILL=40,LAMBDA=.25,RATE=.16,CAP_O=2,CAP_L=1.15,ON=.6,OFF=.35,SIG=3.5,FADE=6,KEEP=120;
  const scen=id=>SCEN.find(s=>s.id===id);
  function gauss(rnd){let z;do{z=Math.sqrt(-2*Math.log(1-rnd()))*Math.cos(2*Math.PI*rnd());}while(Math.abs(z)>2.4);return z;}
  function offset(s,m){
    const d=s.drift;if(!d)return 0;const e=d.scen.e[m.id];if(!e)return 0;
    const t=(d.stop==null?s.cycle:d.stop)-d.start-LAG[e[0]];
    let k=Math.min(e[0]==='imp'?CAP_O:CAP_L,RATE*Math.max(0,t));
    if(d.stop!=null)k*=Math.max(0,1-(s.cycle-d.stop)/FADE);
    return e[1]*k*m.vt;
  }
  function level(s,m){
    const r=s.ref[m.id];if(r==null)return 'ok';const a=Math.abs(s.hist[m.id].at(-1)-r);
    if(m.tp!=null&&a>m.tp)return 'tp';if(a>m.vt)return 'vt';return s.dir[m.id]?'trend':'ok';
  }
  function score(sc,dir){
    let hits=0,contra=0;const total=Object.keys(sc.e).length;
    MEAS.forEach(m=>{const e=sc.e[m.id],o=dir[m.id];if(e&&o===e[1])hits++;else if(o!==0)contra++;});
    return {scen:sc,hits,total,contra};
  }
  function read(s){
    const scores=SCEN.map(sc=>score(sc,s.dir)).sort((a,b)=>(b.hits-b.contra)-(a.hits-a.contra)||b.hits-a.hits);
    return {scores,active:MEAS.filter(m=>s.dir[m.id]!==0).length};
  }
  function step(s,rnd){
    s.cycle++;
    MEAS.forEach(m=>{
      const x=m.c+offset(s,m)+gauss(rnd)*m.vt/SIG,h=s.hist[m.id],e=s.ew[m.id],p=e.at(-1);
      h.push(x);e.push(p==null?x:LAMBDA*x+(1-LAMBDA)*p);
      if(h.length>KEEP){h.shift();e.shift();}
      if(s.cycle===REF_N)s.ref[m.id]=h.reduce((a,b)=>a+b,0)/h.length;
      const r=s.ref[m.id];if(r==null)return;
      const dev=(e.at(-1)-r)/m.vt,cur=s.dir[m.id];
      if(cur===0&&Math.abs(dev)>ON){s.dir[m.id]=dev>0?1:-1;s.order.push({id:m.id,cycle:s.cycle});}
      else if(cur!==0&&Math.abs(dev)<OFF){s.dir[m.id]=0;s.order=s.order.filter(o=>o.id!==m.id);}
    });
    const R=read(s),b=R.scores[0];
    s.stable=(s.drift&&s.drift.stop==null&&b.hits===b.total&&b.contra===0)?s.stable+1:0;
    if(s.stable>=2&&!s.concl)s.concl={id:b.scen.id,cycle:s.cycle,first:s.order[0]?{...s.order[0]}:null};
    if(s.drift&&s.drift.stop!=null&&s.cycle-s.drift.stop>FADE&&R.active===0){s.drift=null;s.concl=null;s.order=[];}
    return R;
  }
  function create(rnd){
    const s={cycle:0,hist:{},ew:{},ref:{},dir:{},order:[],drift:null,stable:0,concl:null};
    MEAS.forEach(m=>{s.hist[m.id]=[];s.ew[m.id]=[];s.dir[m.id]=0;});
    for(let i=0;i<PREFILL;i++)step(s,rnd);
    return s;
  }
  function launch(s,id){if(s.drift)return false;s.drift={scen:scen(id),start:s.cycle,stop:null};s.concl=null;s.stable=0;s.order=[];return true;}
  function stop(s){if(s.drift&&s.drift.stop==null){s.drift.stop=s.cycle;return true;}return false;}
  return {MEAS,ROLE,SCEN,scen,create,step,read,level,launch,stop};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=VPSignature;
