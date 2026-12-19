/* Signature croisée · affichage (19 décembre 2026)
   Lit l'état du moteur (signature-croisee-moteur.js) et dessine la console, la lecture, les tuiles et la matrice.
   Aucun calcul métier ici. Rien n'est enregistré : tout repart de zéro au rechargement. */
(function(){
  'use strict';
  var V=window.VPSignature;if(!V)return;
  const $=id=>document.getElementById('sgc-'+id);
  const MEAS=V.MEAS,ROLE=V.ROLE,SCEN=V.SCEN,NB='\u00a0';
  const fmt=(v,d)=>Number(v).toLocaleString('fr-FR',{minimumFractionDigits:d,maximumFractionDigits:d});
  const ARW={1:'↑','-1':'↓',0:'–'};
  const SENS={1:'en hausse','-1':'en baisse'};
  const W=48,TICK=800;
  let S=V.create(Math.random),R=V.read(S),sel='s1',timer=null,last={};

  function put(id,html){if(last[id]!==html){last[id]=html;$(id).innerHTML=html;}}

  /* ----- structure fixe ----- */
  $('scen').innerHTML=SCEN.map(s=>`<button type="button" data-s="${s.id}" aria-pressed="${s.id===sel}">${s.n}</button>`).join('');
  const tile=m=>`<article class="sgc-tile" id="sgc-t-${m.id}"><p class="sgc-tn">${m.n}</p><p class="sgc-val"><b id="sgc-v-${m.id}"></b> <span>${m.u}</span></p><svg id="sgc-g-${m.id}" viewBox="0 0 160 52" preserveAspectRatio="none" role="img" aria-label="Courbe cycle par cycle, ${m.n}"></svg><p class="sgc-st" id="sgc-s-${m.id}"></p><span class="sgc-role" id="sgc-r-${m.id}" hidden></span><p class="sgc-lim">${m.lim.replace(/ (%|°C)/g,NB+'$1')}</p></article>`;
  $('tiles-m').innerHTML=MEAS.filter(m=>!m.ind).map(tile).join('');
  $('tiles-i').innerHTML=MEAS.filter(m=>m.ind).map(tile).join('');

  /* ----- courbes ----- */
  function spark(m,lvl){
    const h=S.hist[m.id].slice(-W),e=S.ew[m.id].slice(-W),r=S.ref[m.id],span=3.2*m.vt;
    const y=v=>Math.max(2,Math.min(50,26-(v-r)/span*24)).toFixed(1),x=(i,n)=>((i+W-n)*154/(W-1)).toFixed(1);
    const pts=a=>a.map((v,i)=>x(i,a.length)+','+y(v)).join(' ');
    const top=26-m.vt/span*24,yl=y(h.at(-1));
    return `<rect class="sgc-band" x="0" y="${top.toFixed(1)}" width="160" height="${(52-2*top).toFixed(1)}"></rect><line class="sgc-ref" x1="0" x2="160" y1="26" y2="26"></line><polyline class="sgc-raw" points="${pts(h)}"></polyline><polyline class="sgc-ew" points="${pts(e)}"></polyline><line class="sgc-dot is-${lvl}" x1="153.9" x2="154" y1="${yl}" y2="${yl}"></line>`;
  }
  const STXT={ok:()=>'Dans sa zone',trend:d=>'Tendance '+SENS[d],vt:d=>'Hors variation technique, '+SENS[d],tp:d=>'Hors tolérance processus, '+SENS[d]};

  function drawTiles(){
    const sc=S.concl?V.scen(S.concl.id):null;
    MEAS.forEach(m=>{
      const lvl=V.level(S,m),x=S.hist[m.id].at(-1),d=S.dir[m.id]||(x>S.ref[m.id]?1:-1);
      $('v-'+m.id).textContent=fmt(x,m.dec);
      $('g-'+m.id).innerHTML=spark(m,lvl);
      $('s-'+m.id).textContent=STXT[lvl](d);
      const role=sc&&sc.e[m.id]?sc.e[m.id][0]:null,el=$('r-'+m.id);
      $('t-'+m.id).className='sgc-tile is-'+lvl+(role?' is-'+role:'');
      el.hidden=!role;if(role){el.className='sgc-role sgc-b-'+role;el.textContent=ROLE[role];}
    });
  }

  /* ----- lecture ----- */
  const plural=(n,one,many)=>n+' '+(n>1?many:one);
  function others(sc){
    const c={ind:0,cons:0,prop:0};Object.values(sc.e).forEach(e=>{if(c[e[0]]!=null)c[e[0]]++;});
    const p=[];if(c.ind)p.push(plural(c.ind,'variation induite','variations induites'));
    if(c.cons)p.push(plural(c.cons,'dérive consécutive','dérives consécutives'));
    if(c.prop)p.push(plural(c.prop,'dérive propagée','dérives propagées'));
    return p.join(', ');
  }
  function scoresHTML(){
    const best=R.scores[0];
    return '<ul class="sgc-scores">'+R.scores.map(s=>`<li class="${s===best&&s.hits>0?'is-best':''}"><span class="sgc-n">${s.scen.n}</span><span class="sgc-cnt">${s.hits} sur ${s.total}${s.contra?` <small>· ${plural(s.contra,'contraire','contraires')}</small>`:''}</span><span class="sgc-meter"><i style="width:${Math.round(100*s.hits/s.total)}%"></i></span></li>`).join('')+'</ul>';
  }
  function drawVerdict(){
    const d=S.drift,v=$('verdict'),K='<p class="sgc-k">Lecture de la signature</p>';let h;
    if(!d){
      h=K+`<h2>Aucune dérive <em>en cours.</em></h2><p class="sgc-lead">Les dix valeurs restent dans leur variation technique. Choisissez un scénario, puis lancez la dérive.</p>`;
    }else if(d.stop!=null){
      h=K+`<h2>Retour <em>à la référence.</em></h2><p class="sgc-lead">La dérive simulée s’efface. Les valeurs reviennent dans leur zone en quelques cycles.</p>`;
    }else if(S.concl){
      const sc=V.scen(S.concl.id),o=MEAS.find(m=>m.id===sc.o),f=S.concl.first,fm=f&&MEAS.find(m=>m.id===f.id);
      const n=Object.keys(sc.e).length;
      const first=fm?`Première valeur sortie de sa zone${NB}: ${fm.n}, au cycle ${f.cycle}.`+(fm.id===sc.o?'':' C’était un symptôme, pas l’origine.'):'';
      h=`<p class="sgc-k">Origine la plus cohérente · cycle ${S.concl.cycle}</p><h2>${o.n}, <em>${SENS[sc.e[sc.o][1]]}.</em></h2><p class="sgc-lead">${n} valeurs en écart, une seule origine. Les ${n-1} autres en découlent${NB}: ${others(sc)}.</p><p class="sgc-sub">${first} Toutes restent dans la tolérance processus${NB}: c’est une alerte préventive, pas un rebut. À vérifier par le régleur avant toute action.</p>${scoresHTML()}`;
    }else if(R.active===0){
      h=K+`<h2>Dérive lancée <em>au cycle ${d.start}.</em></h2><p class="sgc-lead">Rien de visible pour l’instant${NB}: chaque valeur est encore dans sa zone.</p>`;
    }else{
      h=K+`<h2>${plural(R.active,'valeur','valeurs')} en écart. <em>D’où cela part-il${NB}?</em></h2><p class="sgc-lead">La signature se complète cycle après cycle. Chaque scénario compte les variations attendues déjà observées.</p>${scoresHTML()}`;
    }
    v.className='sgc-verdict'+(S.concl&&d&&d.stop==null?' is-done':'');
    put('verdict',h);
  }

  /* ----- matrice ----- */
  function drawMatrix(){
    const head=`<div class="sgc-cells is-gh"><span>7 mesures de la presse</span><span>3 indicateurs</span></div><div class="sgc-cells is-ch">${MEAS.map(m=>`<span>${m.sh}</span>`).join('')}</div>`;
    const obs=`<div class="sgc-row is-obs"><div class="sgc-rl"><span>Observé sur la presse</span><small>${plural(R.active,'écart','écarts')}</small></div><div class="sgc-cells">${MEAS.map(m=>{const o=S.dir[m.id];return `<span class="sgc-c${o?' is-on':''}" title="${m.n}">${ARW[o]}</span>`;}).join('')}</div></div>`;
    const rows=SCEN.map(sc=>{
      const s=R.scores.find(x=>x.scen===sc);
      return `<div class="sgc-row"><div class="sgc-rl"><span>${sc.n}</span><small>${s.hits} sur ${s.total}</small></div><div class="sgc-cells">${MEAS.map(m=>{
        const e=sc.e[m.id],o=S.dir[m.id];
        if(e)return o!==0&&o!==e[1]?`<span class="sgc-c is-contra" title="${m.n}${NB}: sens contraire">${ARW[e[1]]}</span>`:`<span class="sgc-c is-exp is-${e[0]}${o===e[1]?' is-hit':''}" title="${m.n}${NB}: ${ROLE[e[0]]}">${ARW[e[1]]}</span>`;
        return o!==0?`<span class="sgc-c is-contra" title="${m.n}${NB}: variation non attendue">${ARW[o]}</span>`:`<span class="sgc-c" title="${m.n}">–</span>`;
      }).join('')}</div></div>`;
    }).join('');
    put('mx',head+obs+rows);
  }

  /* ----- console ----- */
  function drawConsole(){
    const d=S.drift,busy=!!d,fading=d&&d.stop!=null;
    $('cycle').textContent='Cycle '+S.cycle;
    const st=$('state'),warn=R.active>0;
    st.className='sgc-state'+(warn?' is-warn':'');
    st.lastElementChild.textContent=warn?(R.active>1?R.active+' valeurs en écart':'1 valeur en écart'):(busy&&!fading?'Dérive en cours':'Production stable');
    const go=$('go');go.disabled=!!fading;
    go.textContent=fading?'Retour en cours…':busy?'Revenir à la référence':'Lancer la dérive';
    $('scen').querySelectorAll('button').forEach(b=>{b.disabled=busy;b.setAttribute('aria-pressed',b.dataset.s===sel);});
  }

  function draw(){drawConsole();drawVerdict();drawTiles();drawMatrix();}
  function tick(){R=V.step(S,Math.random);draw();}
  function run(on){if(timer){clearInterval(timer);timer=null;}if(on)timer=setInterval(tick,TICK);$('pause').textContent=on?'Pause':'Reprendre';}

  $('scen').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;sel=b.dataset.s;drawConsole();});
  $('go').addEventListener('click',()=>{if(S.drift)V.stop(S);else V.launch(S,sel);if(!timer)run(true);draw();});
  $('pause').addEventListener('click',()=>run(!timer));

  draw();run(true);
})();
