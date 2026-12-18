{
/* ================= dates ================= */
const TODAY=new Date();TODAY.setHours(0,0,0,0);
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const addD=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
const pd=s=>{const[a,b,c]=String(s).split('-').map(Number);return new Date(a,(b||1)-1,c||1)};
const MON0=addD(TODAY,-((TODAY.getDay()+6)%7));
const monOf=k=>addD(MON0,7*k);
const weekNo=m=>{const th=addD(m,3);return 1+Math.floor(Math.round((th-new Date(th.getFullYear(),0,1))/864e5)/7)};
const fr=(v,d=0)=>Number(v||0).toLocaleString('fr-FR',{minimumFractionDigits:d,maximumFractionDigits:d});
const frh=v=>fr(v,Math.round(num(v)*10)%10?1:0);
const eur=v=>fr(v,0)+' €';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dfr=s=>s?pd(s).toLocaleDateString('fr-FR',{weekday:'short',day:'numeric',month:'short'}):'';
const dcourt=s=>s?pd(s).toLocaleDateString('fr-FR',{day:'numeric',month:'short'}):'';
const $=id=>document.getElementById(id);
const num=v=>{const x=parseFloat(String(v??'').replace(/\s/g,'').replace(',','.'));return isFinite(x)?x:0};
const nid=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
/* contrat sur 4,5 jours : vendredi matin (5 h par défaut), le reste réparti du lundi au jeudi. 35 h par défaut */
const CAP0=35;const capVen=t=>{const c=(t&&t.cap)||CAP0;return Math.min(c,t&&t.ven!=null&&t.ven!==''?num(t.ven):5)};
const capDay=(date,t)=>{const w=pd(date).getDay();const c=(t&&t.cap)||CAP0,v=capVen(t);return w>=1&&w<=4?(c-v)/4:w===5?v:0};

/* ================= stockage partagé ================= */
const COLS=['zones','lycees','techs','dossiers','taches','affect','conges','heures','cfg','plans','points','docs','constats','rdv'];
const D={};COLS.forEach(c=>D[c]=new Map());
let db=null,mode='wait',syncErr='';const timers=new Map(),pend=new Map();
const all=c=>[...D[c].entries()].map(([id,v])=>({id,...v}));
const get=(c,id)=>{const v=id&&D[c].get(id);return v?{id,...v}:null};
const mut=(c,id)=>structuredClone(get(c,id));
function saveLocal(){if(mode!=='local')return;try{const o={};COLS.forEach(c=>o[c]=Object.fromEntries(D[c]));localStorage.setItem('sbe-v2',JSON.stringify(o))}catch(e){syncErr='Mémoire du navigateur pleine : la dernière modification n’est pas enregistrée. Retirez des photos ou utilisez la version en ligne.';setTimeout(paintNav)}}
function put(c,o,delay=0){const{id,...raw}=o;let data;try{data=JSON.parse(JSON.stringify(raw,(k,v)=>v===undefined||(typeof v==='number'&&!isFinite(v))?null:v))}catch(e){data=raw}D[c].set(id,data);const k=c+'/'+id;
 if(mode==='db'){pend.set(k,data);clearTimeout(timers.get(k));timers.set(k,setTimeout(()=>{timers.delete(k);db.doc(k).set(pend.get(k)).then(()=>{pend.delete(k);if(syncErr){syncErr='';paintNav()}}).catch(err=>{pend.delete(k);syncErr='Écriture refusée ('+c+') : '+(err&&err.message||err);console.error('db write',k,err);paintNav()})},delay))}
 else saveLocal()}
function del(c,id){D[c].delete(id);const k=c+'/'+id;clearTimeout(timers.get(k));pend.delete(k);if(mode==='db')db.doc(k).delete().catch(()=>{});else saveLocal()}
const cfg=()=>get('cfg','main')||{id:'main',seuils:{o:3,r:5},mesZones:[]};

const LOGO='data:image/png;base64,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cory8Wr5S6fttyYd5WSvCbfr9uOieYcy9yvvlA/TM17vz6dRYec0+/k6Z/vQ9/vh/R+4o3P2DF56MtZyDdZFXBibtPNm3mSTgQhgZE3mvPMIeYM79mnivA0Td9rEmvOpmXWODfLGjJQgYh1x3p4TE8c5Z1M95nTe7sR89YRus0l/M44LZECQU11gMWWQJLX/voNJVSA8zPYxkCtUda7ZoQrhdnUlkKx0zXIMUuTUpmcUqSrI7f5d6X5LklMDBMBEqqOOEc3Sy46Cx3X/qb6I9kTdT8ycfSARSEC4wl8Ff5Wsn1nsNssr9ymYFCZlnUOqLuWKXaI8Ysoka7DmIvgQzDoGAB2CMzYZdASA8xZgwDnnbYCgQ9YRQJxPgXPAcNYAM1hz3ujM+3Siw5lsAjCA4GyCTQIImLQTBgmgiLHqKM7pTMcZfQBb7BFRzehpdOL2EX/keZYBmvV/4RDEtH+/GzcbQFWLRUE4AyACM5w6CQ8wUDWSAZhJlYvIW+rwn8mpAQpU8BkkvMJqSKoCCAi343aWFRCR8EAKJEh4AEE4R4DnNM9KwmDDbIgEdKSKhlIPnwHDZMwaJgUb5hScIW+zSaGjTkihSVmHncBfk3A6DpNwNs6sORkFNOchYKCjzn10DDDrduGuARtAs8kAgskXNOrygTYUs/8ggOcaihfLGOjqH4pmSXirux4dQveK3ePuypjrWR+0u5vWCe7G/OmeM4QPlClCc+PzhOwMfyFXCxbIgIQDUpABQCRLIEGyBBC5/SQDyDKpOqkSVI2kT04/hEOyBOGT9CE8EgGkD+kRuYX0A0kiByRm2f+7GqY7oNIdX+UtD0SNccEJ6xZMwnmrEyikI3DGeRucs26DNZsUnMNkM5Q2BzndZ8156r0TLtpFCyYT0UEsznzQZoa517NNqPlNcwku5K5eJNfsoGcIz4riAmA0I5lhO08wFohd44WzO8W02VOCnILGJEsQDmSJhAMZkPAgA5IlCI9UhYXv+LV4T6Ky7d8yv/pW3IYUvVPLemcsEEiJubknizdz9p8LXcOWD1ZCHp4Jd2nuiv0DnGfbZA8oZGY7ABmsYXSx52Ke6B2f11X6jEK8D4qUgCso415+O16MOTNRdxYWTy/aL53qc1lNNPcNmm/wUkQOq44VdOmBbxYWFgsbMHjRaxlgW+jJwgK22pqFhSWhhYWFJaGFhSWhhYWFJaGFhSWhhYWFJaGFhSWhhYWFJaGFhSWhhYWFJaGFhSWhhYWFJaGFhSWhhYWFJaGFhSWhhYWFJaGFhSWhhYWFJaGFhSWhhYWFJaGFhSWhhYWFJaGFhSWhhYWFJaGFxdMLihmGYRhky+BbWOCoHk9eUE+5DhwPpRzSCkULi6NLQkchcKHu34obf4l2DGFJaGFxdEmoJEYm8f8DxQhPCVsJmG8AAAAASUVORK5CYII=';
/* zones et lycées chargés au premier lancement de la version hors ligne (clé USB) */
const DEPART={"zones": {"za": {"nom": "Ouest A (85)", "ordre": 1}, "zc": {"nom": "Ouest C (82)", "ordre": 2}}, "lycees": {"l01": {"nom": "Adam de Craponne", "ville": "Salon-de-Provence", "zone": "za", "contact": "", "consignes": ""}, "l02": {"nom": "Arthur Rimbaud", "ville": "Istres", "zone": "za", "contact": "", "consignes": ""}, "l03": {"nom": "Maurice Genevoix", "ville": "Marignane", "zone": "za", "contact": "", "consignes": ""}, "l04": {"nom": "Paul Langevin", "ville": "Martigues", "zone": "za", "contact": "", "consignes": ""}, "l05": {"nom": "Jean Lurçat", "ville": "Martigues", "zone": "za", "contact": "", "consignes": ""}, "l06": {"nom": "Jean Cocteau", "ville": "Miramas", "zone": "za", "contact": "", "consignes": ""}, "l07": {"nom": "Jean Moulin", "ville": "Port-de-Bouc", "zone": "za", "contact": "", "consignes": ""}, "l08": {"nom": "Charles Mongrand", "ville": "Port-de-Bouc", "zone": "za", "contact": "", "consignes": ""}, "l09": {"nom": "De l'Empéri", "ville": "Salon-de-Provence", "zone": "za", "contact": "", "consignes": ""}, "l10": {"nom": "Les Alpilles", "ville": "Saint-Rémy-de-Provence", "zone": "za", "contact": "", "consignes": ""}, "l11": {"nom": "Aérodrome Mazet de Romanin", "ville": "Saint-Rémy-de-Provence", "zone": "za", "contact": "", "consignes": ""}, "l12": {"nom": "Aérodrome Berre la Fare", "ville": "Berre-l'Étang", "zone": "za", "contact": "", "consignes": ""}, "l13": {"nom": "Les Ferrages", "ville": "Saint-Chamas", "zone": "za", "contact": "", "consignes": ""}, "l14": {"nom": "Louis Blériot", "ville": "Marignane", "zone": "za", "contact": "", "consignes": ""}, "l15": {"nom": "Latécoère", "ville": "Istres", "zone": "za", "contact": "", "consignes": ""}, "l16": {"nom": "Les Alpilles", "ville": "Miramas", "zone": "za", "contact": "", "consignes": ""}, "l17": {"nom": "CFA Rol Tanguy", "ville": "Port-de-Bouc", "zone": "za", "contact": "", "consignes": ""}, "l18": {"nom": "La Ricarde", "ville": "L'Isle-sur-la-Sorgue", "zone": "zc", "contact": "", "consignes": ""}, "l19": {"nom": "Alphonse-Benoît", "ville": "L'Isle-sur-la-Sorgue", "zone": "zc", "contact": "", "consignes": ""}, "l20": {"nom": "Paul Vincensini", "ville": "Vedène", "zone": "zc", "contact": "", "consignes": ""}, "l21": {"nom": "Domaine d'Eguilles", "ville": "Vedène", "zone": "zc", "contact": "", "consignes": ""}, "l22": {"nom": "Régional Montesquieu", "ville": "Sorgues", "zone": "zc", "contact": "", "consignes": ""}, "l23": {"nom": "Viti-vinicole", "ville": "Orange", "zone": "zc", "contact": "", "consignes": ""}, "l24": {"nom": "Louis Giraud", "ville": "Carpentras", "zone": "zc", "contact": "", "consignes": ""}, "l25": {"nom": "Jean-Henri Fabre", "ville": "Carpentras", "zone": "zc", "contact": "", "consignes": ""}, "l26": {"nom": "Victor Hugo", "ville": "Carpentras", "zone": "zc", "contact": "", "consignes": ""}, "l27": {"nom": "De l'Arc", "ville": "Orange", "zone": "zc", "contact": "", "consignes": ""}, "l28": {"nom": "De l'Argensol", "ville": "Orange", "zone": "zc", "contact": "", "consignes": ""}, "l29": {"nom": "Aristide Briand", "ville": "Orange", "zone": "zc", "contact": "", "consignes": ""}, "l30": {"nom": "Ferdinand Revoul", "ville": "Valréas", "zone": "zc", "contact": "", "consignes": ""}, "l31": {"nom": "Lucie Aubrac", "ville": "Bollène", "zone": "zc", "contact": "", "consignes": ""}, "l32": {"nom": "Stéphane Hessel", "ville": "Vaison-la-Romaine", "zone": "zc", "contact": "", "consignes": ""}}, "cfg": {"main": {"seuils": {"o": 3, "r": 5}, "mesZones": ["za", "zc"]}}};
async function initStore(){
 let to;const fallback=()=>{if(mode!=='wait')return;mode='local';try{const o=JSON.parse(localStorage.getItem('sbe-v2')||'{}');COLS.forEach(c=>{for(const[k,v]of Object.entries(o[c]||{}))D[c].set(k,v)})}catch(e){}
  if(!D.lycees.size){for(const[c,o]of Object.entries(DEPART))for(const[k,v]of Object.entries(o))if(!D[c].has(k))D[c].set(k,v);saveLocal()}render()};
 if(!window.claude||!window.claude.use){fallback();return}
 to=setTimeout(fallback,10000);
 try{db=await window.claude.use('db')}catch(e){db=null}
 if(!db){clearTimeout(to);fallback();return}
 window.claude.use('assets').then(a=>{assets=a}).catch(()=>{});
 let n=0;
 COLS.forEach(c=>db.collection(c).onSnapshot(snap=>{clearTimeout(to);const m=new Map();
  snap.docs.forEach(d=>m.set(d.id??(d.ref&&d.ref.id),d.data()));
  for(const[k,v]of pend)if(k.startsWith(c+'/'))m.set(k.slice(c.length+1),v);
  if(c==='constats'&&mode==='db')try{trWatch(D[c],m)}catch(e){console.error(e)}
  D[c]=m;if(mode!=='db'){if(++n>=COLS.length){mode='db';setTimeout(()=>{all('dossiers').forEach(d=>{const P=d.panier||[];if(P.length&&!P.some(cmdPend))cmdTask(d.id,true)});try{importDevis()}catch(e){console.error(e)}all('affect').forEach(a=>{const d=get('dossiers',a.doss);if(d&&!a.lib){const x=mut('affect',a.id);x.lib=lyc(d.lyc).nom+' · '+(d.objet||'');put('affect',x)}});},1500);render()}}else schedule()},
 err=>{clearTimeout(to);syncErr=String(err&&err.message||err);if(mode==='wait'){mode='db';render()}else paintNav()}));
}
let rq=0,later=false;
function schedule(){if(rq)return;rq=requestAnimationFrame(()=>{rq=0;const a=document.activeElement;
 if($('dlg').open&&ui.pt&&!(a&&a.closest('dialog')&&a.matches('input,textarea,select')))repaintPoint();
 if(a&&a.closest('main')&&a.matches('input,textarea,select')||$('dlg').open||sigBusy||viewBusy){later=true;paintNav();return}render()})}
document.addEventListener('focusout',()=>{if(later)setTimeout(()=>{const a=document.activeElement;if(!(a&&a.closest('main')&&a.matches('input,textarea,select'))&&!$('dlg').open){later=false;render()}},50)});

/* ================= métier ================= */
const STEPS=['Demande','Visite','Devis envoyé','Devis accepté','À programmer','En cours','Terminée','PV signé'];
const AUTOC=['Consignation / mise hors tension vérifiée','Matériel posé conforme au devis','Serrage des connexions contrôlé','Essais de fonctionnement réalisés','Repérage et étiquetage faits','Zone de travail nettoyée, déchets évacués','Client informé du fonctionnement'];
const zones=()=>all('zones').sort((a,b)=>(a.ordre||0)-(b.ordre||0)||a.nom.localeCompare(b.nom));
const zone=id=>get('zones',id)||{nom:'Sans zone'};
const lyc=id=>get('lycees',id)||{nom:'—',ville:'',zone:''};
const techs=()=>all('techs').filter(t=>t.actif!==false).sort((a,b)=>(a.st?1:0)-(b.st?1:0)||a.nom.localeCompare(b.nom));
const tech=id=>get('techs',id);
const tnom=t=>t?t.nom+(t.st?' (ST)':''):'';
const dzone=d=>lyc(d.lyc).zone;
const mine=z=>{const m=cfg().mesZones||[];return !m.length||m.includes(z)};
/* taux FAPV (en % du prix de vente), modifiables par dossier comme dans l'onglet FAPV d'Excel */
const FTAUX=[['tcc','Encadrant (CDT)',14],['tra','Responsable d’affaires',6],['tet','Bureau d’études',1],['tfd','Frais divers (étude 1,5 + directeur 2 + agence 2)',5.5],['tfg','Frais généraux (holding, DR, DOP, DEX, RA)',21.2]];
const FTHINT={tcc:'Fiche : minimum 14 %',tra:'Fiche : minimum 6 %',tet:'Fiche : 1 %, ou 6 % si étude nécessaire'};
/* autres postes de la fiche, comptés à 1,00 (sans rendement) */
const FAUTRES=[['moy','Moyens de chantier : échafaudage, baraques (€)'],['fch','Frais de chantier : installation, nacelle, assurance, bureau de contrôle, transport… (€)'],['hdv','Heures frais de devis / études (66 €/h)']];
const FTED=['tcc','tra','tet']; /* seuls ces taux se règlent ; frais divers et frais généraux restent ceux de la fiche */
const ftx=(f,k)=>FTED.includes(k)&&f&&f[k]!=null&&f[k]!==''?f[k]:FTAUX.find(x=>x[0]===k)[2];
function fapv(f){if(!f||!f.pv)return null;
 const ps=(f.pan||0)*1.2,mo=((f.hc||0)*50+(f.hch||0)*56)*1.2,sst=(f.sts||[]).reduce((a,x)=>a+(x&&x.mt||0)*(x&&x.coef||1),0)+(f.st||0),au=sst+(f.moy||0)+(f.fch||0)+(f.hdv||0)*66,st=mo+(f.fo||0)+ps+au,pct=(ftx(f,'tcc')+ftx(f,'tra')+ftx(f,'tet')+ftx(f,'tfd'))/100,fg=ftx(f,'tfg')/100;
 const prc=st+f.pv*pct,mb=f.pv-prc,mbp=mb/f.pv*100,k=1-pct-fg;
 return {mo,ps,au,sst,fo:f.fo||0,enc:f.pv*(ftx(f,'tcc')+ftx(f,'tra'))/100,etu:f.pv*ftx(f,'tet')/100,fdiv:f.pv*ftx(f,'tfd')/100,fgen:f.pv*fg,st,prc,mb,mbp,mn:f.pv-prc-f.pv*fg,mnp:(f.pv-prc-f.pv*fg)/f.pv*100,ok:mbp>=21.2-1e-9,pvMin:st/k,hMax:Math.max(0,(f.pv*k-(f.fo||0)-ps-au-(f.hch||0)*56*1.2)/60)}}
const hEst=d=>d.hEst||(d.fapv?(d.fapv.hc||0)+(d.fapv.hch||0):0);
const hPlan=id=>all('affect').filter(a=>a.doss===id).reduce((s,a)=>s+(a.h||0),0);
const tVis=t=>{if(t.des&&pd(t.des)>TODAY)return false;if(!t.done&&t.titre==='Devis à relancer'){const d=get('dossiers',t.doss);if(d&&d.etape<2)return false}return true};
const relanceDate=s=>{const x=pd(s);x.setMonth(x.getMonth()+1);return iso(x)};
function devisEnvoye(d,on){const rel=all('taches').filter(t=>t.doss===d.id&&!t.done&&t.titre==='Devis à relancer');rel.forEach(t=>del('taches',t.id));
 if(on){d.devisEnv=iso(TODAY);if(d.etape<2)d.etape=2;all('taches').filter(t=>t.doss===d.id&&!t.done&&t.titre==='Devis à faire').forEach(t=>{const x=mut('taches',t.id);x.done=true;put('taches',x)});
  const r=relanceDate(d.devisEnv);put('taches',{id:nid('k'),titre:'Devis à relancer',doss:d.id,type:'Devis',cree:r,des:r,ech:'',done:false})}
 else{delete d.devisEnv;if(d.etape===2)d.etape=1}}
function urg(t){if(t.done)return 'n';const s=cfg().seuils||{o:3,r:5},a=Math.round((TODAY-pd(t.cree))/864e5);
 if(t.ech&&pd(t.ech)<TODAY)return 'r';return a>=s.r?'r':a>=s.o?'o':'g'}
const UL={r:'Urgent',o:'À surveiller',g:'Dans les temps',n:'Fait'};
const ageTxt=t=>{const a=Math.round((TODAY-pd(t.cree))/864e5);return a<=0?'aujourd’hui':a===1?'hier':`il y a ${a} j`};
function cmdTask(did,fait){const T=all('taches').filter(t=>t.doss===did&&/^commande à passer/i.test(t.titre));
 if(fait)T.filter(t=>!t.done).forEach(t=>{const x=mut('taches',t.id);x.done=true;x.fait=iso(TODAY);put('taches',x)});
 else if(!T.some(t=>!t.done)){const k=T.find(t=>t.done);if(k){const x=mut('taches',k.id);x.done=false;put('taches',x)}else addTask('Commande à passer',did,'Commande')}}
const cmdPend=p=>p.st==='afaire'||p.st==='partiel';
const cmdMaj=d=>{const P=d.panier||[];if(!P.length)return;cmdTask(d.id,!P.some(cmdPend))};
const addTask=(titre,doss,type,ech)=>put('taches',{id:nid('k'),titre,doss:doss||'',type:type||'Divers',cree:iso(TODAY),ech:ech||'',done:false});
const STC={afaire:'À commander',partiel:'Partiellement commandé',commande:'Commandé',livre:'Livré'};
const stPill=s=>`<span class="pill ${s==='livre'?'p-g':s==='commande'?'p-b':s==='partiel'?'p-r':'p-o'}">${STC[s]||''}</span>`;
const resteHtml=p=>p.st==='partiel'&&p.reste?`<div class="reste">Reste à commander : ${esc(p.reste).replace(/\n/g,'<br>')}</div>`:'';
function dayLoad(t,date){const cg=all('conges').find(c=>c.tech===t.id&&c.date===date&&c.statut==='ok');const cap=capDay(date,t);
 return {cap,cg:!!cg,h:cg?cap:all('affect').filter(a=>a.tech===t.id&&a.date===date).reduce((s,a)=>s+(a.h||0),0)}}

/* ================= interface ================= */
let ui={dt:'apercu',plan:'',add:false,pt:null,pf:'actifs',gf:'actifs',gt:'',curDos:'',tf:'all',zf:'',ls:'',lf:'',sel:null,wk:0,pv:'semaine',cur:null,tv:'jour',msg:'',phoneTech:''};
let me;try{me=JSON.parse(localStorage.getItem('sbe-me')||'null')}catch(e){}
const setMe=v=>{me=v;try{localStorage.setItem('sbe-me',JSON.stringify(v))}catch(e){}};
const MQ='(max-width:700px), (pointer:coarse) and (max-width:1100px)';
let mobF=null;try{mobF=localStorage.getItem('sbe-mob')}catch(e){}
const setMobF=v=>{mobF=v;try{localStorage.setItem('sbe-mob',v)}catch(e){}};
const isMobile=()=>{const f=mobF;return f==='1'?true:f==='0'?false:window.matchMedia(MQ).matches};
const ROUTES={accueil:'Tableau de bord',agenda:'Mon agenda',taches:'Tâches',dossiers:'Dossiers',points:'Points terrain',lycees:'Zones et lycées',planning:'Planning et charge',equipe:'Équipe',commandes:'Commandes',stats:'Statistiques'};
const route=()=>location.hash.slice(1)||'accueil';
const go=h=>{if(location.hash.slice(1)===h)render();else location.hash=h};

function syncHtml(){return mode==='db'?(syncErr?`<div class="sync err"><i></i>${esc(syncErr).slice(0,80)}</div>`:`<div class="sync on"><i></i>Synchronisé · PC et téléphones${later?' (mise à jour en attente)':''}</div>`):mode==='local'?(syncErr?`<div class="sync err"><i></i>${esc(syncErr)}</div>`:'<div class="sync"><i></i>Version hors ligne : non reliée aux téléphones</div>'):'<div class="sync"><i></i>Connexion…</div>'}
function paintNav(){const r=route(),base=r.startsWith('dossier-')||r.startsWith('imprimer-')?'dossiers':r;
 document.body.classList.toggle('cm',cdtMob());
 if(me&&me.role==='tech'||cdtMob()){$('nav').innerHTML=`<a class="logo" href="#taches"><img src="${LOGO}" alt="spie batignolles"><span>/énergie</span></a>${syncHtml()}`;return}
 const nU=all('taches').filter(t=>tVis(t)&&urg(t)==='r').length,nD=all('dossiers').filter(d=>d.etape===0&&mine(dzone(d))).length,nC=all('dossiers').reduce((a,d)=>a+(d.panier||[]).filter(cmdPend).length,0);
 const nV=all('dossiers').filter(d=>mine(dzone(d))).reduce((a,d)=>a+trCount(d.id).a,0);const badge={taches:nU,dossiers:nD+nV,commandes:nC};
 $('nav').innerHTML=`<a class="logo" href="#taches"><img src="${LOGO}" alt="spie batignolles"><span>/énergie</span></a>${syncHtml()}`+Object.entries(ROUTES).map(([k,v])=>`<a href="#${k}" class="${base===k?'on':''}">${v}${badge[k]?`<b>${badge[k]}</b>`:''}</a>`).join('')+
 `<div class="who"><b>Conducteur de travaux</b><button class="mzbtn" data-a="meszones" title="Choisir mes zones">${(cfg().mesZones||[]).length?(cfg().mesZones.map(z=>esc(zone(z).nom)).join(' · ')):'Toutes les zones'} <span>✎ choisir</span></button><button class="btn sm gh" style="margin-top:10px;width:100%" data-a="whoami">Changer d’utilisateur</button><button class="btn sm gh" style="margin-top:6px;width:100%" data-mobmode="1">Version téléphone</button>${LOGOUT()}</div>`}

function zoneChips(){const z=zones().filter(x=>mine(x.id));if(z.length<2)return '';
 return `<button class="chip ${!ui.zf?'on':''}" data-zf="">Toutes mes zones</button>`+z.map(x=>`<button class="chip ${ui.zf===x.id?'on':''}" data-zf="${x.id}">${esc(x.nom)}</button>`).join('')}
const inZf=z=>mine(z)&&(!ui.zf||ui.zf===z);

/* ---------- Tâches ---------- */
function vTaches(){const cnt={r:0,o:0,g:0},wk=iso(addD(TODAY,7));
 const T=all('taches').filter(t=>{const d=get('dossiers',t.doss);return tVis(t)&&(!d||inZf(dzone(d)))});
 T.forEach(t=>{const u=urg(t);if(u in cnt)cnt[u]++});
 const L=T.filter(t=>ui.tf==='retard'?!t.done&&urg(t)==='r':ui.tf==='semaine'?!t.done&&t.ech&&t.ech<=wk:ui.tf==='faites'?t.done:!t.done);
 const rk={r:0,o:1,g:2,n:3};L.sort((a,b)=>rk[urg(a)]-rk[urg(b)]||a.cree.localeCompare(b.cree));
 return `<div class="head"><h1>Mes tâches</h1><button class="btn" data-a="mail">Coller un mail</button><button class="btn pri" data-a="newtask">+ Nouvelle tâche</button></div>
 <div class="grid g2"><div class="grid">
 <div class="grid g3"><div class="kpi" style="background:var(--r-l);color:var(--r)"><div>Urgent</div><div>${cnt.r}</div></div><div class="kpi" style="background:var(--o-l);color:var(--o)"><div>À surveiller</div><div>${cnt.o}</div></div><div class="kpi" style="background:var(--g-l);color:var(--g)"><div>Dans les temps</div><div>${cnt.g}</div></div></div>
 <div class="card"><div class="chips">${[['all','À faire'],['retard','Urgent'],['semaine','Échéance sous 7 jours'],['faites','Faites']].map(([k,v])=>`<button class="chip ${ui.tf===k?'on':''}" data-tf="${k}">${v}</button>`).join('')}</div><div class="chips">${zoneChips()}</div>
 ${L.map(t=>{const u=urg(t),d=get('dossiers',t.doss),l=d?lyc(d.lyc):null;
  return `<div class="task ${t.done?'done':''}"><input type="checkbox" aria-label="Marquer comme faite" data-done="${t.id}" ${t.done?'checked':''}>
  <div><div class="t">${esc(t.titre)}</div><div class="mut">${l?`${esc(l.nom)} · ${esc(zone(l.zone).nom)} · `:''}${esc(t.type)}${t.ech?' · échéance '+dfr(t.ech):''}</div></div>
  <div class="age"><span class="pill p-${u==='n'?'n':u}">${UL[u]}</span><div class="mut" style="text-align:center">${ageTxt(t)}</div></div>
  ${d?`<a class="btn sm gh" href="#dossier-${d.id}">Ouvrir</a>`:'<span></span>'}</div>`}).join('')||'<div class="empty">Aucune tâche ici.</div>'}
 <div class="note">Orange à ${cfg().seuils.o} j, rouge à ${cfg().seuils.r} j sans traitement · échéance dépassée = rouge. <button class="btn sm gh" data-a="seuils">Régler les délais</button></div></div></div>
 ${vCharge7()}</div>`}
function vCharge7(){const days=[0,1,2,3,4].map(i=>iso(addD(MON0,i)));const T=techs();
 return `<div class="card"><h2>Charge de l’équipe cette semaine</h2>${T.map(t=>{let h=0,c=0;days.forEach(d=>{const x=dayLoad(t,d);h+=x.h;c+=x.cap});const p=c?Math.round(h/c*100):0;
  return `<div style="margin-bottom:12px"><div class="row" style="justify-content:space-between"><b>${esc(t.nom)}</b>${t.st?' <span class="tag">ST</span>':''}<span class="mut">${fr(h,1)} / ${fr(c,0)} h</span></div><div class="meter"><span style="width:${Math.min(100,p)}%;${p>100?'background:var(--r)':''}"></span></div></div>`}).join('')||'<div class="mut">Ajoutez vos techniciens dans Équipe.</div>'}
 <a class="btn sm gh" href="#planning">Ouvrir le plan de charge</a></div>`}

/* ---------- Demandes (par zone) ---------- */
function vDemandes(){const D0=all('dossiers').filter(d=>d.etape<=2);
 return `<div class="head"><h1>Demandes par zone</h1><button class="btn" data-a="mail">Coller un mail</button><button class="btn pri" data-a="newdos">+ Nouvelle demande</button></div>
 <div class="chips">${zoneChips()}</div>
 ${zones().filter(z=>inZf(z.id)).map(z=>{const L=D0.filter(d=>dzone(d)===z.id).sort((a,b)=>(a.recu||a.cree).localeCompare(b.recu||b.cree));const h=L.reduce((s,d)=>s+hEst(d),0);
 return `<div class="card" style="margin-bottom:16px"><div class="zone-h"><h2 style="margin:0;flex:1">${esc(z.nom)}</h2><span class="pill p-o">${L.filter(d=>d.etape===0).length} nouvelle(s)</span><span class="pill p-n">${L.length} en cours · ${fr(h)} h estimées</span></div>
 <table class="stack" style="margin-top:8px;table-layout:fixed"><colgroup><col style="width:11%"><col style="width:31%"><col style="width:16%"><col style="width:13%"><col style="width:11%"><col style="width:9%"><col style="width:9%"></colgroup><thead><tr><th>Reçue</th><th>Objet</th><th>Demandeur</th><th>Étape</th><th>Échéance</th><th class="n">Heures est.</th><th></th></tr></thead><tbody>
 ${progGroups(L.map(d=>({d}))).map(([l,G])=>`<tr class="lgh"><td colspan="7"><b>${esc(l.nom)}</b> <span class="mut">${esc(l.ville||'')}</span><span class="tgn">${G.length}</span></td></tr>`+G.map(({d})=>`<tr><td data-l="Reçue">${dcourt(d.recu||d.cree)}</td><td data-l="Objet"><b>${esc(objCourt(d.objet,l))}</b></td><td data-l="Demandeur">${esc(d.demandeur)||'<span class="mut">—</span>'}</td><td data-l="Étape"><span class="pill ${['p-o','p-b','p-b'][d.etape]}">${STEPS[d.etape]}</span></td><td data-l="Échéance">${d.ech?dcourt(d.ech):'—'}</td><td class="n" data-l="Heures">${hEst(d)?fr(hEst(d))+' h':'—'}</td><td><a class="btn sm gh" href="#dossier-${d.id}">Ouvrir</a></td></tr>`).join('')).join('')||'<tr><td colspan="7" class="empty">Aucune demande en cours sur cette zone.</td></tr>'}</tbody></table></div>`}).join('')||'<div class="card empty">Créez d’abord vos zones dans « Zones et lycées ».</div>'}`}

/* import ponctuel : devis déjà envoyés (chrono devis 2026) */
const IMP_DEVIS=[
['2026F-0605','2026-09-22','Julien CALVO','ING Conseils','emperi','Visiophonie',23650.98],
['2026F-0611','2026-08-14','Julien CALVO','ING Conseils','rol tanguy','Relamping RDC',13709.27],
['2026F-0615','2026-08-14','Julien CALVO','ING Conseils','rol tanguy','Relamping étage',12164.58],
['2026F-0701','2026-12-08','Julien CALVO','Région Ouest A','rol tanguy','Levée de réserves 2026',7348.32],
['2026F-0755','2026-08-13','Baptiste HUBERT','ING Bat','lurcat','Vestiaires',392.43],
['2026F-0758','2026-08-13','Baptiste HUBERT','ING Bat','bleriot','Levées de réserves',2380.09],
['2026F-0759','2026-07-31','Baptiste HUBERT','ING Bat','bleriot','Sous-sol demi-pension',1603.72],
['2026F-0760','2026-07-31','Baptiste HUBERT','ING Bat','bleriot','PC atelier chaudronnerie',1250.66],
['2026F-0863','2026-07-07','Julien COULOMB','lei13','alpilles|saint-remy','Travaux 3 logements',11439.73],
['2026F-1103','2026-09-11','Lucas JOUANDO','Région Ouest A','langevin','Brasseur d’air demi-pension indice B',26403.97],
['2026F-1399','2026-11-17','MANDRAGOLA','Région Ouest A','lurcat','Brasseur d’air',83978.64],
['2026F-1402','2026-12-08','B. HUBERT','Région Ouest A','langevin','Interphone',3297.92]];
const IMP_AFAIRE=[
['2026F-0700','Julien CALVO','','alpilles|miramas','Levée des réserves'],
['2026F-0714','Julien CALVO','','moulin','Levée de réserves'],
['2026F-0752','Baptiste HUBERT','','latecoere','Éclairage général (partie réno 2019)'],
['2026F-0761','Baptiste HUBERT','','bleriot','Bouton d’urgence'],
['2026F-1175','Lucas JOUANDO','Région Ouest A','alpilles|saint-remy','Levée réserves obs. n° 3'],
['2026F-1208','G. MANDRAGOLA','Région Ouest A','rimbaud','Brasseurs d’air'],
['2026F-1209','G. MANDRAGOLA','Région Ouest A','cocteau','Brasseurs d’air'],
['2026F-1309','Julien CALVO','Région Ouest A','ferrages','Levée réserves 2026'],
['2026F-1310','Julien CALVO','Région Ouest A','alpilles|saint-remy','Ajout serrure électronique'],
['2026F-1364','L. JOUANDO','Région Ouest A','langevin','Remplacement 2 parafoudres'],
['2026F-1474','','Région Ouest A','latecoere','Réserves 2026']];
const IMP_FALL={'alpilles|miramas':'l16',moulin:'l07',latecoere:'l15',rimbaud:'l02',cocteau:'l06',ferrages:'l13',
emperi:'l09','rol tanguy':'l17',lurcat:'l05',bleriot:'l14','alpilles|saint-remy':'l10',langevin:'l04'};
const normTxt=x=>String(x||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[-'’]/g,' ').replace(/\s+/g,' ').trim();
function impLyc(key){const [nk,vk]=key.split('|');return all('lycees').find(x=>normTxt(x.nom).includes(nk)&&(!vk||normTxt(x.ville).includes(vk)))||get('lycees',IMP_FALL[key])}
function importAFaire(){const c=cfg();if((c.imports||[]).includes('chrono2026b'))return;let n=0;const td=iso(TODAY);
 for(const [num,cli,marche,key,obj] of IMP_AFAIRE){const id='imp'+num.replace(/\W/g,'');
  if(get('dossiers',id)||all('dossiers').some(d=>normTxt(d.devis)===normTxt(num)))continue;const l=impLyc(key);if(!l)continue;
  put('dossiers',{id,etape:1,devis:num,cree:td,recu:td,lyc:l.id,objet:obj,demandeur:cli&&marche?cli+' ('+marche+')':cli||marche,tech:'',fapv:null,bc:null,panier:[],autoc:[],pv:null,visite:'',ech:'',hEst:0,importe:true});
  put('taches',{id:'k'+id,titre:'Devis à faire',doss:id,type:'Devis',cree:td,ech:'',done:false});n++}
 const x=get('cfg','main')?mut('cfg','main'):{...c};x.imports=[...(x.imports||[]),'chrono2026b'];put('cfg',x);if(n)render()}
function fixImports(){const c=cfg();if((c.imports||[]).includes('fix1310'))return;const d=get('dossiers','imp2026F1310'),sr=impLyc('alpilles|saint-remy'),mi=impLyc('alpilles|miramas');
 if(d&&sr&&mi&&d.lyc===mi.id){const x=mut('dossiers',d.id);x.lyc=sr.id;put('dossiers',x)}
 const y=get('cfg','main')?mut('cfg','main'):{...c};y.imports=[...(y.imports||[]),'fix1310'];put('cfg',y)}
/* imports proposés (pas automatiques) : listes du chrono devis pour le compte qui gère ces lycées */
const OC_LYC={hessel:['Stéphane Hessel','Vaison-la-Romaine'],fabre:['Jean-Henri Fabre','Carpentras'],vincensini:['Paul Vincensini','Vedène'],montesquieu:['Régional Montesquieu','Sorgues'],ricarde:['La Ricarde','L\'Isle-sur-la-Sorgue'],'':['Lycée à préciser',''],
 leroy:['P. Leroy Boiseaumarie',''],hugo:['Victor Hugo','Carpentras'],giraud:['Louis Giraud','Carpentras'],aubrac:['Lucie Aubrac','Bollène'],'de l arc':['De l\'Arc','Orange'],argensol:['De l\'Argensol','Orange'],revoul:['Ferdinand Revoul','Valréas'],eguilles:['Domaine d\'Eguilles','Vedène']};
const OFFRES=[
 {k:'chronoOC',titre:'7 dossiers à chiffrer – Région Ouest C',det:'Hessel, Fabre, Vincensini, Montesquieu, La Ricarde…',etape:1,L:[['2026F-0695','','','hessel','Levée de réserves'],['2026F-0696','','','hessel','Luminaires gymnases'],['2026F-1193','','Région Ouest C','fabre','Pose de brasseurs d’air'],['2026F-1200','','Région Ouest C','vincensini','Levée des réserves foudre'],['2026F-1210','','Région Ouest C','montesquieu','Ajout caméra et contrôle d’accès'],['2026F-1400','','Région Ouest C','ricarde','Levée de réserves 2026'],['2026F-1460','','Région Ouest C','','Diagnostic coffret de relayage']]},
 {k:'chronoOC2',titre:'7 devis envoyés – Région Ouest C',det:'Victor Hugo, Giraud, Aubrac, De l’Arc, P. Leroy…',etape:2,L:[['2026F-0484','Hala GHAMLOUCH','3i Conseils','leroy','SSI','2026-06-01',451080.98],['2026F-0743','','Région Ouest C','hugo','Relamping C203 C204 – indice A','2026-06-04',2131.53],['2026F-0744','L. VIANES','Ingemetrie','hugo','Remplacement interphonie – indice A','2026-06-05',5470.28],['2026F-0771','L. VIANES','Ingemetrie','giraud','Candélabres','2026-08-06',45718.85],['2026F-1150','S. PRONO','Région Sud – PACA','aubrac','Remplacement moteur portail','2026-09-18',1563.57],['2026F-1353','A. MULLER','Région Ouest C','de l arc','Éclairage ruelle','2026-12-08',14186.05],['2026F-1469','L. VIANES','Région Ouest C','hugo','Levées de réserves 2026','2026-11-24',8152.93]]},
 {k:'chronoOC3',titre:'12 chantiers à programmer – Région Ouest C',det:'Argensol, Revoul, Hessel, Fabre, Aubrac, Eguilles, De l’Arc',etape:4,L:[['2026F-0452','A. MULLER','3i Conseils','argensol','Levée des réserves élec','2026-04-09',6041.43],['2026F-0483','A. MULLER','3i Conseils','revoul','Rempl. organes TD ateliers','2026-05-26',14469.60],['2026F-0604','Agathe MÜLLER','3i Conseils','hessel','Visiophonie','2026-06-10',33639.40],['2026F-0702','A. MULLER','Région Ouest C','revoul','Rempl. éclairage atelier','2026-05-26',1271.17],['2026F-0772','L. VIANES','Ingemetrie','fabre','Levées de réserves','2026-08-05',1335.93],['2026F-0773','L. VIANES','Ingemetrie','fabre','PPMS','2026-08-04',1662.19],['2026F-0875','A. MULLER','3i Conseils','aubrac','Brasseur d’air','2026-07-01',13996.29],['2026F-1169','L. VIANES','Ingemetrie','eguilles','Levées de réserves','2026-09-24',4508.54],['2026F-1293','S. PRONO','Région Ouest C','hessel','T.S visiophonie','2026-12-02',16342.41],['2026F-1324','A. MULLER','Région Ouest C','revoul','Levée de réserve – remplacement blocs de sécurité','2026-11-03',789.98],['2026F-1384','S. PRONO','Région Ouest C','argensol','Levées de réserves 2026','2026-11-19',27673.60],['2026F-1401','A. MULLER','Région Ouest C','de l arc','Levée de réserves 2026','2026-11-16',2046.14]]}];
const offreDispo=o=>!(cfg().imports||[]).includes(o.k)&&o.L.some(([n])=>!all('dossiers').some(d=>normTxt(d.devis)===normTxt(n)));
function offreFlag(k){const x=get('cfg','main')?mut('cfg','main'):{...cfg()};x.imports=[...(x.imports||[]),k];put('cfg',x)}
function importOffre(k){const o=OFFRES.find(x=>x.k===k);if(!o)return;let z=zones().find(z=>/ouest c|\b82\b/.test(normTxt(z.nom)));
 if(!z){z={id:nid('z'),nom:'Ouest C (82)',ordre:zones().length+1};put('zones',z);const c=cfg();if((c.mesZones||[]).length){const x=get('cfg','main')?mut('cfg','main'):{...c};x.mesZones=[...x.mesZones,z.id];put('cfg',x)}}
 const td=iso(TODAY);let n=0;
 for(const [num,cli,marche,key,obj,date,mt] of o.L){if(all('dossiers').some(d=>normTxt(d.devis)===normTxt(num)))continue;
  const [nom,ville]=OC_LYC[key];let l=all('lycees').find(x=>key?normTxt(x.nom).includes(key):normTxt(x.nom)===normTxt(nom));
  if(!l){l={id:nid('l'),nom,ville,zone:z.id,contact:'',consignes:''};put('lycees',l)}
  const id='imp'+num.replace(/\W/g,''),dem=cli&&marche?cli+' ('+marche+')':cli||marche;
  if(o.etape>=2){put('dossiers',{id,etape:o.etape,devis:num,cree:date,recu:date,devisEnv:date,lyc:l.id,objet:obj,demandeur:dem,tech:'',fapv:{pv:mt},bc:null,panier:[],autoc:[],pv:null,visite:'',ech:'',hEst:0,importe:true});if(o.etape===2){const r=relanceDate(date);put('taches',{id:'k'+id,titre:'Devis à relancer',doss:id,type:'Devis',cree:r,des:r,ech:'',done:false})}}
  else{put('dossiers',{id,etape:1,devis:num,cree:td,recu:td,lyc:l.id,objet:obj,demandeur:dem,tech:'',fapv:null,bc:null,panier:[],autoc:[],pv:null,visite:'',ech:'',hEst:0,importe:true});put('taches',{id:'k'+id,titre:'Devis à faire',doss:id,type:'Devis',cree:td,ech:'',done:false})}n++}
 offreFlag(k);ui.dtab=o.etape===2?'envoye':o.etape>=3?'aprog':'afaire';ui.msg=n+' dossier(s) importé(s).';render()}
function migCap(){const c=cfg();if((c.imports||[]).includes('cap35'))return;all('techs').forEach(t=>{if(t.st)return;const ced=/^c[eé]dric\b/i.test(t.nom||'');if(!t.cap||t.cap===37||ced){const x=mut('techs',t.id);x.cap=ced?36.5:35;put('techs',x)}});const x=structuredClone(cfg());x.id='main';x.imports=[...(x.imports||[]),'cap35'];put('cfg',x)}
function importDevis(){migCap();importAFaire();fixImports();const c=cfg();if((c.imports||[]).includes('chrono2026a'))return;
 const L=all('lycees');let n=0;
 for(const [num,date,cli,marche,key,obj,mt] of IMP_DEVIS){const id='imp'+num.replace(/\W/g,'');
  if(get('dossiers',id)||all('dossiers').some(d=>normTxt(d.devis)===normTxt(num)))continue;
  const [nk,vk]=key.split('|');let l=L.find(x=>normTxt(x.nom).includes(nk)&&(!vk||normTxt(x.ville).includes(vk)));if(!l&&get('lycees',IMP_FALL[key]))l=get('lycees',IMP_FALL[key]);if(!l)continue;
  const r=relanceDate(date);
  put('dossiers',{id,etape:2,devis:num,cree:date,recu:date,devisEnv:date,lyc:l.id,objet:obj,demandeur:cli+' ('+marche+')',tech:'',fapv:{pv:mt},bc:null,panier:[],autoc:[],pv:null,visite:'',ech:'',hEst:0,importe:true});
  put('taches',{id:'k'+id,titre:'Devis à relancer',doss:id,type:'Devis',cree:r,des:r,ech:'',done:false});n++}
 const x=get('cfg','main')?mut('cfg','main'):{...c};x.imports=[...(x.imports||[]),'chrono2026a'];put('cfg',x);if(n){ui.msg=n+' devis envoyés importés du chrono devis 2026 (étape « Devis envoyé »).';render()}}
/* ---------- Dossiers ---------- */
const ATT2={budget:'Devis en attente de budget',sans:'Devis sans retour'};
const DTABS=[['afaire','Devis à faire',d=>!d.refus&&d.etape<=1],['envoye','Devis envoyés',d=>!d.refus&&!d.attente&&d.etape===2],['attente','En attente',d=>!d.refus&&!!d.attente&&d.etape===2],['aprog','À programmer',d=>!d.refus&&(d.etape===3||d.etape===4)],['encours','En cours',d=>!d.refus&&d.etape===5],['fini','Terminés',d=>!d.refus&&d.etape>=6],['refus','Refusés',d=>!!d.refus]];
function vDossiers(){const fl=ui.lf?lyc(ui.lf):null,tab=ui.dtab||'afaire',T=DTABS.find(x=>x[0]===tab)||DTABS[0];
 const L0=all('dossiers').filter(d=>ui.lf?d.lyc===ui.lf:inZf(dzone(d))),L=L0.filter(T[2]);
 const pill=d=>`<span class="pill ${d.etape===7?'p-g':d.etape>=4?'p-b':d.etape===0?'p-o':'p-b'}">${STEPS[d.etape]}</span>`,ouv=d=>`<a class="btn sm gh" href="#dossier-${d.id}">Ouvrir</a>`;
 const COLS={
  afaire:[['Reçue',11,d=>dcourt(d.recu||d.cree)],['Objet',31,(d,l)=>`<b>${esc(objCourt(d.objet,l))}</b>${d.devis?`<div class="mut">${esc(d.devis)}</div>`:''}`],['Demandeur',20,d=>esc(d.demandeur)||'<span class="mut">—</span>'],['Où j’en suis',12,d=>d.etape===0?'<span class="pill p-o">Visite à faire</span>':'<span class="pill p-b">Visite faite</span>'],['Échéance',10,d=>d.ech?`<span style="${pd(d.ech)<TODAY?'color:var(--r);font-weight:700':''}">${dcourt(d.ech)}</span>`:'—'],['',9,ouv,'']],
  envoye:[['Envoyé le',11,d=>d.devisEnv?dcourt(d.devisEnv):'—'],['Objet',29,(d,l)=>`<b>${esc(objCourt(d.objet,l))}</b>${d.devis?`<div class="mut">${esc(d.devis)}</div>`:''}`],['Demandeur',20,d=>esc(d.demandeur)||'<span class="mut">—</span>'],['Montant HT',12,d=>d.fapv&&d.fapv.pv?eur(d.fapv.pv):'—','n'],['Relance',13,d=>{if(!d.devisEnv)return '—';const r=relanceDate(d.devisEnv);return pd(r)<=TODAY?'<span class="pill p-o">À relancer</span>':'le '+dcourt(r)}],['',9,ouv,'']],
  chantier:[['Objet',34,(d,l)=>`<b>${esc(objCourt(d.objet,l))}</b>${d.devis?`<div class="mut">${esc(d.devis)}</div>`:''}`],['Étape',16,pill],['Technicien',17,d=>{const t=tech(d.tech);return t?esc(tnom(t)):'<span class="mut">—</span>'}],['Heures',12,d=>hEst(d)?fr(hPlan(d.id))+' / '+fr(hEst(d))+' h':'—','n'],['Devis HT',12,d=>d.fapv&&d.fapv.pv?eur(d.fapv.pv):'—','n'],['',9,ouv,'']]};
 const objC=['Objet',30,(d,l)=>`<b>${esc(objCourt(d.objet,l))}</b>${d.devis?`<div class="mut">${esc(d.devis)}</div>`:''}`];
 const ATT={budget:'Attente budget',sans:'Sans retour'};
 COLS.attente=[objC,['Envoyé le',11,d=>d.devisEnv?dcourt(d.devisEnv):'—'],['État',14,d=>`<span class="pill p-o">${ATT[d.attente.type]||'En attente'}</span><div class="mut">depuis le ${dcourt(d.attente.quand)}</div>`],['Motif',22,d=>d.attente.motif?esc(d.attente.motif):'<span class="mut">—</span>'],['Relance prévue',12,d=>d.attente.relance?dcourt(d.attente.relance):'—'],['Montant HT',12,d=>d.fapv&&d.fapv.pv?eur(d.fapv.pv):'—','n'],['',9,ouv,'']];
 COLS.refus=[objC,['Envoyé le',12,d=>d.devisEnv?dcourt(d.devisEnv):'—'],['Refusé le',12,d=>d.refus&&d.refus.quand?dcourt(d.refus.quand):'—'],['Motif',24,d=>d.refus&&d.refus.motif?esc(d.refus.motif):'<span class="mut">—</span>'],['Montant HT',12,d=>d.fapv&&d.fapv.pv?eur(d.fapv.pv):'—','n'],['',10,ouv,'']];
 const affD=d=>all('affect').filter(a=>a.doss===d.id).map(a=>a.date).sort();
 COLS.aprog=[objC,['Étape',14,pill],['BC / matériel',20,d=>{const P=d.panier||[],liv=P.length&&P.every(p=>p.st==='livre'),af=P.some(p=>p.st==='afaire'),pa=P.some(p=>p.st==='partiel');return `${d.bc?'BC reçu':'<span class="mut">BC attendu</span>'}<div class="mut">${!P.length?'—':liv?'matériel livré':af?'à commander':pa?'<b style="color:var(--r)">partiellement commandé</b>':'commandé'}</div>`}],['Reste à planifier',14,d=>hEst(d)?fr(Math.max(0,hEst(d)-hPlan(d.id)),1)+' / '+fr(hEst(d))+' h':'—','n'],['Devis HT',12,d=>d.fapv&&d.fapv.pv?eur(d.fapv.pv):'—','n'],['',10,ouv,'']];
 COLS.encours=[objC,['Technicien',18,d=>{const t=tech(d.tech);return t?esc(tnom(t)):'<span class="mut">—</span>'}],['Dates prévues',18,d=>{const A=affD(d);return A.length?dcourt(A[0])+(A.length>1?' → '+dcourt(A[A.length-1]):''):'—'}],['Heures',12,d=>hEst(d)?fr(hPlan(d.id))+' / '+fr(hEst(d))+' h':'—','n'],['Devis HT',12,d=>d.fapv&&d.fapv.pv?eur(d.fapv.pv):'—','n'],['',10,ouv,'']];
 COLS.fini=[objC,['Étape',16,pill],['Technicien',18,d=>{const t=tech(d.tech);return t?esc(tnom(t)):'<span class="mut">—</span>'}],['PV de réception',16,d=>d.pv?`<span class="pill p-g">Signé</span>${d.pv.quand?`<div class="mut">${esc(d.pv.quand)}</div>`:''}`:'<span class="pill p-o">PV à faire</span>'],['Devis HT',10,d=>d.fapv&&d.fapv.pv?eur(d.fapv.pv):'—','n'],['',10,ouv,'']];const C=COLS[tab]||COLS.afaire;
 const groups=progGroups(L.map(d=>({d})));
 const tot=tab==='envoye'?L.reduce((a,d)=>a+(d.fapv&&d.fapv.pv||0),0):0;
 return `<div class="head"><h1>Dossiers${fl?' – '+esc(fl.nom):''}</h1>${fl?'<button class="btn gh" data-a="clearlf">Tous les dossiers</button>':''}<button class="btn" data-a="mail">Coller un mail</button><button class="btn pri" data-a="newdos">+ Nouvelle demande</button></div>
 ${OFFRES.filter(offreDispo).map(o=>`<div class="card voirban" style="border-left-color:var(--sbe);background:#fff8e0"><div><b>📥 ${esc(o.titre)}</b> <span class="mut">(chrono devis : ${esc(o.det)}). À importer seulement dans le compte qui gère ces lycées.</span></div><div class="row" style="gap:6px"><button class="btn sm gh" data-offnon="${o.k}">Pas pour ce compte</button><button class="btn sm pri" data-offoui="${o.k}">Importer dans ce compte</button></div></div>`).join('')}
 <div class="dtabs" role="tablist">${DTABS.map(([k,lb,f])=>`<button role="tab" aria-selected="${k===tab}" class="dtab ${k===tab?'on':''}" data-dtab="${k}">${lb} <span class="dtn">${L0.filter(f).length}</span></button>`).join('')}</div>
 ${fl?'':`<div class="chips">${zoneChips()}</div>`}
 ${tab==='attente'&&L.length?`<div class="mut" style="margin:-4px 0 10px">${L.length} devis en attente · <b>${eur(L.reduce((a,d)=>a+(d.fapv&&d.fapv.pv||0),0))} HT</b></div>`:''}
 ${tab==='refus'&&L.length?`<div class="mut" style="margin:-4px 0 10px">${L.length} devis refusé${L.length>1?'s':''} · <b>${eur(L.reduce((a,d)=>a+(d.fapv&&d.fapv.pv||0),0))} HT</b></div>`:''}
 ${tab==='envoye'&&L.length?`<div class="mut" style="margin:-4px 0 10px">${L.length} devis en attente de réponse · <b>${eur(tot)} HT</b> au total</div>`:''}
 ${groups.map(([l,G])=>`<div class="card" style="margin-bottom:12px"><div class="row" style="justify-content:space-between;align-items:baseline;margin-bottom:4px"><div><b style="font-size:16px">${esc(l.nom)}</b> <span class="mut">${esc(l.ville||'')} · ${esc(zone(l.zone).nom)}</span></div><span class="mut">${G.length} dossier${G.length>1?'s':''}</span></div>
 <table class="stack" style="table-layout:fixed;width:100%"><colgroup>${C.map(c=>`<col style="width:${c[1]}%">`).join('')}</colgroup><thead><tr>${C.map(c=>`<th${c[3]==='n'?' class="n"':''}>${c[0]}</th>`).join('')}</tr></thead><tbody>${G.map(({d})=>`<tr>${C.map(c=>`<td${c[3]==='n'?' class="n"':''}${c[0]?` data-l="${c[0]}"`:''}>${c[2](d,l)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`).join('')||`<div class="card"><div class="empty">${{afaire:'Aucun devis à faire.',envoye:'Aucun devis en attente de réponse.',aprog:'Rien à programmer.',encours:'Aucun chantier en cours.',fini:'Aucun dossier terminé.',refus:'Aucun devis refusé.'}[tab]}</div></div>`}`}

function vDossier(id){const d=get('dossiers',id);if(!d)return '<p>Dossier introuvable. <a href="#dossiers">Retour</a></p>';
 const l=lyc(d.lyc),f=fapv(d.fapv),pan=d.panier||[],ac=d.autoc||[];
 const nextLbl=['Visite faite','Devis envoyé','Devis accepté','À programmer','Intervention démarrée','Intervention terminée','PV signé'][d.etape];
 let block='',warn='';
 if(d.etape===2&&f&&!f.ok)warn=`Devis sous le seuil : marge brute ${fr(f.mbp,2)} % (seuil 21,20 %). Vous pouvez quand même le passer en « Devis accepté ».`;
 else if(d.etape===2&&!f)warn='Le chiffrage FAPV n’est pas rempli. Vous pouvez quand même continuer.';
 else if(d.etape===6&&!d.pv)block='Le PV doit être signé : par le client sur le téléphone du technicien, ou avec votre PV de réception (Documents du dossier).';
 const doc=(ty,t,s,st)=>`<div class="doc"><i>${ty}</i><div><b>${t}</b><div class="mut">${s}</div></div>${st}</div>`;
 const F=k=>d.fapv&&d.fapv[k]!=null?d.fapv[k]:'';
 return `<div class="mut" style="margin-bottom:6px"><a href="#dossiers">Dossiers</a> › ${esc(zone(l.zone).nom)} › ${esc(l.nom)} · ${esc(l.ville)}</div>
 <div class="head"><h1>${esc(d.objet)}</h1><button class="btn gh" data-a="printdos" ${d.etape<3?'disabled':''}>Dossier d’intervention</button>
 ${d.refus?`<span class="pill p-r">Devis refusé</span><button class="btn gh" data-a="unrefus">Annuler le refus</button>`:d.etape<7?`${d.etape===2?(d.attente?`<span class="pill p-o">Devis en attente</span><button class="btn gh" data-a="unatt">Sortir de l’attente</button>`:'<button class="btn gh" data-a="att">En attente / sans retour</button>')+'<button class="btn gh" data-a="refus" style="color:var(--r)">Devis refusé</button>':''}<button class="btn pri" data-a="next" ${block?'disabled':''}>Passer à : ${nextLbl}</button>`:'<span class="pill p-g">Dossier clos</span>'}</div>
 ${!d.refus&&d.attente&&d.etape===2?`<div class="alert" style="margin:8px 0;background:var(--o-l);color:var(--o)"><b>${ATT2[d.attente.type]||'Devis en attente'}</b> depuis le ${dfr(d.attente.quand)}${d.attente.motif?' : '+esc(d.attente.motif):''}.${d.attente.relance?` Relance prévue le ${dfr(d.attente.relance)} (la tâche réapparaîtra ce jour-là).`:''} Rangé dans l’onglet « En attente ».</div>`:''}
 ${d.refus?`<div class="alert" style="margin:8px 0">Devis refusé le ${dfr(d.refus.quand)}${d.refus.motif?' : '+esc(d.refus.motif):''}. Le dossier est rangé dans l’onglet « Refusés ».</div>`:''}
 <div class="mut">${d.devis?'Devis N° '+esc(d.devis)+' · ':''}demande reçue le ${dfr(d.recu||d.cree)}${d.demandeur?' · '+esc(d.demandeur):''}</div>
 <div class="steps">${STEPS.map((s,i)=>i<d.etape?`<button class="st dn" data-backto="${i}" title="Revenir à l’étape « ${s} »"><span>✓</span>${s}</button>`:`<div class="st ${i===d.etape?'cur':''}"><span>${i+1}</span>${s}</div>`).join('')}</div>${d.etape>0?`<div class="mut" style="margin:-10px 0 14px">Pour revenir en arrière, cliquez sur une étape déjà validée (✓).</div>`:''}
 ${block&&d.etape<7?`<div class="alert">${block}</div>`:''}${warn&&!block&&d.etape<7?`<div class="alert" style="background:var(--o-l);color:var(--o)">⚠ ${warn}</div>`:''}${ui.msg?`<div class="ok">${esc(ui.msg)}</div>`:''}
 ${tabsHtml(d)}${ui.dt!=='apercu'?vDosTab(d):`<div class="grid g2"><div class="grid">
 ${d.etape<1?`<div class="card"><h2>Devis – chiffrage FAPV</h2><div class="mut">Le chiffrage s’ouvre une fois la visite faite.</div><button class="btn sm gh" style="margin-top:10px" data-dt="visite">Voir l’onglet Visite</button></div>`:`<div class="card"><h2>Devis – chiffrage FAPV</h2>
  <div class="form2"><label>Total devis HT (€)<input data-f="pv" inputmode="decimal" value="${F('pv')}"></label><label>Fournitures Batiprix en débours (€)<input data-f="fo" inputmode="decimal" placeholder="0 = aucun débours" value="${F('fo')}"></label>
  <label>Heures compagnon<input data-f="hc" inputmode="decimal" value="${F('hc')}"></label><label>Heures chef de chantier<input data-f="hch" inputmode="decimal" value="${F('hch')}"></label>
  <label>Panier REXEL / SONEPAR (€)<input data-f="pan" inputmode="decimal" value="${F('pan')}"></label><label>N° de devis<input data-g="devis" value="${esc(d.devis)}"></label></div>
  <details class="ftaux" style="margin-top:12px" open><summary style="cursor:pointer;font-weight:600">Taux du chiffrage (% du prix de vente) : ${FTAUX.filter(([k])=>FTED.includes(k)).map(([k,l])=>l.split(' (')[0]+' '+fr(ftx(d.fapv,k),1)+' %').join(' · ')}</summary>
  <div class="form2" style="margin-top:8px">${FTAUX.filter(([k])=>FTED.includes(k)).map(([k,l,v])=>`<label>${l} (%)<span class="tstep" style="display:flex;gap:6px;align-items:center"><button type="button" class="btn sm gh" data-tstep="${k}|-0.5" aria-label="Baisser de 0,5 %" style="flex:none;min-width:40px">−</button><input data-f="${k}" inputmode="decimal" placeholder="${fr(v,1)}" value="${F(k)}" style="text-align:center"><button type="button" class="btn sm gh" data-tstep="${k}|0.5" aria-label="Monter de 0,5 %" style="flex:none;min-width:40px">+</button></span>${FTHINT[k]?`<span class="mut" style="font-weight:400;font-size:12px">${FTHINT[k]}</span>`:''}</label>`).join('')}</div>
  <div class="mut">Laissez vide pour garder le taux de la fiche vierge (indiqué en gris dans la case). Frais divers 5,5 % et frais généraux 21,2 % : fixes, comme sur la fiche.</div></details>
  ${stsHtml(d)}
  <details class="ftaux" style="margin-top:8px" ${FAUTRES.some(([k])=>F(k)!=='')?'open':''}><summary style="cursor:pointer;font-weight:600">Autres postes : moyens et frais de chantier</summary>
  <div class="form2" style="margin-top:8px">${FAUTRES.map(([k,l])=>`<label>${l}<input data-f="${k}" inputmode="decimal" value="${F(k)}"></label>`).join('')}</div></details>
  <div id="verd" style="margin-top:14px">${verdHtml(f)}</div>
  ${d.etape<=2?`<label class="devenv ${d.devisEnv?'on':''}"><input type="checkbox" data-devenv ${d.devisEnv?'checked':''}><span><b>Devis envoyé au client</b>${d.devisEnv?`<br><span class="mut">Envoyé le ${dfr(d.devisEnv)} · relance dans vos tâches le ${dfr(relanceDate(d.devisEnv))}</span>`:'<br><span class="mut">Cochez quand le devis est parti : une relance apparaîtra dans vos tâches 1 mois après.</span>'}</span></label>`:d.devisEnv?`<div class="mut" style="margin-top:10px">Devis envoyé le ${dfr(d.devisEnv)}.</div>`:''}
  <div class="note">Même calcul que l’onglet FAPV : compagnon 50 €/h et chef de chantier 56 €/h avec rendement 1,20, panier × 1,20, autres postes × 1,00. Marge brute = prix de vente − prix de revient chantier (avant frais généraux).</div></div>`}
 <div class="card"><h2>Bons de commande fournisseur</h2>
  ${docsOf(d.id).filter(x=>x.type==='Bon de commande fournisseur').map(x=>doc('BCF',esc(x.nom),`${esc(x.type)} · ${esc(x.cree)}`,`<a class="btn sm gh" href="${esc(safeSrc(x.src)||'#')}" target="_blank" rel="noopener">Ouvrir</a>`)).join('')}
  <div style="margin-top:10px"><label class="drop dropbcf" style="display:block;cursor:pointer">Glissez ici vos <b>bons de commande fournisseur</b> (REXEL, SONEPAR…) ou cliquez<input type="file" id="bcffile" multiple accept=".pdf,image/*" style="display:none"></label></div><div class="mut" id="bcmsg"></div></div>
 <div class="card"><h2>Documents du dossier</h2>
  ${d.etape<2?'':doc('XLS','Devis Batiprix + FAPV',f?`Marge brute ${fr(f.mbp,2)} % · seuil 21,20 %`:'À chiffrer',f?`<span class="pill ${f.ok?'p-g':'p-r'}">${f.ok?'Rentable':'Sous le seuil'}</span>`:'<span class="pill p-n">À faire</span>')}
  ${doc('PDF','Fiche d’autocontrôle',`${ac.filter(Boolean).length}/${AUTOC.length} points validés par le technicien`,ac.length&&ac.every(Boolean)?'<span class="pill p-g">Complète</span>':'<span class="pill p-n">À venir</span>')}
  ${doc('PDF','PV de fin d’intervention',d.pv?`Signé par ${esc(d.pv.nom)} le ${esc(d.pv.quand)} · empreinte ${esc(d.pv.empreinte)}`:'Signé par le client sur le téléphone',d.pv?'<span class="pill p-g">Signé</span>':'<span class="pill p-n">À venir</span>')}
  ${d.etape>=3?doc('PV','PV de réception',d.pvr&&d.pvr.signe?`${esc(PVRDEC[d.pvr.decision]||'')} · signé le ${esc(d.pvr.quand)}`:'Fait par vous, avec le client',`<a class="btn sm ${d.pvr&&d.pvr.signe?'gh':'pri'}" href="#pvr-${d.id}">${d.pvr&&d.pvr.signe?'Voir':'Faire le PV'}</a>`):''}
 </div></div>
 <div class="grid">
 <div class="card"><h2>Charge</h2><label>Heures estimées<input data-g="hEst" inputmode="decimal" value="${d.hEst||''}" placeholder="${d.fapv?fr((d.fapv.hc||0)+(d.fapv.hch||0))+' (FAPV)':''}"></label><label style="margin-top:10px">Échéance souhaitée<input type="date" data-g="ech" value="${esc(d.ech)}"></label>
  <div class="mut" style="margin-top:10px">Planifié : <b>${fr(hPlan(d.id),1)} h</b> sur ${fr(hEst(d))} h</div><div class="meter"><span style="width:${hEst(d)?Math.min(100,hPlan(d.id)/hEst(d)*100):0}%"></span></div></div>
 ${d.etape<3&&!d.tech?'':`<div class="card"><h2>Technicien en charge</h2>${d.tech||d.etape>=3?`<select id="techsel" aria-label="Technicien en charge"><option value="">— Pas encore programmé —</option>${techs().map(t=>`<option value="${t.id}" ${d.tech===t.id?'selected':''}>${esc(tnom(t))}</option>`).join('')}</select>`:''}
  <div class="note">${d.tech?'Attribué au planning. Il voit le dossier (sans les prix) et ses interventions dans son appli téléphone.':'S’attribue dans <a href="#planning">Planning et charge</a> : glissez ce chantier « À programmer » sur un technicien.'}</div></div>`}
 <div class="card"><h2>Site</h2><b>${esc(l.nom)}</b><div class="mut">${esc(l.ville)} · ${esc(zone(l.zone).nom)}</div>${l.contact?`<div style="margin-top:6px">${esc(l.contact)}</div>`:''}<div class="note">Contacts et consignes repris de la fiche lycée.</div></div>
 ${hbCard(d)}
 ${pan.length?`<div class="card"><h2>Panier de commande</h2>${pan.map(p=>`<div class="row" style="justify-content:space-between;padding:4px 0"><span>${esc(p.art)} × ${esc(p.qte)}</span>${stPill(p.st)}</div>${resteHtml(p)}`).join('')}<a class="btn sm gh" style="margin-top:10px" href="#commandes">Voir les commandes</a></div>`:''}
 <button class="btn gh" data-a="deldos" style="color:var(--r);border-color:var(--r-l)">Supprimer ce dossier</button>
 </div></div>`}`}
/* chiffrage sous-traitance (lignes ST de la FAPV) */
const docRow=(ty,t,s,st)=>`<div class="doc"><i>${ty}</i><div><b>${t}</b><div class="mut">${s}</div></div>${st}</div>`;
function stsHtml(d){const L=((d.fapv&&d.fapv.sts)||[]).map(x=>x||{}),S=all('techs').filter(t=>t.st).sort((a,b)=>a.nom.localeCompare(b.nom)),D=docsOf(d.id).filter(x=>x.type==='Devis sous-traitant');
 return `<div class="stsbox" style="margin-top:14px;border:2px solid var(--line);border-radius:10px;padding:12px">
 <div class="row" style="justify-content:space-between;align-items:center"><b>Chiffrage sous-traitance</b><span class="mut">Total : <b id="ststot">${eur(L.reduce((a,x)=>a+(x.mt||0)*(x.coef||1),0))}</b></span></div>
 ${L.map((x,i)=>`<div class="form2" style="margin-top:10px;padding-top:10px;border-top:1px solid var(--line2)">
  <label>Sous-traitant<select data-sts="${i}|tech"><option value="">— Choisir —</option>${S.map(t=>`<option value="${t.id}" ${x.tech===t.id?'selected':''}>${esc(t.nom)}${t.metier?' – '+esc(t.metier):''}</option>`).join('')}</select></label>
  <label>Prestation<input data-sts="${i}|presta" value="${esc(x.presta||'')}" placeholder="Ex. SSI, tirage de câbles, nacelle…"></label>
  <label>Montant devis sous-traitant HT (€)<input data-sts="${i}|mt" inputmode="decimal" value="${x.mt||''}"></label>
  <label>Coefficient<input data-sts="${i}|coef" inputmode="decimal" value="${x.coef&&x.coef!==1?x.coef:''}" placeholder="1,00"></label>
  <button class="btn sm gh" data-stsdel="${i}" style="color:var(--r);justify-self:start">Retirer cette ligne</button></div>`).join('')}
 ${S.length?'':'<div class="mut" style="margin-top:8px">Ajoutez vos sous-traitants dans Équipe → + Sous-traitant pour les choisir ici.</div>'}
 <button class="btn sm" data-stsadd style="margin-top:10px">+ Ligne sous-traitant</button>
 ${D.map(x=>docRow('ST',esc(x.nom),`${esc(x.type)} · ${esc(x.cree)}`,`<a class="btn sm gh" href="${esc(safeSrc(x.src)||'#')}" target="_blank" rel="noopener">Ouvrir</a>`)).join('')}
 <label class="drop dropsts" style="display:block;cursor:pointer;margin-top:10px">Glissez ici les <b>devis des sous-traitants</b> ou cliquez<input type="file" id="stsfile" multiple accept=".pdf,image/*" style="display:none"></label><div class="mut" id="stsmsg"></div></div>`}
function verdHtml(f){if(!f)return '<div class="verd" style="background:var(--line2);color:var(--mut)">Saisissez le total devis HT pour obtenir le verdict.</div>';
 return `<div class="verd" style="background:var(--${f.ok?'g':'r'}-l);color:var(--${f.ok?'g':'r'})">${f.ok?'✓ Rentable':'✗ Sous le seuil'} · marge brute ${fr(f.mbp,2)} % (${eur(f.mb)}) · marge nette ${fr(f.mnp,2)} %</div>
 <table class="fdet" style="margin-top:8px;font-size:13px;border-collapse:collapse;width:100%">${[['Main-d’œuvre (estimatif × 1,20)',f.mo],['Fournitures en débours',f.fo],['Panier × 1,20',f.ps],['Sous-traitance',f.sst],['Moyens et frais de chantier',f.au-f.sst],['Sous-total revient (MO + FO)',f.st,1],['Encadrement',f.enc],['Études',f.etu],['Frais divers',f.fdiv],['Prix de revient chantier',f.prc,1],['Frais généraux',f.fgen],['Prix de revient final',f.prc+f.fgen,1]].filter(x=>x[2]||x[1]).map(([l,v,b])=>`<tr style="${b?'font-weight:700;border-top:1px solid var(--line)':''}"><td style="padding:2px 0">${l}</td><td style="text-align:right;padding:2px 0">${new Intl.NumberFormat('fr-FR',{minimumFractionDigits:2,maximumFractionDigits:2}).format(v)} €</td></tr>`).join('')}</table>
 ${f.ok?'':`<div class="mut" style="margin-top:8px">Pour 21,20 % : prix minimum <b>${eur(f.pvMin)}</b>, ou au plus <b>${fr(f.hMax)} h</b> de compagnon.</div>`}`}

/* ---------- Zones et lycées ---------- */
function vLycees(){const q=ui.ls.toLowerCase(),mz=cfg().mesZones||[];
 return `<div class="head"><h1>Zones et lycées</h1><input style="max-width:260px" id="lsearch" placeholder="Rechercher un site" value="${esc(ui.ls)}" aria-label="Rechercher un site"><button class="btn" data-a="newzone">+ Zone</button><button class="btn pri" data-a="newlyc">+ Lycée</button></div>
 <div class="mut" style="margin-bottom:14px">Cochez « Je gère cette zone » : l’application n’affiche alors que vos zones (tâches, demandes, dossiers).</div>
 ${zones().map(z=>{const ls=all('lycees').filter(l=>l.zone===z.id&&(l.nom+' '+l.ville).toLowerCase().includes(q)).sort((a,b)=>a.nom.localeCompare(b.nom));
 return `<div class="card" style="margin-bottom:16px"><div class="zone-h" style="margin-bottom:12px"><h2 style="margin:0;flex:1">${esc(z.nom)} <span class="mut">${ls.length} sites</span></h2>
 <label style="display:flex;gap:8px;align-items:center;font-weight:500"><input type="checkbox" data-mz="${z.id}" style="width:20px;min-height:20px" ${mz.includes(z.id)?'checked':''}>Je gère cette zone</label><button class="btn sm gh" data-ez="${z.id}">Renommer</button></div>
 <div class="sites">${ls.map(l=>{const n=all('dossiers').filter(d=>d.lyc===l.id&&d.etape<7).length;
  return `<div class="site"><button class="btn sm gh" style="float:right" data-el="${l.id}" aria-label="Modifier ${esc(l.nom)}">✎</button><button data-lyc="${l.id}" style="all:unset;cursor:pointer;display:block"><b>${esc(l.nom)}</b><span class="mut">${esc(l.ville)}</span>${n?` <span class="pill p-b">${n} en cours</span>`:''}</button></div>`}).join('')||'<div class="mut">Aucun site.</div>'}</div></div>`}).join('')||'<div class="card empty">Aucune zone. Ajoutez-en une.</div>'}`}

/* ---------- Équipe ---------- */
function vEquipe(){const A=all('techs').sort((a,b)=>a.nom.localeCompare(b.nom)),L=A.filter(t=>!t.st),S=A.filter(t=>t.st);
 const stat=t=>t.actif===false?'<span class="pill p-n">Inactif</span>':'<span class="pill p-g">Actif</span>';
 return `<div class="head"><h1>Équipe</h1><button class="btn" data-a="newst">+ Sous-traitant</button><button class="btn pri" data-a="newtech">+ Technicien</button></div>
 <div class="card"><h2>Techniciens SBE</h2><table class="stack"><thead><tr><th>Nom</th><th>Téléphone</th><th>Zones</th><th class="n">Heures / semaine</th><th>Statut</th><th></th></tr></thead><tbody>
 ${L.map(t=>`<tr><td><b>${esc(t.nom)}</b>${t.st?' <span class="tag">ST</span>':''}</td><td>${esc(t.tel)||'—'}</td><td>${tZones(t).map(z=>esc(zone(z).nom)).join(', ')||'—'}</td><td class="n">${frh(t.cap||CAP0)} h</td><td>${stat(t)}</td><td><button class="btn sm gh" data-et="${t.id}">Modifier</button></td></tr>`).join('')||'<tr><td colspan="6" class="empty">Aucun technicien. Ajoutez le premier.</td></tr>'}
 </tbody></table><div class="note">Chaque technicien ouvre le même lien sur son téléphone et choisit son nom : il ne voit que son planning et ses dossiers, sans les prix.</div></div>
 <div class="card"><h2>Sous-traitants</h2><table class="stack"><thead><tr><th>Entreprise</th><th>Spécialité</th><th>Contact</th><th>Téléphone / e-mail</th><th>Statut</th><th></th></tr></thead><tbody>
 ${S.map(t=>`<tr><td><b>${esc(t.nom)}</b></td><td>${esc(t.metier)||'—'}</td><td>${esc(t.contact)||'—'}</td><td>${esc(t.tel)||'—'}${t.mail?`<div class="mut">${esc(t.mail)}</div>`:''}</td><td>${stat(t)}</td><td><button class="btn sm gh" data-et="${t.id}">Modifier</button></td></tr>`).join('')||'<tr><td colspan="6" class="empty">Aucun sous-traitant.</td></tr>'}
 </tbody></table><div class="note">Les sous-traitants apparaissent dans le planning (après vos techniciens), dans « Technicien en charge » et pour les points à lever, avec la mention ST. Leur coût se saisit dans le chiffrage FAPV, rubrique « Autres postes ».</div></div>`}

/* ---------- Planning et plan de charge ---------- */
const PSH=()=>db&&db.partage;let OTH={owner:null,nom:'',maps:null,err:''};
function vPlanning(){const vo=ui.voir&&OTH.owner===ui.voir;
 const head=`<div class="head"><h1>Planning et charge</h1>${PSH()?`<button class="btn" data-a="collegues">👥 Plannings des collègues</button>`:''}<div class="chips" style="margin:0">${[['semaine','Semaine'],['charge','Plan de charge 8 semaines']].map(([k,v])=>`<button class="chip ${ui.pv===k?'on':''}" data-pv="${k}">${v}</button>`).join('')}</div></div>`;
 if(vo){const ban=`<div class="card voirban"><div><b>Planning de ${esc(OTH.nom||'mon collègue')}</b> <span class="mut">· lecture seule, pour vous organiser (prêt de techniciens…)</span></div><button class="btn sm pri" data-a="moiplan">‹ Revenir à mon planning</button></div>`;
  if(OTH.err)return head+ban+`<div class="alert">${esc(OTH.err)}</div>`;
  if(!OTH.maps)return head+ban+'<div class="card mut">Chargement du planning…</div>';
  const K=['techs','affect','conges','dossiers'],sv={};K.forEach(c=>{sv[c]=D[c];D[c]=c==='dossiers'?new Map():OTH.maps[c]});const msg=ui.msg;ui.msg='';
  let h;try{h=ui.pv==='charge'?vCharge():vSemaine()}finally{K.forEach(c=>D[c]=sv[c]);ui.msg=msg}
  const k=h.indexOf('<div class="card"><div class="row" style="margin-bottom:8px"><h2 style="margin:0;flex:1">À programmer');if(k>0)h=h.slice(0,k)+'</div>';
  h=h.replace(/data-(cell|unplan|edaff|edhest|pick|cg|cgx|cgnew|cged)=/g,'data-ro-$1=').replace(/ ✎</g,'<').replace(/<div class="grid g3" style="margin-bottom:16px"><div class="kpi"><div>Reste à programmer<\/div>.*?<\/div><\/div>(<div class="kpi"><div>Capacité libre[\s\S]*?<\/div><\/div>)<div class="kpi"[\s\S]*?<\/div><\/div><\/div>/,'<div class="grid g3" style="margin-bottom:16px">$1</div>');
  return head+ban+`<div class="roplan">${h}</div>`}
 return head+`${ui.msg?`<div class="${ui.msg.startsWith('⚠')?'alert':'ok'}">${esc(ui.msg)}</div>`:''}${ui.pv==='charge'?vCharge():vSemaine()}`}
async function voirCollegue(owner,nom){OTH={owner,nom,maps:null,err:''};ui.voir=owner;render();
 try{const m={};for(const c of ['techs','affect','conges'])m[c]=await PSH().lire(owner,c);if(OTH.owner===owner)OTH.maps=m}catch(e){OTH.err='Impossible de lire ce planning : '+((e&&e.message)||e)}render()}
const shErr=e=>/partages|relation|schema cache|does not exist/i.test((e&&e.message)||'')?'Le partage n’est pas encore activé : lancez une fois le script « supabase-partage-planning.sql » dans Supabase (SQL Editor).':'Erreur : '+((e&&e.message)||e);
async function collDlg(){const P=PSH();if(!P)return;if(!$('dlg').open||!$('shbox'))dlg(`<h2>Plannings des collègues</h2><div id="shbox" class="mut">Chargement…</div>`,()=>{});
 const box=()=>$('shbox');let R=[],M=[],err='';try{[R,M]=await Promise.all([P.recus(),P.mesPartages()])}catch(e){err=shErr(e)}
 if(!box())return;if(err){box().innerHTML=`<div class="alert">${esc(err)}</div>`;return}
 const me=P.moi(),c=cfg(),moi=c.monPrenom||'',pn=c.partNoms||{};
 /* le nom affiché chez le collègue = mon prénom : on corrige les anciens partages */
 if(moi)M.filter(x=>x.nom!==moi).forEach(x=>P.ajouter(x.email,moi).catch(()=>{}));
 box().className='';box().innerHTML=`<div class="card" style="margin:0 0 14px;${moi?'':'border-left:5px solid var(--o);background:var(--o-l)'}"><label>Mon prénom <span class="mut" style="font-weight:400">(c’est ce que mes collègues verront)</span><input id="shme" value="${esc(moi)}" placeholder="Ex. Cédric"></label><button class="btn sm ${moi?'gh':'pri'}" data-shme style="margin-top:6px">Enregistrer mon prénom</button></div>
 <h3 style="margin:4px 0 8px">Voir le planning d’un collègue</h3>${R.length?R.map(x=>`<button class="btn big gh" style="width:100%;justify-content:flex-start;margin-bottom:6px" data-voir="${esc(x.owner)}|${esc(x.nom||'Collègue')}">📅 Planning de ${esc(x.nom||'mon collègue')}</button>`).join(''):'<div class="mut">Aucun collègue ne vous a encore partagé son planning. Demandez-lui de le faire depuis son propre logiciel, avec votre e-mail de connexion'+(me.email?` (<b>${esc(me.email)}</b>)`:'')+'.</div>'}
 <h3 style="margin:18px 0 8px">Partager mon planning</h3><div class="mut" style="margin-bottom:8px">Le collègue verra, en lecture seule : vos techniciens, leurs jours d’intervention (lycée et objet) et leurs congés. Pas vos prix, ni vos dossiers, ni vos documents.</div>
 ${M.map(x=>`<div class="row" style="padding:6px 0;border-bottom:1px solid var(--line)"><span style="flex:1">Partagé avec <b>${esc(pn[x.email]||x.email)}</b>${pn[x.email]?` <span class="mut">(${esc(x.email)})</span>`:''}</span><button class="btn sm gh" data-shdel="${esc(x.email)}" style="color:var(--r)">Ne plus partager</button></div>`).join('')}
 <div class="form2" style="margin-top:8px"><label>E-mail de connexion du collègue<input id="sh1" type="email" placeholder="prenom.nom@…"></label><label>Prénom du collègue<input id="sh2" placeholder="Ex. Patrice"></label></div>
 <button class="btn pri" data-shadd style="margin-top:8px">Partager mon planning avec lui</button><div class="mut" id="shmsg"></div>`}
function aProg(){return all('dossiers').filter(d=>d.etape>=3&&d.etape<=5&&inZf(dzone(d))).map(d=>({d,r:Math.max(0,hEst(d)-hPlan(d.id))})).filter(x=>x.r>0||!hEst(x.d)&&!all('affect').some(a=>a.doss===x.d.id))}
function progGroups(todo){const by={};todo.forEach(x=>(by[x.d.lyc]=by[x.d.lyc]||[]).push(x));return Object.entries(by).map(([k,L])=>[lyc(k),L.sort((a,b)=>(a.d.etape-b.d.etape)||String(a.d.cree||'').localeCompare(String(b.d.cree||'')))]).sort((a,b)=>(a[0].nom||'').localeCompare(b[0].nom||'','fr')||(a[0].ville||'').localeCompare(b[0].ville||'','fr'))}
const objCourt=(o,l)=>{o=String(o||'');const m=o.match(/^\s*lyc[ée]e\s+(.+?)\s+[-–]\s+(.+)$/i);return m?m[2]:o};
function vSemaine(){const m=monOf(ui.wk),days=[0,1,2,3,4].map(i=>iso(addD(m,i))),T=techs(),todo=aProg();
 return `<div class="row" style="margin-bottom:12px"><button class="btn sm gh" data-wk="-1">‹ Préc.</button><b>Semaine ${weekNo(m)} · ${dcourt(days[0])} – ${dcourt(days[4])}</b><button class="btn sm gh" data-wk="1">Suiv. ›</button>${ui.wk?'<button class="btn sm gh" data-wk="0">Aujourd’hui</button>':''}<span style="flex:1"></span><button class="btn sm gh" data-cgnew="|${days[0]}">+ Congé / absence</button></div>
 <div class="grid"><div class="plan"><div class="ph"></div>${days.map((d,i)=>`<div class="ph">${dfr(d)}${i===4?' (matin)':''}</div>`).join('')}
 ${T.map(t=>`<div class="ph" style="min-height:64px">${esc(t.nom)}${t.st?' <span class="tag">ST</span>':''}</div>`+days.map(d=>{const cg=all('conges').find(c=>c.tech===t.id&&c.date===d),it=all('affect').filter(p=>p.tech===t.id&&p.date===d),L=dayLoad(t,d);
  return `<div class="cell ${ui.sel?'tgt':''}" data-cell="${t.id}|${d}">${cg?`<span class="blk ${cgMal(cg)?(cg.arret?'b-cg':'b-cgw'):cg.statut==='ok'?'b-cg':'b-cgw'}">${esc(cg.type||'Congé')}${cgMal(cg)?(cg.arret?' · arrêt fourni':` · arrêt à fournir <button class="btn sm gh" data-cgar="${cg.id}">Arrêt reçu</button>`):cg.statut==='att'?` · demande <button class="btn sm gh" data-cg="${cg.id}">Accepter</button> <button class="btn sm gh" data-cgx="${cg.id}">Refuser</button>`:' · accepté'} <button class="hbtn" data-cged="${cg.id}" title="Modifier ou supprimer" aria-label="Modifier le congé">✎</button></span>`:''}${it.map(p=>{const x=get('dossiers',p.doss);return `<span class="blk b-int" ${p.lib?`title="${esc(p.lib)}"`:''}>${x?esc(lyc(x.lyc).nom):esc((p.lib||'Chantier').split(' · ')[0])} · <button class="hbtn" data-edaff="${p.id}" title="Modifier les heures" aria-label="Modifier les heures">${fr(p.h,1)} h ✎</button> <button class="btn sm gh" style="min-height:24px;padding:0 6px" aria-label="Retirer" data-unplan="${p.id}">×</button></span>`}).join('')}${!cg&&!ui.sel?`<button class="cgadd" data-cgnew="${t.id}|${d}" title="Noter un congé ou une absence">+ congé / absence</button>`:''}${!cg&&it.length?`<div class="mut" style="font-size:11px;${L.h>L.cap?'color:var(--r);font-weight:700':''}">${fr(L.h,1)}/${frh(L.cap)} h</div>`:''}</div>`}).join('')).join('')}
 </div>
 <div class="card"><div class="row" style="margin-bottom:8px"><h2 style="margin:0;flex:1">À programmer${todo.length?` <span class="mut" style="font-weight:500;font-size:13px">(${todo.length})</span>`:''}</h2><span class="mut hm" style="font-size:12px">Glissez une fiche sur une case, ou cliquez-la puis cliquez la case.</span></div>
 <div class="tgrid">${progGroups(todo).map(([l,L])=>`<div class="tgrp"><div class="tgh"><b>${esc(l.nom)}</b><span class="mut">${esc(l.ville||'')}${l.zone?' · '+esc(zone(l.zone).nom):''}</span><span class="tgn">${L.length}</span></div>${L.map(({d,r})=>{const liv=(d.panier||[]).every(p=>p.st==='livre');return `<div class="todo ${ui.sel===d.id?'sel':''}" draggable="true" data-pick="${d.id}"><div class="tl"><b>${esc(objCourt(d.objet,l))}</b><button class="hbtn" data-edhest="${d.id}" title="Modifier les heures prévues">${hEst(d)?`${fr(r,1)} / ${fr(hEst(d))} h`:'heures'} ✎</button></div><div class="mut">${d.bc?'BC reçu':'BC attendu'} · ${liv?'matériel livré':'matériel en commande'}</div></div>`}).join('')}</div>`).join('')}</div>${todo.length?'':'<div class="mut">Rien à programmer.</div>'}
 <div class="note">Les heures posées = le temps libre du technicien ce jour-là (contrat de chacun réparti sur 4,5 jours : 35 h → 7,5 h du lundi au jeudi + 5 h le vendredi), sans dépasser le reste à faire. Cliquez sur les heures d’un bloc ou d’une fiche pour les modifier. Alerte si le technicien est absent ou déjà plein.</div></div></div>`}
const cgMal=c=>c&&c.type==='Maladie';
const cgLbl=c=>esc(c.type||'Congé')+(cgMal(c)?(c.arret?' (arrêt fourni)':' (arrêt à fournir)'):c.statut==='att'?' (à valider)':'');
const CGT=['Congés payés','RTT','Maladie','Absent','Formation','Récupération'];
function cgDlg(c,tid,d){const T=techs();if(!T.length){ui.msg='Ajoutez d’abord un technicien dans Équipe.';render();return}
 dlg(`<h2>${c?'Modifier le congé / l’absence':'Congé ou absence'}</h2>
 <label>Technicien<select id="cq1">${T.map(t=>`<option value="${t.id}" ${t.id===tid?'selected':''}>${esc(t.nom)}</option>`).join('')}</select></label>
 <div class="form2"><label>Du<input type="date" id="cq2" value="${d}"></label><label>Au<input type="date" id="cq3" value="${d}" ${c?'disabled':''}></label></div>
 <label>Type<select id="cq4">${CGT.map(x=>`<option ${(c?c.type:'Congés payés')===x?'selected':''}>${x}</option>`).join('')}</select></label>
 <div id="cqmal" style="${c&&cgMal(c)?'':'display:none'}"><div style="margin:8px 0 4px;font-weight:600;font-size:13px">Arrêt de travail</div>
 <label style="display:flex;gap:10px;align-items:center;font-weight:500;min-height:40px"><input type="radio" name="cq6" value="0" ${c&&c.arret?'':'checked'} style="width:20px;min-height:20px">Pas encore fourni</label>
 <label style="display:flex;gap:10px;align-items:center;font-weight:500;min-height:40px"><input type="radio" name="cq6" value="1" ${c&&c.arret?'checked':''} style="width:20px;min-height:20px">Arrêt fourni par le technicien</label></div>
 <div id="cqst" style="${c&&cgMal(c)?'display:none':''}"><div style="margin:8px 0 4px;font-weight:600;font-size:13px">État</div>
 <label style="display:flex;gap:10px;align-items:center;font-weight:500;min-height:40px"><input type="radio" name="cq5" value="att" ${c&&c.statut==='att'?'checked':''} style="width:20px;min-height:20px">Demande de congé (à accepter plus tard)</label>
 <label style="display:flex;gap:10px;align-items:center;font-weight:500;min-height:40px"><input type="radio" name="cq5" value="ok" ${!c||c.statut==='ok'?'checked':''} style="width:20px;min-height:20px">Congé accepté / absence confirmée (la journée est bloquée)</label></div>
 <div class="mut" style="font-size:13px">Samedis et dimanches ignorés. Les interventions déjà posées ces jours-là sont retirées si le congé est accepté.</div>
 ${c?`<button class="btn sm gh" data-cgdel="${c.id}" style="color:var(--r);margin-top:10px">Supprimer ce congé</button>`:''}`,()=>{
  const t=$('cq1').value,ty=$('cq4').value,mal=ty==='Maladie',st=mal?'ok':document.querySelector('input[name=cq5]:checked').value,ar=mal&&document.querySelector('input[name=cq6]:checked').value==='1';let a=pd($('cq2').value),b=c?a:pd($('cq3').value);
  if(!$('cq2').value||b<a){$('cq3').focus();return false}
  if(c)del('conges',c.id);let n=0,k=0;
  while(a<=b&&n<120){if(a.getDay()%6){const di=iso(a);put('conges',{id:t+'_'+di,tech:t,date:di,statut:st,type:ty,...(mal?{arret:ar}:{})});if(st==='ok')all('affect').filter(x=>x.tech===t&&x.date===di).forEach(x=>{del('affect',x.id);k++});}a=addD(a,1);n++}
  ui.msg=mal?`Maladie enregistrée : la journée est bloquée${ar?'':', arrêt de travail à récupérer'}.`+(k?` ${k} intervention(s) retirée(s) du planning.`:''):(st==='ok'?'Congé / absence enregistré : la journée est bloquée.':'Demande de congé notée : à accepter dans le planning ou le tableau de bord.')+(k?` ${k} intervention(s) retirée(s) du planning.`:'')});
 $('cq4').onchange=()=>{const m=$('cq4').value==='Maladie';$('cqmal').style.display=m?'':'none';$('cqst').style.display=m?'none':''}}
function vCharge(){const T=techs(),W=[...Array(8)].map((_,i)=>monOf(ui.wk+i));
 const cell=(t,m)=>{let h=0,c=0,cg=0;for(let i=0;i<5;i++){const x=dayLoad(t,iso(addD(m,i)));c+=x.cap;if(x.cg)cg+=x.cap;else h+=x.h}const p=c?(h+cg)/c*100:0;return {h,c,cg,p}};
 const rest=aProg().reduce((s,x)=>s+x.r,0);
 let free=0;T.forEach(t=>W.forEach(m=>{const x=cell(t,m);free+=Math.max(0,x.c-x.h-x.cg)}));
 return `<div class="row" style="margin-bottom:12px"><button class="btn sm gh" data-wk="-4">‹ 4 sem.</button><b>Semaines ${weekNo(W[0])} à ${weekNo(W[7])}</b><button class="btn sm gh" data-wk="4">4 sem. ›</button>${ui.wk?'<button class="btn sm gh" data-wk="0">Aujourd’hui</button>':''}</div>
 <div class="grid g3" style="margin-bottom:16px"><div class="kpi"><div>Reste à programmer</div><div>${fr(rest)} h</div></div><div class="kpi"><div>Capacité libre (8 sem.)</div><div>${fr(free)} h</div></div><div class="kpi" style="background:var(--${rest>free?'r':'g'}-l);color:var(--${rest>free?'r':'g'})"><div>${rest>free?'Équipe surchargée':'Charge absorbable'}</div><div>${free?fr(rest/free*100):'–'} %</div></div></div>
 <div class="card scroll"><table class="load"><thead><tr><th>Technicien</th>${W.map(m=>`<th>S${weekNo(m)}<div class="mut" style="font-weight:400">${dcourt(iso(m))}</div></th>`).join('')}</tr></thead><tbody>
 ${T.map(t=>`<tr><td><b>${esc(t.nom)}</b>${t.st?' <span class="tag">ST</span>':''}<div class="mut">${frh(t.cap||CAP0)} h/sem.</div></td>${W.map((m,i)=>{const x=cell(t,m),k=x.p===0?'l0':x.p<=85?'l1':x.p<=100?'l2':'l3';
  return `<td><button class="lc ${k}" data-gowk="${ui.wk+i}" title="Ouvrir la semaine"><b>${fr(x.p)} %</b>${fr(x.h,1)} h${x.cg?' + congé '+fr(x.cg,0)+' h':''}</button></td>`}).join('')}</tr>`).join('')}
 <tr><td><b>Équipe</b></td>${W.map(m=>{let h=0,c=0;T.forEach(t=>{const x=cell(t,m);h+=x.h+x.cg;c+=x.c});const p=c?h/c*100:0;return `<td class="mut" style="text-align:center;padding:6px"><b>${fr(p)} %</b><br>${frh(h)}/${frh(c)} h</td>`}).join('')}</tr>
 </tbody></table></div>
 <div class="note">Charge = heures d’intervention planifiées + congés validés, rapportées aux heures du contrat (35 h pour les techniciens, modifiable dans Équipe ; réparti sur 4,5 jours). Vert jusqu’à 85 %, jaune jusqu’à 100 %, rouge au-delà. Un clic ouvre la semaine.</div>`}

/* ---------- Commandes ---------- */
/* ================= statistiques : camemberts ================= */
const SC=['#257de0','#f47230','#00b894','#f2a600','#ee7fac','#008a17','#6a4ce2','#ec4647'];
function pieSvg(D,fmt,center){const tot=D.reduce((a,x)=>a+x.v,0);if(!tot)return '<div class="pie"><div class="pie0">Pas encore de données</div></div>';
 const R=92,r=54,c=100;let a=-Math.PI/2;const P=(rad,t)=>`${(c+rad*Math.cos(t)).toFixed(2)} ${(c+rad*Math.sin(t)).toFixed(2)}`;
 const sl=D.filter(x=>x.v>0).map(x=>{const f=x.v/tot,b=a+f*2*Math.PI-(f>=0.9999?0.0001:0),m=(a+b)/2,big=b-a>Math.PI?1:0,tip=`${x.lb} : ${fmt(x.v)} (${fr(f*100,0)} %)${x.sub?' · '+x.sub:''}`;
  const d=`M ${P(R,a)} A ${R} ${R} 0 ${big} 1 ${P(R,b)} L ${P(r,b)} A ${r} ${r} 0 ${big} 0 ${P(r,a)} Z`;
  const lab=f>=0.08?`<text x="${(c+(R+r)/2*Math.cos(m)).toFixed(1)}" y="${(c+(R+r)/2*Math.sin(m)).toFixed(1)}" class="pielab">${fr(f*100,0)}%</text>`:'';a=b;
  return `<g class="sl" style="--dx:${(6*Math.cos(m)).toFixed(1)}px;--dy:${(6*Math.sin(m)).toFixed(1)}px" data-tip="${esc(tip)}"><path d="${d}" fill="${x.col}"></path>${lab}</g>`}).join('');
 const ct=center||[fmt(tot),'au total'];
 return `<div class="pie"><div class="pwrap"><svg viewBox="-8 -8 216 216" role="img" aria-label="${esc(D.map(x=>`${x.lb} ${fmt(x.v)}`).join(', '))}"><defs><radialGradient id="pg" cx="50%" cy="35%" r="65%"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".12"/></radialGradient></defs>${sl}<circle cx="100" cy="100" r="${R}" fill="url(#pg)" pointer-events="none"/><circle cx="100" cy="100" r="${r-1}" class="phole"/><text x="100" y="96" class="pc1">${esc(ct[0])}</text><text x="100" y="116" class="pc2">${esc(ct[1])}</text></svg></div>
 <div class="plg">${D.map(x=>`<div class="plr" data-tip="${esc(x.lb+' : '+fmt(x.v)+(x.sub?' · '+x.sub:''))}"><i style="background:${x.col}"></i><span class="pll">${esc(x.lb)}${x.sub?`<small>${esc(x.sub)}</small>`:''}</span><b>${fmt(x.v)}</b><span class="mut">${fr(tot?x.v/tot*100:0,0)} %</span></div>`).join('')}</div></div>`}
/* heures réelles d'un chantier : jours passés = heures pointées par le technicien (réparties si plusieurs chantiers ce jour-là), sinon heures du planning ; jours à venir = planning */
function hReel(did){const td=iso(TODAY);let fait=0,avenir=0,pointe=0;const A=all('affect');
 A.filter(a=>a.doss===did).forEach(a=>{if(a.date>td){avenir+=a.h||0;return}
  const hp=get('heures',a.tech+'_'+a.date);if(hp&&hp.h!=null&&hp.h!==''){const tot=A.filter(x=>x.tech===a.tech&&x.date===a.date).reduce((s,x)=>s+(x.h||0),0)||1;const v=num(hp.h)*(a.h||0)/tot;fait+=v;pointe+=v}else fait+=a.h||0});
 return {fait,avenir,pointe,plan:fait+avenir}}
/* matériel acheté hors budget (non prévu au devis) */
const FOURS=['REXEL','SONEPAR','CGED','YESSS','Würth','Leroy Merlin','Point P'];
const hbTot=d=>(d.hb||[]).reduce((a,x)=>a+(x.mt||0),0);
function hbCard(d){const L=d.hb||[],t=hbTot(d),f=fapv(d.fapv);
 return `<div class="card"><div class="row"><h2 style="margin:0;flex:1">Matériel hors budget</h2><button class="btn sm pri" data-hbadd="${d.id}">+ Ajouter</button></div>
 <div class="mut" style="margin:4px 0 8px">Achats non prévus au devis. Ils sont déduits de la marge dans les Statistiques.</div>
 ${L.map(x=>`<div class="row hbr"><div style="flex:1;min-width:0"><b>${esc(x.lib||'Matériel')}</b><div class="mut">${esc(x.four||'?')} · ${dcourt(x.date)}</div></div><b>${eur(x.mt)}</b><button class="hbtn" data-hbed="${d.id}|${x.id}" aria-label="Modifier">✎</button></div>`).join('')||'<div class="mut">Aucun achat hors budget.</div>'}
 ${L.length?`<div class="row hbr" style="border-top:2px solid var(--line)"><b style="flex:1">Total hors budget</b><b style="color:var(--r)">${eur(t)}</b><span style="width:26px"></span></div>${f?`<div class="mut" style="font-size:13px">Marge brute FAPV ${eur(Math.round(f.mb))} (${fr(f.mbp,1)} %) → avec ce matériel : <b>${eur(Math.round(f.mb-t))} (${fr((f.mb-t)/d.fapv.pv*100,1)} %)</b></div>`:''}`:''}</div>`}
function hbDlg(did,id){const d=get('dossiers',did),x=id?(d.hb||[]).find(y=>y.id===id):null,fo=x?x.four:'';const autre=fo&&!FOURS.includes(fo);
 dlg(`<h2>${x?'Modifier l’achat':'Matériel hors budget'}</h2>
 <label>Désignation<input id="hb1" value="${esc(x?x.lib:'')}" placeholder="Ex. 2 blocs BAES supplémentaires, câble…"></label>
 <div class="form2"><label>Montant HT (€)<input id="hb2" inputmode="decimal" value="${x?String(x.mt).replace('.',','):''}"></label><label>Date<input type="date" id="hb3" value="${x?x.date:iso(TODAY)}"></label></div>
 <label>Fournisseur<select id="hb4">${FOURS.map(f=>`<option ${f===fo?'selected':''}>${f}</option>`).join('')}<option value="__autre" ${autre?'selected':''}>Autre…</option></select></label>
 <label id="hb5w" style="${autre?'':'display:none'}">Nom du fournisseur<input id="hb5" value="${esc(autre?fo:'')}" placeholder="Ex. quincaillerie locale"></label>
 ${x?`<button class="btn sm gh" data-hbdel="${did}|${x.id}" style="color:var(--r);margin-top:10px">Supprimer cet achat</button>`:''}`,()=>{
  const mt=num($('hb2').value),sel=$('hb4').value,four=sel==='__autre'?$('hb5').value.trim():sel;
  if(!mt){$('hb2').focus();return false}if(!four){$('hb5').focus();return false}
  const D2=mut('dossiers',did);D2.hb=D2.hb||[];const o={id:x?x.id:nid('hb'),lib:$('hb1').value.trim(),mt,date:$('hb3').value||iso(TODAY),four};
  const i=D2.hb.findIndex(y=>y.id===o.id);if(i>=0)D2.hb[i]=o;else D2.hb.push(o);put('dossiers',D2)});
 $('hb4').onchange=()=>{const a=$('hb4').value==='__autre';$('hb5w').style.display=a?'':'none';if(a)$('hb5').focus()};setTimeout(()=>{const i=$('hb1');if(i)i.focus()},50)}
function rentaReel(d){const f=fapv(d.fapv);if(!f)return null;const F=d.fapv,hF=(F.hc||0)+(F.hch||0),h=hReel(d.id),taux=hF?f.mo/hF:60,fini=d.etape>=6,hT=!h.plan?hF:fini?h.plan:h.plan+Math.max(0,hF-h.plan),moR=hT*taux,hb=hbTot(d),prcR=f.prc-f.mo+moR+hb,mb=d.fapv.pv-prcR;
 return {mb,mbp:mb/d.fapv.pv*100,hF,hT,h,f,fini,hb,ecart:hT-hF}}
const fdet=f=>f&&f.pv&&((f.hc||0)+(f.hch||0)+(f.fo||0)+(f.pan||0)+(f.moy||0)+(f.fch||0)+(f.st||0)+((f.sts||[]).length)>0);
function vStats(){const yr=d=>String(d.devisEnv||d.recu||d.cree||'').slice(0,4);
 const A0=all('dossiers').filter(d=>inZf(dzone(d)));const ys=[...new Set(A0.map(yr).filter(Boolean))].sort().reverse();
 const A=A0.filter(d=>!ui.sy||yr(d)===ui.sy),pv=d=>d.fapv&&d.fapv.pv||0,ch=A.filter(d=>!d.refus&&d.etape>=3);
 const eurk=v=>eur(Math.round(v));
 // 1. avancement des travaux
 const G=[['À faire (à programmer)',d=>d.etape<=4,SC[1]],['En cours',d=>d.etape===5,SC[0]],['Terminés',d=>d.etape>=6,SC[5]]];
 const av=G.map(([lb,f,col])=>{const L=ch.filter(f);return {lb,col,v:L.reduce((a,d)=>a+pv(d),0),sub:L.length+' chantier'+(L.length>1?'s':'')}});
 const avn=G.map(([lb,f,col])=>({lb,col,v:ch.filter(f).length}));
 // 2. rentabilité des chantiers
 const fap=false;const R=ch.filter(d=>fdet(d.fapv)).map(d=>{const r=rentaReel(d);return {d,r,f:fap?r.f:{mb:r.mb,mbp:r.mbp}}}),sans=ch.length-R.length;
 const HH=ch.map(d=>({d,h:hReel(d.id),e:hEst(d)}));const hf=HH.reduce((a,x)=>a+x.h.fait,0),ha=HH.reduce((a,x)=>a+x.h.avenir,0),hr=HH.reduce((a,x)=>a+Math.max(0,x.e-x.h.plan),0);
 const hp=[{lb:'Heures faites',col:SC[5],v:hf,sub:'pointées ou prévues au planning, jours passés'},{lb:'Planifiées à venir',col:SC[0],v:ha},{lb:'Reste à planifier',col:SC[1],v:hr,sub:'heures FAPV pas encore au planning'}];
 const B=[['Objectif atteint (≥ 21,2 %)',x=>x.f.mbp>=21.2-1e-9,SC[5]],['Correcte (10 à 21,2 %)',x=>x.f.mbp>=10&&x.f.mbp<21.2-1e-9,SC[3]],['Faible (0 à 10 %)',x=>x.f.mbp>=0&&x.f.mbp<10,SC[1]],['Perte (marge négative)',x=>x.f.mbp<0,SC[7]]];
 const rb=B.map(([lb,f,col])=>({lb,col,v:R.filter(f).length}));
 const mbT=R.reduce((a,x)=>a+x.f.mb,0),pvT=R.reduce((a,x)=>a+pv(x.d),0);
 // 3. rentabilité par zone
 const Z=zones().filter(z=>R.some(x=>dzone(x.d)===z.id));
 const rz=Z.map((z,i)=>{const L=R.filter(x=>dzone(x.d)===z.id),m=L.reduce((a,x)=>a+x.f.mb,0),p=L.reduce((a,x)=>a+pv(x.d),0);return {lb:z.nom,col:SC[i%3===0?0:i%3===1?2:6],v:Math.max(0,m),sub:`CA ${eurk(p)} · taux ${fr(p?m/p*100:0,1)} % (FAPV ${fr(p?L.reduce((a,x)=>a+x.r.f.mb,0)/p*100:0,1)} %) · ${L.length} chantier${L.length>1?'s':''}`}});
 // 4. devis
 const Dv=[['Envoyés, sans réponse',d=>!d.refus&&!d.attente&&d.etape===2,SC[0]],['En attente (budget / sans retour)',d=>!d.refus&&d.attente&&d.etape===2,SC[3]],['Acceptés',d=>!d.refus&&d.etape>=3,SC[5]],['Refusés',d=>!!d.refus,SC[7]]];
 const dv=Dv.map(([lb,f,col])=>{const L=A.filter(d=>d.etape>=2||d.refus).filter(f);return {lb,col,v:L.reduce((a,d)=>a+pv(d),0),sub:L.length+' devis'}});
 const dec=dv[2].v+dv[3].v;
 const top=R.slice().sort((a,b)=>a.f.mbp-b.f.mbp);
 const mF=R.reduce((a,x)=>a+x.r.f.mb,0),caA=ch.reduce((a,d)=>a+pv(d),0),tauxG=pvT?mbT/pvT*100:0,tauxF=pvT?mF/pvT*100:0,htot=hf+ha+hr;
 const kp=(lb,v,sub,cls)=>`<div class="skpi ${cls||''}"><div class="sk1">${lb}</div><div class="sk2">${v}</div><div class="sk3">${sub}</div></div>`;
 const card=(t,sub,body,foot)=>`<div class="card scard"><h2>${t}</h2><div class="mut ssub">${sub}</div>${body}${foot?`<div class="sfoot">${foot}</div>`:''}</div>`;
 return `<div class="head"><h1>Statistiques</h1></div>
 <div class="chips">${zoneChips()}<span style="flex:1"></span>${['',...ys].map(y=>`<button class="chip ${(ui.sy||'')===y?'on':''}" data-sy="${y}">${y||'Toutes les années'}</button>`).join('')}</div>
 <div class="skpis">${kp('Chantiers acceptés',eurk(caA),`${ch.length} chantier${ch.length>1?'s':''} HT`)}${kp('Marge globale',R.length?fr(tauxG,1)+' %':'—',R.length?`${eurk(mbT)} · FAPV ${fr(tauxF,1)} %`:'aucune FAPV détaillée',R.length?(tauxG>=21.2-1e-9?'ok':tauxG>=10?'mid':'bad'):'')}${kp('Heures faites',fr(hf,0)+' h',`sur ${fr(htot,0)} h prévues`)}${kp('Transformation devis',dec?fr(dv[2].v/dec*100,0)+' %':'—','acceptés / réponses, en €')}</div>
 <h3 class="ssec">Chantiers</h3>
 <div class="stg">
  ${card('Travaux à faire, en cours, terminés','Chantiers acceptés, en montant HT des devis.',pieSvg(av,eurk,[eurk(caA),ch.length+' chantiers']),`En nombre : ${avn.map(x=>`${x.lb.split(' (')[0].toLowerCase()} <b>${x.v}</b>`).join(' · ')}`)}
  ${card('Avancement en heures','Heures déjà passées, planifiées et restant à planifier.',pieSvg(hp,v=>fr(v,0)+' h',[fr(htot,0)+' h','au total']),htot?`<b>${fr(hf/htot*100,0)} %</b> des heures sont faites.`:'')}
 </div>
 <h3 class="ssec">Rentabilité</h3>
 <div class="stg">
  ${card('Rentabilité des chantiers','FAPV corrigée par les heures passées et planifiées et le matériel hors budget. Objectif 21,2 %.',pieSvg(rb,v=>String(v),[String(R.length),'chantiers']),R.length?`Marge prévue (FAPV) ${eurk(mF)} → <b>actuelle ${eurk(mbT)} (${fr(tauxG,1)} %)</b>${sans?` · ${sans} sans FAPV détaillée`:''}`:(sans?`${sans} chantier${sans>1?'s':''} sans FAPV détaillée.`:''))}
  ${card('Rentabilité par zone','Part de la marge globale (€) apportée par chaque zone.',pieSvg(rz,eurk,[eurk(mbT),'de marge']),'')}
 </div>
 <h3 class="ssec">Devis</h3>
 <div class="stg">
  ${card('Réponses aux devis','Montant HT des devis envoyés selon leur réponse.',pieSvg(dv,eurk,[eurk(dv.reduce((a,x)=>a+x.v,0)),'envoyés']),dec?`Taux de transformation : <b>${fr(dv[2].v/dec*100,0)} %</b> en montant.`:'')}
  <div class="card scard"><h2>En résumé</h2><div class="mut ssub">Devis envoyés sur la période choisie.</div><div class="sres">${dv.map(x=>`<div><i style="background:${x.col}"></i><span>${esc(x.lb)}</span><b>${esc(x.sub)}</b><b>${eurk(x.v)}</b></div>`).join('')}</div></div>
 </div>
 <h3 class="ssec">Détail</h3>
 <div class="card"><h2>Marge par chantier</h2><div class="mut" style="margin-bottom:8px">Rentabilité globale, du moins rentable au plus rentable. Le trait marque l’objectif de 21,2 %. Entre parenthèses : la marge prévue dans la FAPV et les heures.</div>
 ${top.map(x=>{const l=lyc(x.d.lyc),p=x.f.mbp,w=p<0?4:Math.max(1,Math.min(100,p/40*100));return `<a class="mrow" href="#dossier-${x.d.id}" data-tip="${esc(`${l.nom} – ${x.d.objet} : marge ${eurk(x.f.mb)} sur ${eurk(pv(x.d))} HT (${fr(p,1)} %)`)}"><span class="mn"><b>${esc(l.nom)}</b> <span class="mut">${esc(objCourt(x.d.objet,l))}</span><small class="mut mh">FAPV ${fr(x.r.f.mbp,1)} % · ${fr(x.r.h.fait,0)} h passées${x.r.h.avenir?' + '+fr(x.r.h.avenir,0)+' h prévues':''} / ${fr(x.r.hF,0)} h FAPV${x.r.h.plan&&Math.abs(x.r.ecart)>=0.5?` <b style="color:${x.r.ecart>0?'var(--r)':'var(--g)'}">(${x.r.ecart>0?'dépassement +':'gain '}${fr(Math.abs(x.r.ecart),0)} h)</b>`:''}${x.r.hb?` · <b style="color:var(--r)">+${eur(x.r.hb)} hors budget</b>`:''}${x.r.fini?'':' · <i>non terminé</i>'}</small></span><span class="mb"><span style="width:${w}%;background:${p<0?SC[7]:p<10?SC[1]:p<21.2-1e-9?SC[3]:SC[5]}"></span><i style="left:${21.2/40*100}%"></i></span><b class="mv">${fr(p,1)} %</b></a>`}).join('')||'<div class="mut">Aucun chantier accepté avec une FAPV détaillée.</div>'}</div>`}
function vCommandes(){const L=all('dossiers').filter(d=>(d.panier||[]).length&&d.etape<7&&inZf(dzone(d)));
 const c={afaire:0,partiel:0,commande:0,livre:0};L.forEach(d=>d.panier.forEach(p=>c[p.st]=(c[p.st]||0)+1));
 return `<div class="head"><h1>Commandes à faire</h1></div><div class="chips">${zoneChips()}</div>
 <div class="grid" style="grid-template-columns:repeat(4,minmax(0,1fr));margin-bottom:16px"><div class="kpi" style="background:var(--o-l);color:var(--o)"><div>À commander</div><div>${c.afaire}</div></div><div class="kpi" style="background:var(--r-l);color:var(--r)"><div>Partiellement commandé</div><div>${c.partiel}</div></div><div class="kpi" style="background:var(--b-l);color:var(--b)"><div>Commandé</div><div>${c.commande}</div></div><div class="kpi" style="background:var(--g-l);color:var(--g)"><div>Livré</div><div>${c.livre}</div></div></div>
 ${L.map(d=>{const l=lyc(d.lyc);return `<div class="card" style="margin-bottom:16px"><div class="row" style="margin-bottom:8px"><div style="flex:1"><h2 style="margin:0">${esc(l.nom)} · ${esc(l.ville)}</h2><div class="mut">${esc(zone(l.zone).nom)} · ${esc(d.objet)}</div></div>
 <button class="btn sm gh" data-allcmd="${d.id}">Tout marquer commandé</button><a class="btn sm gh" href="#dossier-${d.id}">Ouvrir le dossier</a></div>
 <table class="stack"><thead><tr><th>Article</th><th>Référence</th><th class="n">Qté</th><th>Fournisseur</th><th>Statut</th></tr></thead><tbody>
 ${d.panier.map((p,i)=>`<tr><td>${esc(p.art)}</td><td>${esc(p.ref)}</td><td class="n">${esc(p.qte)}</td><td>${esc(p.four)}</td><td><button class="btn sm gh" data-cyc="${d.id}:${i}" title="Changer le statut">${stPill(p.st)} ✎</button>${resteHtml(p)}</td></tr>`).join('')}</tbody></table></div>`}).join('')||'<div class="card empty">Aucun panier en cours.</div>'}
 <div class="note">Les lignes arrivent quand un devis passe en « accepté ». Cliquez un statut pour le changer : à commander, partiellement commandé (avec ce qui reste à commander), commandé ou livré.</div>`}

/* ---------- Appli téléphone (technicien) ---------- */
function vPhone(frame){const T=techs();const tid=me&&me.role==='tech'?me.tech:(ui.phoneTech||(T[0]&&T[0].id));const t=tech(tid);
 if(!t)return frame?'<div class="card empty">Ajoutez un technicien dans Équipe.</div>':pickHtml();
 const td=iso(TODAY),A=all('affect').filter(p=>p.tech===t.id).sort((a,b)=>a.date.localeCompare(b.date));
 const today=A.filter(p=>p.date===td),cur=get('dossiers',ui.cur);
 const hs=all('heures').filter(h=>h.tech===t.id&&h.date>=iso(MON0)).reduce((a,h)=>a+(h.h||0),0);
 const back='<button class="btn sm gh" data-tv="jour">‹ Retour</button>';let body;
 if(cur&&ui.tv==='autoc'){const ac=cur.autoc||[];body=`${back}<h2>Autocontrôle – ${esc(lyc(cur.lyc).nom)}</h2>${AUTOC.map((a,i)=>`<label style="display:flex;gap:10px;align-items:center;font-weight:500;min-height:44px"><input type="checkbox" style="width:22px;min-height:22px" data-ac="${i}" ${ac[i]?'checked':''}>${a}</label>`).join('')}<label>Constat / réserve<textarea data-g2="constat">${esc(cur.constat)}</textarea></label>`}
 else if(cur&&ui.tv==='pv')body=`${back}<h2>PV de fin – ${esc(lyc(cur.lyc).nom)}</h2>${cur.pv?`<div class="ok">PV signé par ${esc(cur.pv.nom)} le ${esc(cur.pv.quand)}.<br>Empreinte ${esc(cur.pv.empreinte)}.</div>`:
  `<div class="mut">${esc(cur.objet)}</div>${(cur.autoc||[]).length&&cur.autoc.every(Boolean)?'':'<div class="alert">Autocontrôle incomplet.</div>'}<label>Nom et fonction du signataire<input id="signom"></label><div class="mut">Signature du client</div><canvas class="sig" id="sig"></canvas><div class="row"><button class="btn gh sm" data-a="sigclear">Effacer</button><button class="btn pri" data-a="sign" style="flex:1">Valider la signature</button></div><div class="note">Enregistrés : nom, date, heure ; PDF verrouillé par empreinte.</div>`}`;
 else if(cur&&ui.tv==='photos')body=`${back}<h2>Constats – ${esc(lyc(cur.lyc).nom)}</h2><label>Ce que j’ai constaté<textarea data-g2="constat">${esc(cur.constat)}</textarea></label><label>Photos<input type="file" accept="image/*" multiple></label><div class="note">Le texte est envoyé au bureau dès la saisie.</div>`;
 else if(cur&&ui.tv==='plans'){const P=pointsOf(cur.id),mineP=P.filter(p=>p.statut!=='termine');body=`${back}<h2>Plans et points – ${esc(lyc(cur.lyc).nom)}</h2>${vPlans(cur,true)}<div class="row"><h2 style="margin:8px 0 0;flex:1">Points à traiter (${mineP.length})</h2><button class="btn sm pri" data-a="newpoint">+ Point</button></div>${mineP.map(p=>`<div class="task clk" data-open-pt="${p.id}" style="grid-template-columns:36px minmax(0,1fr) auto"><span class="pnum" style="--c:${PST[p.statut][1]}">${p.num}</span><div><div class="t">${esc(p.titre)}</div><div class="mut">${esc(p.cat)}${p.tech===t.id?' · pour moi':''}</div></div>${stPt(p.statut)}</div>`).join('')||'<div class="mut">Aucun point ouvert.</div>'}`}
 else if(cur&&ui.tv==='trav'){body=`${back}<h2>Rapport d’intervention – ${esc(lyc(cur.lyc).nom)}</h2><div class="mut" style="margin-bottom:6px">${esc(cur.objet)}</div>${travHtml(cur,false)}`}
 else if(cur&&ui.tv==='rv'){body=`${back}<button class="btn pri" data-printrv="${cur.id}" style="margin:0 0 10px">🖨 Imprimer</button>${rvBody(cur)}`}
 else if(cur&&(ui.tv==='docs'||ui.tv==='doc')){body=`${ui.doc?'':back}<h2>Documents – ${esc(lyc(cur.lyc).nom)}</h2>${vDocs(cur,true)}`}
 else if(ui.tv==='heures')body=`${back}<h2>Pointer mes heures</h2><div class="mut">Semaine : <b>${fr(hs,1)} h</b> sur ${frh(t.cap||CAP0)} h</div><label>Heures aujourd’hui<input id="hj" inputmode="decimal" value="${(get('heures',t.id+'_'+td)||{}).h??''}"></label><button class="btn pri" data-a="heures">Enregistrer</button>`;
 else if(ui.tv==='conge')body=`${back}<h2>Demander un congé</h2><label>Du<input type="date" id="cg1" value="${iso(addD(TODAY,7))}"></label><label>Au<input type="date" id="cg2" value="${iso(addD(TODAY,7))}"></label><label>Type<select id="cgt"><option>Congés payés</option><option>RTT</option><option>Formation</option></select></label><button class="btn pri" data-a="conge">Envoyer au conducteur</button>`;
 else body=`${today.length?today.map(p=>{const d=get('dossiers',p.doss);if(!d)return '';const l=lyc(d.lyc);return `<div class="card"><span class="pill p-b">${STEPS[d.etape]}</span> <span class="mut">${fr(p.h,1)} h prévues</span><h2 style="margin:8px 0 2px">${esc(l.nom)}</h2><div class="mut">${esc(l.ville)}${l.contact?' · '+esc(l.contact):''}</div><p>${esc(d.objet)}</p><div class="mut">${esc(d.visite)}</div>
  <div class="grid" style="margin-top:12px;gap:8px">${d.etape===4?`<button class="btn big gh" data-start="${d.id}">Démarrer l’intervention</button>`:''}${constatsOf(d.id).length?`<button class="btn big pri" data-open="${d.id}" data-v="trav">Rapport d’intervention · ${trCount(d.id).f}/${constatsOf(d.id).length} faits</button>`:''}<button class="btn big ${constatsOf(d.id).length?'gh':'pri'}" data-open="${d.id}" data-v="plans">Plans et points (${pointsOf(d.id).filter(p=>p.statut!=='termine').length} ouverts)</button><button class="btn big gh" data-open="${d.id}" data-v="rv">Rapport de visite${constatsOf(d.id).length?' ('+constatsOf(d.id).length+' constats)':''}</button><button class="btn big gh" data-open="${d.id}" data-v="docs">Documents et réserves (${docsOf(d.id).length})</button><button class="btn big gh" data-open="${d.id}" data-v="photos">Constats</button><button class="btn big gh" data-open="${d.id}" data-v="autoc">Autocontrôle (${(d.autoc||[]).filter(Boolean).length}/${AUTOC.length})</button><button class="btn big gh" data-open="${d.id}" data-v="pv">Faire signer le PV</button></div></div>`}).join(''):'<div class="card mut">Pas d’intervention aujourd’hui.</div>'}
  <h2 style="margin:6px 0 0">À venir</h2>${A.filter(p=>p.date>td).slice(0,8).map(p=>{const d=get('dossiers',p.doss);return `<div class="row mut" style="justify-content:space-between"><span><b>${dfr(p.date)}</b> ${d?esc(lyc(d.lyc).nom):''}</span><span>${fr(p.h,1)} h</span></div>`}).join('')||'<div class="mut">Rien de planifié.</div>'}
  <button class="btn big gh" data-tv="heures">Pointer mes heures · ${fr(hs,1)} / ${frh(t.cap||CAP0)} h</button><button class="btn big gh" data-tv="conge">Demander un congé</button>`;
 const top=`<b>${esc(t.nom)}</b>${t.st?' <span class="tag">ST</span>':''}<div style="font-size:13px">Mon planning · ${dfr(td)}</div>`;
 const msg=ui.msg?`<div class="ok">${esc(ui.msg)}</div>`:'';
 if(!frame)return `<div class="mob"><div class="top">${top}</div><div class="in">${msg}${body}<button class="btn sm gh" data-a="whoami" style="margin-top:20px">Changer d’utilisateur</button>${LOGOUT()}</div></div>`;
 return `${phoneHead()}<div class="row" style="margin:-8px 0 14px"><span class="mut">Technicien affiché :</span><select id="techpick" style="max-width:220px" aria-label="Technicien affiché">${T.map(x=>`<option value="${x.id}" ${x.id===t.id?'selected':''}>${esc(x.nom)}</option>`).join('')}</select></div>
 <div class="card" style="margin-bottom:16px"><b>Pour l’installer sur un téléphone :</b> ouvrez le lien de cette application sur le téléphone, choisissez son nom, puis « Ajouter à l’écran d’accueil ». Tout ce que le technicien saisit (autocontrôle, PV, heures, congés) arrive ici en direct, et le planning que vous faites ici apparaît sur son téléphone.</div>
 <div class="phone"><div class="top">${top}</div><div class="in">${msg}${body}</div></div>`}
function pickHtml(){const T=techs();return `<div class="pick"><h1>Qui utilise cet appareil ?</h1><div class="mut">Ce choix reste mémorisé sur cet appareil.</div>
 <button class="btn pri big" data-me="cdt">Conducteur de travaux (tout voir)</button>${T.map(t=>`<button class="btn big" data-me="${t.id}">Technicien : ${esc(t.nom)}</button>`).join('')}${T.length?'':'<div class="mut">Aucun technicien enregistré pour l’instant.</div>'}</div>`}

function vPrint(id){const d=get('dossiers',id);if(!d)return '';const l=lyc(d.lyc),t=tech(d.tech);
 return `<div class="head"><h1>Dossier d’intervention</h1><a class="btn gh" href="#dossier-${d.id}">‹ Retour au dossier</a></div>
 <div class="print"><div style="display:flex;justify-content:space-between"><b>SBE – Dossier d’intervention</b><span>${esc(d.devis)}</span></div>
 <h3>1. Page de garde</h3><p><b>${esc(l.nom)}</b>, ${esc(l.ville)} (${esc(zone(l.zone).nom)})<br>Objet : ${esc(d.objet)}<br>Technicien : ${t?esc(t.nom):'—'}</p>
 <h3>2. Travaux à réaliser</h3><ul>${(d.panier||[]).map(p=>`<li>${esc(p.art)} × ${esc(p.qte)}</li>`).join('')||'<li>Voir devis</li>'}</ul><p style="font-size:13px">Aucun prix sur ce document.</p>
 <h3>3. Rapport de visite</h3><p>${esc(d.visite)||'—'}</p><h3>4. Consignes de sécurité</h3><p>${esc(l.consignes)||'À compléter dans la fiche lycée.'}</p>
 <h3>5. Fiche d’autocontrôle</h3><ul>${AUTOC.map(a=>`<li>☐ ${a}</li>`).join('')}</ul><h3>6. PV de fin d’intervention</h3><p>Nom du signataire : ____________ Date : ________ Signature :</p></div>`}

/* ================= terrain : plans, points, photos ================= */
const PST={ouvert:['Ouvert','#d4443b'],encours:['En cours','#2f6fd0'],averifier:['À vérifier','#d98a00'],termine:['Terminé','#2e8b57']};
const PRIO={1:'Haute',2:'Normale',3:'Basse'};
const CATS=['Réserve bureau de contrôle','Électricité','Courants faibles','Éclairage','Sécurité incendie','Contrôle d’accès','Finitions','Sécurité chantier','Autre'];
const plansOf=lid=>all('plans').filter(p=>p.lyc===lid).sort((a,b)=>(a.cree||'').localeCompare(b.cree||'')||a.nom.localeCompare(b.nom));
const pointsOf=did=>all('points').filter(p=>p.doss===did).sort((a,b)=>(a.num||0)-(b.num||0));
const stPt=s=>`<span class="pill" style="background:${PST[s][1]}22;color:${PST[s][1]}">${PST[s][0]}</span>`;
const quiSuis=()=>me&&me.role==='tech'?(tech(me.tech)||{}).nom||'Technicien':ui.role==='tech'?'Technicien':'Conducteur de travaux';
const nowTxt=()=>{const n=new Date();return `${iso(n)} ${String(n.getHours()).padStart(2,'0')}:${String(n.getMinutes()).padStart(2,'0')}`};
const LOGOUT=()=>window.SBE_ONLINE?'<button class="btn sm gh" style="margin-top:6px;width:100%" data-sblogout="1">Se déconnecter</button>':'';
const safeSrc=s=>/^(\/_blob\/|https:\/\/[a-z0-9-]+\.supabase\.co\/storage\/|data:image\/|data:application\/pdf|blob:|[a-z0-9-]+\.(png|jpe?g)$)/.test(String(s||''))?s:'';
let assets=null;

/* ---- images : réduction, PDF, envoi ---- */
async function shrink(blob,max,q){try{const img=await createImageBitmap(blob);const k=Math.min(1,max/Math.max(img.width,img.height));const c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(img,0,0,c.width,c.height);
 const b=await new Promise(r=>c.toBlob(r,'image/jpeg',q));return {blob:b,w:c.width,h:c.height}}catch(e){return null}}
function loadScript(u){return new Promise((ok,ko)=>{const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=()=>ko(new Error('Chargement impossible'));document.head.appendChild(s)})}
async function pdfPage(file,page){const B='lib/';
 if(!window.pdfjsLib)await loadScript(B+'pdf.min.js');window.pdfjsLib.GlobalWorkerOptions.workerSrc=B+'pdf.worker.min.js';
 const pdf=await window.pdfjsLib.getDocument({data:await file.arrayBuffer()}).promise;const pg=await pdf.getPage(Math.min(Math.max(1,page),pdf.numPages));
 const v=pg.getViewport({scale:1}),sc=Math.min(4,2800/Math.max(v.width,v.height)),vp=pg.getViewport({scale:sc});
 const c=document.createElement('canvas');c.width=vp.width;c.height=vp.height;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);
 await pg.render({canvasContext:x,viewport:vp}).promise;return {blob:await new Promise(r=>c.toBlob(r,'image/jpeg',0.88)),w:c.width,h:c.height,pages:pdf.numPages}}
async function storeImg(blob){if(assets){const a=await assets.upload(blob);return a.url||'/_blob/'+a.id}
 const s=blob.size>180000?await shrink(blob,1000,0.6):{blob};return await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(s.blob)})}
async function photoFiles(files){const out=[];for(const f of files){const s=await shrink(f,1600,0.8);if(!s)continue;out.push({src:await storeImg(s.blob),quand:nowTxt(),qui:quiSuis()})}return out}

/* ---- onglets du dossier ---- */
function tabsHtml(d){const P=pointsOf(d.id),open=P.filter(p=>p.statut!=='termine').length,ph=P.reduce((s,p)=>s+(p.photos||[]).length,0);
 const T=[['apercu','Vue d’ensemble'],['visite',`Visite${rvFini(d)?' ✓':constatsOf(d.id).length?' (en cours)':''}`],['docs',`Documents et photos (${docsOf(d.id).length})`],['plans',`Plans (${plansOf(d.lyc).length})`],['points',`Points (${open} ouverts)`],...(constatsOf(d.id).length&&d.etape>=3?[['trav',`Travaux (${trCount(d.id).f}/${constatsOf(d.id).length})${trCount(d.id).a?' • '+trCount(d.id).a+' à valider':''}`]]:[]),['photos',`Photos (${ph})`]];
 return `<div class="tabs" role="tablist">${T.map(([k,v])=>`<button role="tab" aria-selected="${ui.dt===k}" class="${ui.dt===k?'on':''}" data-dt="${k}">${v}</button>`).join('')}</div>`}
function vDosTab(d){return ui.dt==='trav'?`<div style="max-width:820px">${travHtml(d,true)}</div>`:ui.dt==='visite'?vVisiteDesk(d):ui.dt==='docs'?vDocs(d,false):ui.dt==='plans'?vPlans(d,false):ui.dt==='points'?vPoints(d):vPhotos(d)}

function vPlans(d,mob){const P=plansOf(d.lyc);if(!P.some(p=>p.id===ui.plan))ui.plan=P[0]?P[0].id:'';const pl=get('plans',ui.plan);
 const pts=pointsOf(d.id).filter(p=>p.plan===ui.plan);
 return `<div class="row" style="margin-bottom:10px">${P.map(p=>`<button class="chip ${p.id===ui.plan?'on':''}" data-plan="${p.id}">${esc(p.nom)}</button>`).join('')}<button class="chip" data-a="newplan">+ Plan</button></div>
 ${pl?`<div class="row" style="margin-bottom:10px"><button class="btn sm ${ui.add?'pri':'gh'}" data-a="addmode">${ui.add?'Touchez le plan pour placer le point…':'+ Point sur le plan'}</button><button class="btn sm gh" data-zoom="1.4" aria-label="Zoomer">+</button><button class="btn sm gh" data-zoom="0.7" aria-label="Dézoomer">−</button><button class="btn sm gh" data-zoom="fit">Ajuster</button>
 <span class="mut hm" style="flex:1">${pts.length} point(s) sur ce plan</span>${mob?'':`<button class="btn sm gh" data-delplan="${pl.id}">Supprimer le plan</button>`}</div>
 <div class="pv ${ui.add?'add':''}" id="pv" data-plan-id="${pl.id}" style="${mob?'height:58vh':''}"><div class="stage" id="stage"><img id="pimg" alt="${esc(pl.nom)}" src="${esc(safeSrc(pl.src))}" width="${pl.w||1000}" height="${pl.h||700}"></div><div id="pins">${pts.map(p=>`<button class="pin" data-pt="${p.id}" data-x="${p.x}" data-y="${p.y}" style="--c:${PST[p.statut][1]}" aria-label="Point ${p.num} : ${esc(p.titre)}"><span>${p.num}</span></button>`).join('')}</div></div>
 <div class="legend2">${Object.entries(PST).map(([k,[l,c]])=>`<span><i style="background:${c}"></i>${l}</span>`).join('')}</div>`
 :`<div class="card empty">Aucun plan pour ${esc(lyc(d.lyc).nom)}. Ajoutez un plan (image ou PDF) : il servira à tous les dossiers de ce site.</div>`}`}

function vPoints(d){const P=pointsOf(d.id),f=ui.pf||'actifs';
 const L=P.filter(p=>f==='tous'||(f==='actifs'?p.statut!=='termine':p.statut===f));
 const c=k=>P.filter(p=>p.statut===k).length;
 return `<div class="row" style="margin-bottom:12px"><div class="chips" style="margin:0;flex:1">${[['actifs','Non terminés'],...Object.entries(PST).map(([k,[l]])=>[k,`${l} (${c(k)})`]),['tous','Tous']].map(([k,v])=>`<button class="chip ${f===k?'on':''}" data-pf="${k}">${v}</button>`).join('')}</div>
 <button class="btn gh sm" data-a="rapport">Rapport</button><button class="btn pri sm" data-a="newpoint">+ Point</button></div>
 <div class="card"><table class="stack"><thead><tr><th>N°</th><th>Point</th><th>Statut</th><th>Priorité</th><th>Catégorie</th><th>Assigné à</th><th>Échéance</th><th class="n">Photos</th></tr></thead><tbody>
 ${L.map(p=>{const t=tech(p.tech),late=p.ech&&p.statut!=='termine'&&pd(p.ech)<TODAY;return `<tr class="clk" data-open-pt="${p.id}" tabindex="0"><td><b>${p.num}</b></td><td><b>${esc(p.titre)}</b>${p.plan&&get('plans',p.plan)?`<div class="mut">${esc(get('plans',p.plan).nom)}</div>`:p.doc&&get('docs',p.doc)?`<div class="mut">${p.ref?esc(p.ref)+' · ':''}${esc(get('docs',p.doc).nom)} p.${p.page||1}</div>`:''}</td><td>${stPt(p.statut)}</td><td>${PRIO[p.prio]||''}</td><td>${esc(p.cat)}</td><td>${t?esc(t.nom):'—'}</td><td style="${late?'color:var(--r);font-weight:700':''}">${p.ech?dcourt(p.ech):'—'}</td><td class="n">${(p.photos||[]).length||''}</td></tr>`}).join('')||'<tr><td colspan="8" class="empty">Aucun point. Placez-en un sur un plan ou créez-le ici.</td></tr>'}
 </tbody></table></div>`}

function vPhotos(d){const R=docsOf(d.id).filter(isImg);const L=[];pointsOf(d.id).forEach(p=>(p.photos||[]).forEach(ph=>L.push({p,ph})));L.sort((a,b)=>(b.ph.quand||'').localeCompare(a.ph.quand||''));
 return `${R.length?`<h2>Photos reçues (client, bureau de contrôle…)</h2><div class="gal" style="margin-bottom:16px">${R.map(x=>`<button class="ph" data-godoc="${x.id}"><img loading="lazy" alt="" src="${esc(safeSrc(x.src))}"><span>${esc(x.nom)}<br>${esc(x.cree)} · ${esc(x.par||'')}</span></button>`).join('')}</div><h2>Photos des points</h2>`:''}<div class="gal">${L.map(({p,ph})=>`<button class="ph" data-open-pt="${p.id}"><img loading="lazy" alt="" src="${esc(safeSrc(ph.src))}"><span>N° ${p.num} · ${esc(p.titre)}<br>${esc(ph.quand)} · ${esc(ph.qui)}</span></button>`).join('')}</div>${L.length?'':'<div class="card empty">Pas encore de photo. Ajoutez-en depuis un point (ordinateur ou téléphone).</div>'}`}

function vPointsAll(){const f=ui.gf||'actifs',ft=ui.gt||'';
 const P=all('points').filter(p=>{const d=get('dossiers',p.doss);return d&&inZf(dzone(d))});
 const L=P.filter(p=>(f==='tous'||(f==='actifs'?p.statut!=='termine':p.statut===f))&&(!ft||p.tech===ft));
 const by={};L.forEach(p=>(by[p.doss]=by[p.doss]||[]).push(p));
 return `<div class="head"><h1>Points terrain</h1><select id="gtech" style="max-width:220px" aria-label="Filtrer par technicien"><option value="">Tous les techniciens</option>${techs().map(t=>`<option value="${t.id}" ${ft===t.id?'selected':''}>${esc(tnom(t))}</option>`).join('')}</select></div>
 <div class="grid" style="grid-template-columns:repeat(4,minmax(0,1fr));margin-bottom:16px">${Object.entries(PST).map(([k,[l,c]])=>`<button class="kpi" style="text-align:left;background:var(--card);border-left:5px solid ${c};cursor:pointer;font:inherit;color:inherit" data-gf="${k}"><div>${l}</div><div>${P.filter(p=>p.statut===k&&(!ft||p.tech===ft)).length}</div></button>`).join('')}</div>
 <div class="chips">${[['actifs','Non terminés'],...Object.entries(PST).map(([k,[l]])=>[k,l]),['tous','Tous']].map(([k,v])=>`<button class="chip ${f===k?'on':''}" data-gf="${k}">${v}</button>`).join('')}${zoneChips()}</div>
 ${Object.entries(by).map(([did,ps])=>{const d=get('dossiers',did),l=lyc(d.lyc);return `<div class="card" style="margin-bottom:14px"><div class="row" style="margin-bottom:6px"><div style="flex:1"><h2 style="margin:0">${esc(l.nom)} · ${esc(d.objet)}</h2><div class="mut">${esc(zone(l.zone).nom)}</div></div><a class="btn sm gh" href="#dossier-${did}" data-godt="points">Ouvrir</a></div>
 ${ps.sort((a,b)=>a.num-b.num).map(p=>{const t=tech(p.tech);return `<div class="task clk" data-open-pt="${p.id}" tabindex="0" style="grid-template-columns:36px minmax(0,1fr) auto auto"><span class="pnum" style="--c:${PST[p.statut][1]}">${p.num}</span><div><div class="t">${esc(p.titre)}</div><div class="mut">${esc(p.cat)}${t?' · '+esc(t.nom):''}${p.ech?' · '+dcourt(p.ech):''}</div></div>${stPt(p.statut)}<span class="mut">${(p.photos||[]).length?(p.photos.length+' photo(s)'):''}</span></div>`}).join('')}</div>`}).join('')||'<div class="card empty">Aucun point pour ce filtre.</div>'}`}

function vRapport(id){const d=get('dossiers',id);if(!d)return '';const l=lyc(d.lyc),P=pointsOf(id);
 return `<div class="head"><h1>Rapport des points</h1><a class="btn gh" href="#dossier-${id}">‹ Retour au dossier</a></div>
 <div class="print"><div style="display:flex;justify-content:space-between"><b>SBE – Rapport des points</b><span>${dfr(iso(TODAY))}</span></div>
 <p><b>${esc(l.nom)}</b>, ${esc(l.ville)} · ${esc(d.objet)}<br>${Object.entries(PST).map(([k,[n]])=>`${n} : ${P.filter(p=>p.statut===k).length}`).join(' · ')}</p>
 ${P.map(p=>{const t=tech(p.tech);return `<div style="border-top:1px solid #ddd;padding:10px 0"><b>N° ${p.num} – ${esc(p.titre)}</b> · ${PST[p.statut][0]} · priorité ${PRIO[p.prio]||''}<br><span style="font-size:13px">${esc(p.cat)}${t?' · '+esc(t.nom):''}${p.ech?' · échéance '+dfr(p.ech):''}${p.plan&&get('plans',p.plan)?' · plan '+esc(get('plans',p.plan).nom):''}</span>${p.desc?`<p style="margin:6px 0">${esc(p.desc)}</p>`:''}
 <div style="display:flex;gap:6px;flex-wrap:wrap">${(p.photos||[]).map(ph=>`<img alt="" src="${esc(safeSrc(ph.src))}" style="width:140px;height:105px;object-fit:cover;border-radius:4px">`).join('')}</div></div>`}).join('')||'<p>Aucun point.</p>'}</div>
 <div class="note" style="text-align:center">Aperçu : en production, généré en PDF.</div>`}

/* ---- fiche d'un point ---- */
function pointHtml(p){const d=get('dossiers',p.doss),pl=get('plans',p.plan),ck=p.check||[];
 return `<div class="row"><span class="pnum" style="--c:${PST[p.statut][1]}">${p.num}</span><h2 style="margin:0;flex:1">${d?esc(lyc(d.lyc).nom):''}</h2><button class="btn sm gh" data-x>Fermer</button></div>
 <label>Titre<input data-pf2="titre" value="${esc(p.titre)}"></label>${p.doc||p.ref?`<label>Réf. bureau de contrôle<input data-pf2="ref" value="${esc(p.ref||'')}"></label>`:''}
 <div class="seg" role="group" aria-label="Statut">${Object.entries(PST).map(([k,[l,c]])=>`<button class="${p.statut===k?'on':''}" style="--c:${c}" data-setst="${k}">${l}</button>`).join('')}</div>
 <div class="form2"><label>Priorité<select data-pf2="prio">${Object.entries(PRIO).map(([k,v])=>`<option value="${k}" ${+p.prio===+k?'selected':''}>${v}</option>`).join('')}</select></label>
 <label>Catégorie<select data-pf2="cat">${CATS.map(c=>`<option ${p.cat===c?'selected':''}>${c}</option>`).join('')}</select></label>
 <label>Assigné à<select data-pf2="tech"><option value="">—</option>${techs().map(t=>`<option value="${t.id}" ${p.tech===t.id?'selected':''}>${esc(tnom(t))}</option>`).join('')}</select></label>
 <label>Échéance<input type="date" data-pf2="ech" value="${esc(p.ech)}"></label></div>
 <label>Description<textarea data-pf2="desc" style="min-height:70px">${esc(p.desc)}</textarea></label>
 <div><b style="font-size:13px">Check-list</b>${ck.map((c,i)=>`<label style="display:flex;gap:10px;align-items:center;font-weight:500;min-height:40px"><input type="checkbox" data-ck="${i}" style="width:20px;min-height:20px" ${c.ok?'checked':''}>${esc(c.t)}</label>`).join('')}
 <div class="row" style="margin-top:6px"><input id="cknew" placeholder="Ajouter un élément" style="flex:1"><button class="btn sm gh" data-a="ckadd">Ajouter</button></div></div>
 <div><b style="font-size:13px">Photos</b><div class="gal sm">${(p.photos||[]).map(ph=>`<a class="ph" href="${esc(safeSrc(ph.src))}" target="_blank" rel="noopener"><img alt="" src="${esc(safeSrc(ph.src))}"><span>${esc(ph.quand)} · ${esc(ph.qui)}</span></a>`).join('')}</div>
 <label class="drop" style="display:block;cursor:pointer;margin-top:6px">📷 Prendre ou ajouter des photos<input type="file" accept="image/*" capture="environment" multiple data-pphoto style="display:none"></label><div class="mut" id="upmsg"></div></div>
 <div><b style="font-size:13px">Historique</b><div class="journal">${(p.journal||[]).slice().reverse().map(j=>`<div><span class="mut">${esc(j.quand)} · ${esc(j.qui)}</span><br>${esc(j.txt)}</div>`).join('')||'<div class="mut">Aucun échange.</div>'}</div>
 <div class="row" style="margin-top:6px"><input id="cmnew" placeholder="Écrire un commentaire" style="flex:1"><button class="btn sm pri" data-a="cmadd">Envoyer</button></div></div>
 <div class="mut">${pl?'Sur le plan « '+esc(pl.nom)+' » · ':''}${p.doc&&get('docs',p.doc)?`Sur « ${esc(get('docs',p.doc).nom)} », page ${p.page||1} <button class="btn sm gh" data-gotodoc="${p.id}">Voir sur le document</button> · `:''}créé le ${esc(p.cree)} par ${esc(p.par)}</div>
 ${me&&me.role==='tech'?'':`<button class="btn sm gh" data-a="delpt" style="justify-self:start;color:var(--r)">Supprimer ce point</button>`}`}
function openPoint(id){const p=get('points',id);if(!p)return;ui.pt=id;$('dlgIn').innerHTML=pointHtml(p);const Dl=$('dlg');Dl.classList.add('wide');if(!Dl.open)Dl.showModal();
 Dl.onclick=e=>{if(e.target.closest('[data-x]'))Dl.close()}}
const repaintPoint=()=>{if($('dlg').open&&ui.pt&&get('points',ui.pt)){const y=$('dlgIn').scrollTop;$('dlgIn').innerHTML=pointHtml(get('points',ui.pt));$('dlgIn').scrollTop=y}};
function newPointDlg(did,loc,x,y){const d=get('dossiers',did);loc=loc||{};const dx=loc.doc&&get('docs',loc.doc),bc=!!dx;
 dlg(`<h2>${bc?'Nouvelle réserve':'Nouveau point'}</h2>${bc?`<div class="mut">Sur « ${esc(dx.nom)} »${loc.page?', page '+loc.page:''}</div>`:''}<label>Titre<input id="np1" placeholder="${bc?'Ex. Absence de repérage des circuits':'Ex. Prise non fixée, BAES HS…'}"></label>${bc?'<label>Réf. de la réserve dans le rapport<input id="np7" placeholder="Ex. Obs. 12"></label>':''}<div class="form2"><label>Catégorie<select id="np2">${CATS.map(c=>`<option ${bc&&c===CATS[0]?'selected':''}>${c}</option>`).join('')}</select></label><label>Priorité<select id="np3"><option value="1">Haute</option><option value="2" selected>Normale</option><option value="3">Basse</option></select></label>
 <label>Assigné à<select id="np4"><option value="">—</option>${techs().map(t=>`<option value="${t.id}" ${(me&&me.role==='tech'?me.tech:d.tech)===t.id?'selected':''}>${esc(tnom(t))}</option>`).join('')}</select></label><label>Échéance<input type="date" id="np5"></label></div><label>Description<textarea id="np6" style="min-height:70px"></textarea></label>`,
 ()=>{const t=$('np1').value.trim();if(!t){$('np1').focus();return false}const num=1+Math.max(0,...pointsOf(did).map(p=>p.num||0));
  put('points',{id:nid('p'),doss:did,plan:loc.plan||'',doc:loc.doc||'',page:loc.page||null,ref:$('np7')?$('np7').value.trim():'',x:x??null,y:y??null,num,titre:t,cat:$('np2').value,prio:+$('np3').value,tech:$('np4').value,ech:$('np5').value,desc:$('np6').value.trim(),statut:'ouvert',check:[],photos:[],journal:[{quand:nowTxt(),qui:quiSuis(),txt:'Point créé'}],cree:nowTxt(),par:quiSuis()});ui.add=false});
 setTimeout(()=>{const i=$('np1');if(i)i.focus()},50)}
function editPt(fn,log){const p=mut('points',ui.pt);if(!p)return;fn(p);if(log)(p.journal=p.journal||[]).push({quand:nowTxt(),qui:quiSuis(),txt:log});put('points',p,log?0:600)}

/* ---- visionneuse de plan : zoom, déplacement, épingles ---- */
let view={s:1,tx:0,ty:0},viewBusy=false;const views={};
function initViewer(){const pv=$('pv'),img=$('pimg');if(!pv||!img)return;const pid=pv.dataset.planId||('doc:'+pv.dataset.docId+':'+pv.dataset.page),loc=pv.dataset.docId?{doc:pv.dataset.docId,page:+pv.dataset.page}:{plan:pid};
 const W=()=>img.naturalWidth||+img.getAttribute('width'),Hh=()=>img.naturalHeight||+img.getAttribute('height');
 const fit=()=>{const r=pv.getBoundingClientRect(),s=Math.min(r.width/W(),r.height/Hh());view={s,tx:(r.width-W()*s)/2,ty:(r.height-Hh()*s)/2};apply()};
 const apply=()=>{views[pid]=view;$('stage').style.transform=`translate(${view.tx}px,${view.ty}px) scale(${view.s})`;
  pv.querySelectorAll('.pin').forEach(b=>{b.style.left=(view.tx+(+b.dataset.x)*W()*view.s)+'px';b.style.top=(view.ty+(+b.dataset.y)*Hh()*view.s)+'px'})};
 const zoomAt=(k,cx,cy)=>{const s=Math.min(12,Math.max(0.05,view.s*k));k=s/view.s;view={s,tx:cx-(cx-view.tx)*k,ty:cy-(cy-view.ty)*k};apply()};
 const start=()=>{if(views[pid])view=views[pid];if(views[pid])apply();else fit()};
 if(img.complete&&img.naturalWidth)start();else img.onload=start;
 pv._zoom=k=>{if(k==='fit')return fit();const r=pv.getBoundingClientRect();zoomAt(+k,r.width/2,r.height/2)};
 pv.onwheel=e=>{e.preventDefault();const r=pv.getBoundingClientRect();zoomAt(e.deltaY<0?1.15:1/1.15,e.clientX-r.left,e.clientY-r.top)};
 const P=new Map();let moved=0,last=null,pinch=null;
 pv.onpointerdown=e=>{if(e.target.closest('.pin'))return;pv.setPointerCapture(e.pointerId);P.set(e.pointerId,[e.clientX,e.clientY]);viewBusy=true;moved=0;last=[e.clientX,e.clientY];
  if(P.size===2){const[a,b]=[...P.values()];pinch={d:Math.hypot(a[0]-b[0],a[1]-b[1]),s:view.s}}};
 pv.onpointermove=e=>{if(!P.has(e.pointerId))return;P.set(e.pointerId,[e.clientX,e.clientY]);const r=pv.getBoundingClientRect();
  if(P.size===2&&pinch){const[a,b]=[...P.values()],dd=Math.hypot(a[0]-b[0],a[1]-b[1]);zoomAt(pinch.s*dd/pinch.d/view.s,(a[0]+b[0])/2-r.left,(a[1]+b[1])/2-r.top);moved=99;return}
  const dx=e.clientX-last[0],dy=e.clientY-last[1];last=[e.clientX,e.clientY];moved+=Math.abs(dx)+Math.abs(dy);view.tx+=dx;view.ty+=dy;apply()};
 pv.onpointerup=pv.onpointercancel=e=>{if(!P.has(e.pointerId))return;P.delete(e.pointerId);if(P.size<2)pinch=null;if(P.size)return;viewBusy=false;
  if(moved<6&&ui.add&&e.type==='pointerup'){const r=pv.getBoundingClientRect(),x=(e.clientX-r.left-view.tx)/(W()*view.s),y=(e.clientY-r.top-view.ty)/(Hh()*view.s);
   if(x>=0&&x<=1&&y>=0&&y<=1)newPointDlg(ui.curDos,loc,+x.toFixed(4),+y.toFixed(4))}
  if(later)schedule()};
 window.addEventListener('resize',()=>{if($('pv')===pv)apply()},{once:true})}

/* ================= appli téléphone du conducteur ================= */
const cdtMob=()=>isMobile()&&me&&me.role==='cdt';
const BNAV=[['accueil','Visites','M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z'],['agenda','Agenda','M4 6h16v14H4zM4 10h16M9 3v5M15 3v5'],['dossiers','Dossiers','M3 6a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z'],['planning','Planning','M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM16 11a3 3 0 1 0 0-6M2 20c0-3 3-5 6-5s6 2 6 5M16 15c3 0 6 2 6 5'],['compte','Compte','M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 4-6 8-6s8 2 8 6']];
function bnavHtml(){const r=route(),cur=r.startsWith('dossier-')||r.startsWith('rv-')?'accueil':['dossiers','compte','planning','agenda'].includes(r)?r:'accueil';const nV=all('dossiers').filter(d=>mine(dzone(d))&&!rvFini(d)&&d.etape<=1).length;
 return `<div class="bnav" role="navigation" aria-label="Navigation">${BNAV.map(([k,l,d])=>`<a href="#${k}" class="${cur===k?'on':''}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>${l}${k==='accueil'&&nV?`<b>${nV}</b>`:''}</a>`).join('')}</div>`}
function vAccueil(){const T=all('taches').filter(t=>{const d=get('dossiers',t.doss);return tVis(t)&&(!d||mine(dzone(d)))});
 const cnt={r:0,o:0,g:0};T.forEach(t=>{const u=urg(t);if(u in cnt)cnt[u]++});
 const AV=all('points').filter(p=>p.statut==='averifier'&&(()=>{const d=get('dossiers',p.doss);return d&&mine(dzone(d))})());
 const CG=all('conges').filter(c=>c.statut==='att').sort((a,b)=>a.date.localeCompare(b.date));
 const cgG={};CG.forEach(c=>(cgG[c.tech]=cgG[c.tech]||[]).push(c));
 const U=T.filter(t=>urg(t)==='r').sort((a,b)=>a.cree.localeCompare(b.cree)).slice(0,5);
 const nouv=all('dossiers').filter(d=>d.etape===0&&mine(dzone(d))).length;
 const td=iso(TODAY),eq=techs().map(t=>{const cg=all('conges').find(c=>c.tech===t.id&&c.date===td&&c.statut==='ok');const a=all('affect').filter(x=>x.tech===t.id&&x.date===td);return {t,cg,a}});
 return `<div class="hello"><div class="mut">${TODAY.toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'})}</div><h1>Bonjour</h1></div>
 <div class="grid g3 kp">${[['r','Urgent'],['o','À surveiller'],['g','OK']].map(([k,l])=>`<a class="kpi" href="#taches" style="background:var(--${k}-l);color:var(--${k});text-decoration:none"><div>${l}</div><div>${cnt[k]}</div></a>`).join('')}</div>
 <div class="quick">${[['newdos','Nouvelle demande'],['mail','Coller un mail'],['newtask','Tâche'],['qvisite','Rapport de visite']].map(([a,l])=>`<button class="btn" data-a="${a}">${l}</button>`).join('')}</div>
 ${ui.msg?`<div class="ok">${esc(ui.msg)}</div>`:''}
 <div class="card"><h2>Mes rendez-vous aujourd’hui</h2>${rdvOf(iso(TODAY)).map(rdvItem).join('')||'<div class="mut">Aucun rendez-vous.</div>'}<div class="row" style="margin-top:8px"><a class="btn sm gh" href="#agenda">Mon agenda</a><button class="btn sm gh" data-newrdv="${iso(TODAY)}">+ Rendez-vous</button></div></div>
 ${(()=>{const TV=all('dossiers').filter(d=>mine(dzone(d))&&trCount(d.id).a);const n=TV.reduce((a,d)=>a+trCount(d.id).a,0);return `<div class="card"><h2>Photos des techniciens à valider ${n?`<span class="pill p-o">${n}</span>`:''}</h2>${TV.map(d=>`<a class="val" href="#dossier-${d.id}" data-godt="trav" style="text-decoration:none"><span class="pnum" style="--c:var(--sbe-d)">📷</span><div style="flex:1"><b>${esc(lyc(d.lyc).nom)}</b><div class="mut">${esc(d.objet)} · ${trCount(d.id).a} tâche(s) faite(s) à valider</div></div><span class="mut">›</span></a>`).join('')||'<div class="mut">Rien à valider.</div>'}${notifBtn()}</div>`})()}
 <div class="card"><h2>À valider ${AV.length+CG.length?`<span class="pill p-o">${AV.length+CG.length}</span>`:''}</h2>
 ${AV.map(p=>{const d=get('dossiers',p.doss),t=tech(p.tech);return `<div class="val"><span class="pnum" style="--c:${PST.averifier[1]}">${p.num}</span><div class="clk" data-open-pt="${p.id}"><b>${esc(p.titre)}</b><div class="mut">${esc(lyc(d.lyc).nom)}${t?' · '+esc(t.nom):''}${(p.photos||[]).length?' · '+p.photos.length+' photo(s)':''}</div></div><div class="vb"><button class="btn sm pri" data-okpt="${p.id}">Valider</button><button class="btn sm gh" data-kopt="${p.id}">Renvoyer</button></div></div>`}).join('')}
 ${Object.entries(cgG).map(([tid,cs])=>{const t=tech(tid);return `<div class="val"><span class="pnum" style="--c:#8a8880">C</span><div><b>Congé – ${t?esc(t.nom):'?'}</b><div class="mut">${esc(cs[0].type||'Congé')} · ${cs.length===1?dfr(cs[0].date):`${dcourt(cs[0].date)} → ${dcourt(cs[cs.length-1].date)} (${cs.length} j)`}</div></div><div class="vb"><button class="btn sm pri" data-cgall="${cs.map(c=>c.id).join(',')}">Accepter</button><button class="btn sm gh" data-cgno="${cs.map(c=>c.id).join(',')}">Refuser</button></div></div>`}).join('')}
 ${AV.length+CG.length?'':'<div class="mut">Rien à valider. 👍</div>'}</div>
 <div class="card"><h2>Mon équipe aujourd’hui</h2>${eq.map(({t,cg,a})=>`<div class="val"><span class="av">${esc(t.nom.slice(0,1))}</span><div><b>${esc(t.nom)}</b>${t.st?' <span class="tag">ST</span>':''}<div class="mut">${cg?esc(cg.type||'Congé'):a.length?a.map(x=>{const d=get('dossiers',x.doss);return d?esc(lyc(d.lyc).nom)+' ('+fr(x.h,1)+' h)':''}).join(' · '):'Pas d’intervention planifiée'}</div></div>${t.tel?`<a class="btn sm gh" href="tel:${esc(t.tel.replace(/[^\d+]/g,''))}">${esc(t.tel)}</a>`:''}</div>`).join('')||'<div class="mut">Ajoutez votre équipe.</div>'}<a class="btn sm gh" href="#jour" style="margin-top:8px">Voir la journée</a></div>
 <div class="card"><h2>Urgent</h2>${U.map(t=>{const d=get('dossiers',t.doss);return `<a class="val" href="${d?'#dossier-'+d.id:'#taches'}" style="text-decoration:none"><span class="pnum" style="--c:#c0392b">!</span><div><b>${esc(t.titre)}</b><div class="mut">${d?esc(lyc(d.lyc).nom)+' · ':''}${ageTxt(t)}</div></div></a>`}).join('')||'<div class="mut">Rien d’urgent.</div>'}<a class="btn sm gh" href="#taches" style="margin-top:8px">Toutes les tâches</a></div>
 ${nouv?`<a class="card" href="#dossiers" data-dtab0="afaire" style="display:block;text-decoration:none"><b>${nouv} nouvelle(s) demande(s)</b><div class="mut">Visite à organiser</div></a>`:''}`}

function vJour(){const d0=iso(addD(TODAY,ui.jd||0)),T=techs();
 return `<div class="head"><h1>Équipe</h1></div><div class="row" style="margin-bottom:12px"><button class="btn sm gh" data-jd="-1" aria-label="Jour précédent">‹</button><b style="flex:1;text-align:center">${dfr(d0)}${ui.jd?'':' (aujourd’hui)'}</b><button class="btn sm gh" data-jd="1" aria-label="Jour suivant">›</button></div>
 ${T.map(t=>{const L=dayLoad(t,d0),cg=all('conges').find(c=>c.tech===t.id&&c.date===d0),A=all('affect').filter(a=>a.tech===t.id&&a.date===d0);
 return `<div class="card" style="margin-bottom:10px"><div class="row"><span class="av">${esc(t.nom.slice(0,1))}</span><b style="flex:1">${esc(t.nom)}</b><span class="mut">${cg?'':fr(L.h,1)+' / '+frh(L.cap)+' h'}</span></div>
 ${cg?`<div class="blk ${cg.statut==='ok'?'b-cg':'b-cgw'}" style="margin-top:8px">${cgLbl(cg)}</div>`:''}
 ${A.map(a=>{const d=get('dossiers',a.doss);if(!d)return '';const op=pointsOf(d.id).filter(p=>p.statut!=='termine').length;return `<a class="val" href="#dossier-${d.id}" style="text-decoration:none"><span class="pnum" style="--c:var(--b)">${frh(a.h)}h</span><div><b>${esc(lyc(d.lyc).nom)}</b><div class="mut">${esc(d.objet)} · ${STEPS[d.etape]}${op?' · '+op+' point(s) ouvert(s)':''}</div></div></a>`}).join('')}
 ${!cg&&!A.length?'<div class="mut" style="margin-top:6px">Libre</div>':''}</div>`}).join('')}
 <div class="note">Pour poser une intervention, utilisez le planning sur l’ordinateur (glisser-déposer).</div>`}

function vPlus(){const L=[['taches','Tâches'],['dossiers','Tous les dossiers'],['planning','Planning et plan de charge'],['commandes','Commandes'],['lycees','Zones et lycées'],['equipe','Équipe (techniciens)']];
 return `<div class="head"><h1>Plus</h1></div><div class="card">${L.map(([k,l])=>`<a class="val" href="#${k}" style="text-decoration:none"><div style="flex:1"><b>${l}</b></div><span class="mut">›</span></a>`).join('')}</div>
 <button class="btn gh" data-a="whoami" style="width:100%">Changer d’utilisateur</button>`}
function cdtPreview(){const save=location.hash;return `<div class="phone"><div class="top"><b>Conducteur de travaux</b><div style="font-size:13px">Aperçu : visites et rapports</div></div><div class="in">${vVisites()}</div></div>`}
function phoneHead(){return `<div class="head"><h1>Applis téléphone</h1><div class="chips" style="margin:0">${[['tech','Technicien'],['cdt','Conducteur de travaux']].map(([k,l])=>`<button class="chip ${(ui.pmode||'tech')===k?'on':''}" data-pmode="${k}">${l}</button>`).join('')}</div></div>${ui.pmode==='cdt'?'<div class="card" style="margin-bottom:16px"><b>Votre appli :</b> ouvrez ce lien sur votre téléphone, choisissez « Conducteur de travaux », puis « Ajouter à l\u2019écran d\u2019accueil ». Accueil, demandes, points, équipe du jour : tout est relié à l\u2019ordinateur.</div>':''}`}
function labelStack(){for(const t of document.querySelectorAll('table.stack')){const h=[...t.querySelectorAll('thead th')].map(x=>x.textContent);t.querySelectorAll('tbody tr').forEach(r=>{let i=0;for(const c of r.cells){if(!c.dataset.l)c.dataset.l=h[i]||'';i+=c.colSpan}})}}
/* ================= documents du dossier (PDF, rapports bureau de contrôle) ================= */
const DOCT=['Rapport bureau de contrôle','Plan','Devis','Devis sous-traitant','Bon de commande client','Bon de commande fournisseur','Photo','Autre'];
const docsOf=did=>all('docs').filter(x=>x.doss===did).sort((a,b)=>(a.cree||'').localeCompare(b.cree||''));
const isPdf=x=>/pdf/i.test(x.mime||'')||/\.pdf$/i.test(x.nom||'');
const isImg=x=>/^image\//.test(x.mime||'');
const kb=n=>n>1048576?fr(n/1048576,1)+' Mo':fr(Math.max(1,n/1024))+' Ko';
const guessType=f=>/pdf/i.test(f.type)||/\.pdf$/i.test(f.name)?(/contr[oô]le|bureau|v[ée]rif|rapport|socotec|apave|veritas|qualiconsult|dekra|r[ée]serve/i.test(f.name)?DOCT[0]:/plan/i.test(f.name)?DOCT[1]:DOCT[4]):/^image\//.test(f.type)?DOCT[3]:DOCT[4];
async function storeFile(f){if(assets){const a=await assets.upload(f);return {src:a.url||'/_blob/'+a.id}}
 if(f.size<150000)return {src:await new Promise(r=>{const x=new FileReader();x.onload=()=>r(x.result);x.readAsDataURL(f)})};
 return {src:URL.createObjectURL(f),tmp:true}}
async function uploadDocs(did,files,msgEl,ty){const L=[...files];let n=0,err='';
 for(const f of L){if(msgEl)msgEl.textContent=`Envoi ${++n}/${L.length} : ${f.name}…`;
  try{const s=await storeFile(f);put('docs',{id:nid('doc'),doss:did,nom:f.name,type:ty||guessType(f),src:s.src,tmp:!!s.tmp,mime:f.type||(/\.pdf$/i.test(f.name)?'application/pdf':''),size:f.size,cree:nowTxt(),par:quiSuis()})}
  catch(e){err=(e&&e.message)||String(e)}}
 const bc=ty==='Bon de commande fournisseur'&&!err&&L.length;
 if(msgEl)msgEl.textContent=err?'Échec : '+err:`${L.length} document(s) ajouté(s).`;render();
 if(bc){const d0=get('dossiers',did);if(!d0||!(d0.panier||[]).some(cmdPend))return;const r0=(d0.panier.find(p=>p.st==='partiel')||{}).reste||'';
  dlg(`<h2>Ce bon de commande couvre…</h2><label style="display:flex;gap:10px;align-items:center;font-weight:500;min-height:44px"><input type="radio" name="bcp" value="tout" checked style="width:20px;min-height:20px">Toute la commande</label><label style="display:flex;gap:10px;align-items:center;font-weight:500;min-height:44px"><input type="radio" name="bcp" value="partiel" style="width:20px;min-height:20px">Une partie seulement (partiellement commandé)</label><label id="bcpr" style="display:none">Ce qui reste à commander<textarea id="bcpx" placeholder="Ex. 2 blocs BAES, coffret, chemin de câble…">${esc(r0)}</textarea></label>`,
  ()=>{const v=document.querySelector('input[name=bcp]:checked').value,r=$('bcpx').value.trim();if(v==='partiel'&&!r){$('bcpx').focus();return false}
   const d=mut('dossiers',did);d.panier.forEach(p=>{if(cmdPend(p)){if(v==='tout'){p.st='commande';delete p.reste}else{p.st='partiel';p.reste=r}}});put('dossiers',d);cmdMaj(d);
   const m=$('bcmsg');if(m)m.textContent=v==='tout'?'Commande notée comme passée : la tâche « Commande à passer » est cochée.':'Commande notée « partiellement commandé » : la tâche « Commande à passer » reste ouverte.'});
  document.querySelectorAll('input[name=bcp]').forEach(x=>x.onchange=()=>{const on=document.querySelector('input[name=bcp]:checked').value==='partiel';$('bcpr').style.display=on?'':'none';if(on)$('bcpx').focus()})}}

/* ---- rendu PDF (pdf.js livré avec l'appli) ---- */
const pdfCache=new Map(),pageCache=new Map();
async function pdfLib(){if(!window.pdfjsLib)await loadScript('lib/pdf.min.js');window.pdfjsLib.GlobalWorkerOptions.workerSrc='lib/pdf.worker.min.js';return window.pdfjsLib}
function getPdf(doc){if(!pdfCache.has(doc.id))pdfCache.set(doc.id,(async()=>{const L=await pdfLib();const buf=await (await fetch(doc.src)).arrayBuffer();return L.getDocument({data:buf}).promise})().catch(e=>{pdfCache.delete(doc.id);throw e}));return pdfCache.get(doc.id)}
async function pageImg(doc,n){const k=doc.id+':'+n;if(pageCache.has(k))return pageCache.get(k);
 const pdf=await getPdf(doc),pg=await pdf.getPage(Math.min(Math.max(1,n),pdf.numPages)),v=pg.getViewport({scale:1});
 const sc=Math.min(4,2400/Math.max(v.width,v.height)),vp=pg.getViewport({scale:sc}),c=document.createElement('canvas');c.width=Math.round(vp.width);c.height=Math.round(vp.height);
 const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);await pg.render({canvasContext:x,viewport:vp}).promise;
 const b=await new Promise(r=>c.toBlob(r,'image/jpeg',0.9));const o={url:URL.createObjectURL(b),w:c.width,h:c.height,pages:pdf.numPages};pageCache.set(k,o);return o}
async function showPage(){const pv=$('pv');if(!pv||!pv.dataset.docId)return;const doc=get('docs',pv.dataset.docId),n=+pv.dataset.page,img=$('pimg'),st=$('pgst');
 if(!doc)return;if(!isPdf(doc)){img.src=safeSrc(doc.src);return}
 try{if(st)st.textContent='Chargement de la page…';const o=await pageImg(doc,n);if($('pimg')!==img)return;ui.np=o.pages;
  img.setAttribute('width',o.w);img.setAttribute('height',o.h);img.src=o.url;const pc=$('pgn');if(pc)pc.textContent=`Page ${n} / ${o.pages}`;if(st)st.textContent=''}
 catch(e){if(st)st.textContent='Impossible d’afficher ce PDF ('+((e&&e.message)||e)+'). Ouvrez-le avec le bouton « Ouvrir le fichier ».'}}

/* ---- vues ---- */
function vDocs(d,mob){if(ui.doc&&get('docs',ui.doc))return vDocView(d,get('docs',ui.doc),mob);const L=docsOf(d.id);
 return `${mob?'':`<label class="drop dropdocs" style="display:block;cursor:pointer;padding:26px;margin-bottom:14px"><b>Glissez ici vos documents</b> (PDF du bureau de contrôle, plans, photos…)<br>ou cliquez pour les choisir<input type="file" multiple data-updocs style="display:none"></label>`}<div class="mut" id="updmsg"></div>
 ${mob?`<label class="btn big gh" style="cursor:pointer">+ Ajouter un document<input type="file" multiple data-updocs style="display:none"></label><div class="mut" id="updmsg"></div>`:''}
 <div class="card">${L.map(x=>{const pts=all('points').filter(p=>p.doc===x.id),op=pts.filter(p=>p.statut!=='termine').length;
  return `<div class="doc"><i>${isPdf(x)?'PDF':isImg(x)?'IMG':'FIC'}</i><div><b>${esc(x.nom)}</b><div class="mut">${esc(x.type)} · ${x.size?kb(x.size)+' · ':''}${esc(x.cree)}${pts.length?` · <b>${op} réserve(s) à lever / ${pts.length}</b>`:''}${x.tmp?' · <span style="color:var(--r)">non enregistré (mode local)</span>':''}</div>
  ${mob?'':`<select data-doctype="${x.id}" style="max-width:260px;min-height:34px;padding:4px 8px;margin-top:6px;font-size:13px" aria-label="Type de document">${DOCT.map(t=>`<option ${x.type===t?'selected':''}>${t}</option>`).join('')}</select>`}</div>
  <div class="vb">${isPdf(x)||isImg(x)?`<button class="btn sm pri" data-opendoc="${x.id}">Ouvrir et annoter</button>`:''}<a class="btn sm gh" href="${esc(safeSrc(x.src)||'#')}" target="_blank" rel="noopener">Fichier</a>${mob||me&&me.role==='tech'?'':`<button class="btn sm gh" data-deldoc="${x.id}" aria-label="Supprimer">×</button>`}</div></div>`}).join('')||'<div class="empty">Aucun document. Glissez vos PDF ci-dessus.</div>'}</div>`}

function vDocView(d,x,mob){const n=Math.max(1,ui.pg||1),pts=all('points').filter(p=>p.doc===x.id&&(p.page||1)===n).sort((a,b)=>a.num-b.num);
 const allp=all('points').filter(p=>p.doc===x.id),op=allp.filter(p=>p.statut!=='termine').length;
 return `<div class="row" style="margin-bottom:10px"><button class="btn sm gh" data-closedoc>‹ Documents</button><b style="flex:1;min-width:160px">${esc(x.nom)}</b><span class="mut">${op} à lever / ${allp.length}</span><a class="btn sm gh" href="#levee-${x.id}">Rapport de levée</a></div>
 <div class="row" style="margin-bottom:10px">${isPdf(x)?`<button class="btn sm gh" data-pg="-1" aria-label="Page précédente" ${n<=1?'disabled':''}>‹</button><b id="pgn">Page ${n}${ui.np?' / '+ui.np:''}</b><button class="btn sm gh" data-pg="1" aria-label="Page suivante" ${ui.np&&n>=ui.np?'disabled':''}>›</button>`:''}
 <button class="btn sm ${ui.add?'pri':'gh'}" data-a="addmode">${ui.add?'Touchez l’endroit de la réserve…':'+ Réserve sur la page'}</button><button class="btn sm gh" data-zoom="1.4" aria-label="Zoomer">+</button><button class="btn sm gh" data-zoom="0.7" aria-label="Dézoomer">−</button><button class="btn sm gh" data-zoom="fit">Ajuster</button></div>
 <div class="mut" id="pgst"></div>
 <div class="pv ${ui.add?'add':''}" id="pv" data-doc-id="${x.id}" data-page="${n}" style="${mob?'height:62vh':''}"><div class="stage" id="stage"><img id="pimg" alt="${esc(x.nom)} page ${n}" width="1000" height="1400"></div><div id="pins">${pts.map(p=>`<button class="pin" data-pt="${p.id}" data-x="${p.x}" data-y="${p.y}" style="--c:${PST[p.statut][1]}" aria-label="Réserve ${p.num}"><span>${p.num}</span></button>`).join('')}</div></div>
 <div class="legend2">${Object.entries(PST).map(([k,[l,c]])=>`<span><i style="background:${c}"></i>${k==='termine'?'Levée':l}</span>`).join('')}</div>
 <div class="card" style="margin-top:12px"><h2>Réserves de cette page (${pts.length})</h2>${pts.map(p=>`<div class="task clk" data-open-pt="${p.id}" style="grid-template-columns:36px minmax(0,1fr) auto"><span class="pnum" style="--c:${PST[p.statut][1]}">${p.num}</span><div><div class="t">${p.ref?esc(p.ref)+' – ':''}${esc(p.titre)}</div><div class="mut">${(p.photos||[]).length} photo(s) · ${(p.journal||[]).length-1>0?((p.journal.length-1)+' échange(s)'):'aucun échange'}</div></div>${stPt(p.statut)}</div>`).join('')||'<div class="mut">Aucune réserve sur cette page.</div>'}</div>`}

function leveeDate(p){const j=(p.journal||[]).filter(x=>/→ Terminé/.test(x.txt));return j.length?j[j.length-1].quand:''}
function vLevee(id){const x=get('docs',id);if(!x)return '<p>Document introuvable.</p>';const d=get('dossiers',x.doss)||{},l=lyc(d.lyc);
 const P=all('points').filter(p=>p.doc===id).sort((a,b)=>(a.page||1)-(b.page||1)||a.num-b.num),lev=P.filter(p=>p.statut==='termine').length;
 return `<div class="head"><h1>Levée des réserves</h1><a class="btn gh" href="#dossier-${x.doss}" data-godt="docs">‹ Retour</a></div>
 <div class="print"><div style="display:flex;justify-content:space-between;align-items:center"><img src="${LOGO}" alt="spie batignolles" style="height:44px"><span>${dfr(iso(TODAY))}</span></div>
 <h3>Réponse aux réserves – ${esc(x.nom)}</h3><p><b>${esc(l.nom)}</b>, ${esc(l.ville)}<br>${esc(d.objet||'')}${d.devis?' · devis '+esc(d.devis):''}<br><b>${lev} réserve(s) levée(s) sur ${P.length}</b></p>
 <table style="width:100%;font-size:13px"><thead><tr><th>Réf.</th><th>N°</th><th>Réserve</th><th>Page</th><th>État</th><th>Levée le</th></tr></thead><tbody>
 ${P.map(p=>`<tr><td>${esc(p.ref)||'—'}</td><td>${p.num}</td><td><b>${esc(p.titre)}</b>${p.desc?'<br>'+esc(p.desc):''}${(p.journal||[]).filter(j=>!/^(Point créé|Statut|Priorité|Catégorie|Assigné|Échéance|\d+ photo)/.test(j.txt)).map(j=>`<br><i>${esc(j.quand.slice(0,10))} – ${esc(j.txt)}</i>`).join('')}
 <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">${(p.photos||[]).map(ph=>`<img alt="" src="${esc(safeSrc(ph.src))}" style="width:120px;height:90px;object-fit:cover;border-radius:4px">`).join('')}</div></td><td>${p.page||1}</td><td><b style="color:${PST[p.statut][1]}">${p.statut==='termine'?'Levée':'Non levée'}</b></td><td>${esc(leveeDate(p).slice(0,10))||'—'}</td></tr>`).join('')||'<tr><td colspan="6">Aucune réserve saisie sur ce document.</td></tr>'}
 </tbody></table><p style="margin-top:24px">Pour SBE, le conducteur de travaux : ____________________ &nbsp; Visa du bureau de contrôle : ____________________</p></div>
 <div class="note" style="text-align:center">Aperçu du rapport à transmettre au bureau de contrôle.</div>`}

/* ================= visite de chantier (appli téléphone du conducteur) ================= */
const constatsOf=did=>all('constats').filter(c=>c.doss===did).sort((a,b)=>(a.cree||'').localeCompare(b.cree||'')||(a.id>b.id?1:-1));
const rvOf=d=>d.rv||{};
const rvFini=d=>!!rvOf(d).fini;
const RVF=[['travaux','Travaux à prévoir','Ce qu’il faut faire, quantités, longueurs…'],['materiel','Matériel à prévoir','Références, marques, quantités…'],['duree','Temps estimé','Ex. 2 jours à 2 techniciens'],['acces','Accès, clés, consignes','Badge, gardien, horaires, coupures possibles…'],['contact','Interlocuteur sur place','Nom, fonction, téléphone']];
function dosCard(d,href){const l=lyc(d.lyc),n=constatsOf(d.id).length;
 return `<a class="val" href="${href}" style="text-decoration:none;align-items:flex-start"><span class="pnum" style="--c:${rvFini(d)?'var(--g)':'var(--sbe-d)'}">${rvFini(d)?'✓':'V'}</span><div style="flex:1;min-width:0"><b>${esc(l.nom)}</b><div class="mut">${esc(l.ville)} · ${esc(d.objet)}</div><div class="mut">${!rvFini(d)&&rdvDos(d.id)?'<b>RDV '+esc(dfr(rdvDos(d.id).date))+(rdvDos(d.id).h?' à '+esc(rdvDos(d.id).h.replace(':','h')):'')+'</b> · ':''}${rvFini(d)?'Visite faite le '+esc(rvOf(d).fini.slice(0,10).split('-').reverse().join('/')):n?n+' constat(s) – visite en cours':'Reçue le '+dcourt(d.recu||d.cree)}</div></div>${trCount(d.id).a?`<span class="pill p-o" style="margin-right:6px">${trCount(d.id).a} à valider</span>`:''}<span class="mut">›</span></a>`}
function vVisites(){const D=all('dossiers').filter(d=>mine(dzone(d)));
 const af=D.filter(d=>!rvFini(d)&&d.etape<=1).sort((a,b)=>(a.recu||a.cree||'').localeCompare(b.recu||b.cree||''));
 const fa=D.filter(d=>rvFini(d)).sort((a,b)=>rvOf(b).fini.localeCompare(rvOf(a).fini)).slice(0,10);
 return `<div class="hello"><div class="mut">${TODAY.toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'})}</div><h1>Mes visites</h1></div>
 ${ui.msg?`<div class="ok">${esc(ui.msg)}</div>`:''}
 <div class="card"><h2>À visiter <span class="pill p-o">${af.length}</span></h2>${af.map(d=>dosCard(d,'#dossier-'+d.id)).join('')||'<div class="mut">Aucune visite en attente.</div>'}</div>
 <div class="card"><h2>Visites faites</h2>${fa.map(d=>dosCard(d,'#dossier-'+d.id)).join('')||'<div class="mut">Pas encore de rapport de visite.</div>'}</div>`}
function vDossiersMob(){const q=(ui.ms||'').toLowerCase();const D=all('dossiers').filter(d=>mine(dzone(d))&&(!q||(lyc(d.lyc).nom+' '+lyc(d.lyc).ville+' '+d.objet).toLowerCase().includes(q))).sort((a,b)=>(b.recu||b.cree||'').localeCompare(a.recu||a.cree||''));
 return `<div class="head"><h1>Dossiers</h1></div><input id="msearch" type="search" placeholder="Rechercher un lycée, une ville, un objet…" value="${esc(ui.ms||'')}" style="margin-bottom:12px" aria-label="Rechercher">
 <div class="card">${D.map(d=>dosCard(d,'#dossier-'+d.id).replace('</div></div><span','</div><div class="mut">Étape : '+STEPS[d.etape]+'</div></div><span')).join('')||'<div class="mut">Aucun dossier.</div>'}</div>`}
function vCompte(){return `<div class="head"><h1>Compte</h1></div><div class="card"><b>Conducteur de travaux</b><div class="mut">${(cfg().mesZones||[]).map(z=>esc(zone(z).nom)).join(' · ')||'Toutes les zones'}</div>
 <div class="note">Sur le téléphone : visites, dossiers, rapports et planning des techniciens. Devis, commandes et réglages restent sur l’ordinateur.</div></div><div class="card"><h2>Notifications</h2><div class="mut">Être prévenu quand un technicien coche une tâche « fait » avec sa photo.</div>${notifBtn()}</div><button class="btn gh" data-a="whoami" style="width:100%;margin-bottom:8px">Changer d’utilisateur</button><button class="btn gh" data-mobmode="0" style="width:100%">Afficher la version ordinateur</button>${LOGOUT()}`}
function vPlanMob(){const pv=ui.mpv||'jour',ch=`<div class="chips" style="margin:0 0 12px">${[['jour','Jour'],['semaine','Semaine']].map(([k,l])=>`<button class="chip ${pv===k?'on':''}" data-mpv="${k}">${l}</button>`).join('')}</div>`;
 if(pv==='jour')return vJour().replace('<div class="head"><h1>Équipe</h1></div>','<div class="head"><h1>Planning des techniciens</h1></div>'+ch).replace(/<div class="note">Pour poser[^<]*<\/div>/,'<div class="note">Pour poser une intervention : planning sur l’ordinateur.</div>');
 const k=ui.mwk||0,m=monOf(k),days=[0,1,2,3,4].map(i=>iso(addD(m,i)));
 return `<div class="head"><h1>Planning des techniciens</h1></div>${ch}<div class="row" style="margin-bottom:12px"><button class="btn sm gh" data-mwk="-1" aria-label="Semaine précédente">‹</button><b style="flex:1;text-align:center">Semaine du ${dcourt(days[0])}${k?'':' (en cours)'}</b><button class="btn sm gh" data-mwk="1" aria-label="Semaine suivante">›</button></div>
 ${techs().map(t=>`<div class="card" style="margin-bottom:10px"><div class="row"><span class="av">${esc(t.nom.slice(0,1))}</span><b style="flex:1">${esc(t.nom)}</b><span class="mut">${fr(days.reduce((a,x)=>a+dayLoad(t,x).h,0),1)} h</span></div>
 ${days.map(x=>{const cg=all('conges').find(c=>c.tech===t.id&&c.date===x),A=all('affect').filter(a=>a.tech===t.id&&a.date===x);
  return `<div class="wkr"><span class="mut">${new Date(x+'T12:00').toLocaleDateString('fr-FR',{weekday:'short',day:'numeric'})}</span><div>${cg?`<span class="blk ${cg.statut==='ok'?'b-cg':'b-cgw'}" style="display:inline-block">${cgLbl(cg)}</span>`:''}${A.map(a=>{const d=get('dossiers',a.doss);return d?`<a href="#dossier-${d.id}">${esc(lyc(d.lyc).nom)}</a> <span class="mut">${fr(a.h,1)} h</span>`:''}).join('<br>')||(cg?'':'<span class="mut">Libre</span>')}</div></div>`}).join('')}</div>`).join('')}`}

function constatHtml(c,i){return `<div class="card cst" id="c-${c.id}"><div class="row" style="margin-bottom:8px"><span class="pnum" style="--c:var(--sbe-d)">${i+1}</span><input data-clieu="${c.id}" value="${esc(c.lieu||'')}" placeholder="Où ? (ex. local TGBT, salle B12)" aria-label="Lieu du constat ${i+1}" style="flex:1;min-width:0"></div>
 ${(c.photos||[]).length?`<div class="cph">${c.photos.map((p,k)=>`<div><img alt="Photo ${k+1} du constat ${i+1}" src="${esc(safeSrc(p.src))}"><button class="x" data-cphdel="${c.id}|${k}" aria-label="Retirer la photo">×</button></div>`).join('')}</div>`:''}
 <textarea data-ctxt="${c.id}" placeholder="Commentaire : ce qu’on voit, ce qu’il faut faire…" aria-label="Commentaire du constat ${i+1}">${esc(c.txt||'')}</textarea>
 <div class="row" style="margin-top:8px"><label class="btn sm gh" style="cursor:pointer">📷 Ajouter une photo<input type="file" accept="image/*" capture="environment" data-cphoto="${c.id}" style="display:none"></label><span style="flex:1"></span><button class="btn sm gh" data-cdel="${c.id}" style="color:var(--r)">Supprimer</button></div></div>`}
function vVisiteMob(d){const l=lyc(d.lyc),C=constatsOf(d.id),rv=rvOf(d),Dc=docsOf(d.id);
 if(ui.doc&&get('docs',ui.doc)&&get('docs',ui.doc).doss===d.id)return `<div class="row" style="margin-bottom:8px"><button class="btn sm gh" data-closedoc>‹ ${esc(l.nom)}</button></div>${docViewRO(get('docs',ui.doc))}`;
 return `<a class="btn sm gh" href="#accueil" style="margin-bottom:10px">‹ Mes visites</a>
 <h1 style="margin:6px 0 2px">${esc(l.nom)}</h1><div class="mut">${esc(l.ville)} · ${esc(zone(l.zone).nom)}</div><p style="margin:6px 0 12px"><b>${esc(d.objet)}</b></p>
 ${ui.msg?`<div class="ok">${esc(ui.msg)}</div>`:''}
 <div class="card"><h2>Client</h2>${d.demandeur?`<div><b>Demandeur :</b> ${esc(d.demandeur)}</div>`:''}${l.contact?`<div><b>Contact lycée :</b> ${esc(l.contact)}</div>`:''}<div class="mut">Reçue le ${dfr(d.recu||d.cree)}${d.ech?' · échéance '+dfr(d.ech):''}</div>${d.desc?`<p>${esc(d.desc)}</p>`:''}</div>
 ${Dc.length?`<div class="card"><h2>Documents reçus (${Dc.length})</h2>${Dc.map(x=>`<button class="val" data-opendoc="${x.id}" style="width:100%;text-align:left;background:none;border:0;border-bottom:1px solid var(--line);font:inherit;cursor:pointer">${isImg(x)?`<img alt="" src="${esc(safeSrc(x.src))}" style="width:44px;height:44px;object-fit:cover;border-radius:6px">`:`<span class="pnum" style="--c:#8a8880">${isPdf(x)?'PDF':'F'}</span>`}<div style="flex:1;min-width:0"><b style="overflow-wrap:anywhere">${esc(x.nom)}</b><div class="mut">${esc(x.type)}</div></div><span class="mut">›</span></button>`).join('')}</div>`:''}
${mdtHtml(d)}${mdtCur(d)!=='visite'?travHtml(d,true,mdtCur(d)==='afaire'?'todo':'fait'):`
<a class="btn" href="#pvr-${d.id}" style="display:block;text-align:center;margin-bottom:12px">📝 PV de réception${d.pvr&&d.pvr.signe?' (signé)':''}</a>
${visiteForm(d)}`}`}
const mdtOn=d=>constatsOf(d.id).length>0&&(d.etape>=3||rvFini(d));
const mdtCur=d=>!mdtOn(d)?'visite':ui.mdt&&ui.mdt.id===d.id?ui.mdt.t:d.etape>=3?'afaire':'visite';
function mdtHtml(d){if(!mdtOn(d))return '';const k=trCount(d.id),c=mdtCur(d);
 const T=[['visite','Visite'],['afaire',`À faire (${k.n-k.f})`],['faites',`Faites (${k.f})${k.a?` <span class="dtn" style="background:var(--r);color:#fff" title="${k.a} à valider">${k.a}</span>`:''}`]];
 return `<div class="dtabs" role="tablist" style="margin-bottom:12px">${T.map(([t,v])=>`<button role="tab" class="dtab ${c===t?'on':''}" aria-selected="${c===t}" data-mdt="${d.id}|${t}">${v}</button>`).join('')}</div>`}
function visiteForm(d){const C=constatsOf(d.id),rv=rvOf(d),rd=rdvDos(d.id);return `${rv.fini?'':`<div class="card" style="margin-bottom:12px"><div class="row"><div style="flex:1">${rd?`<b>RDV de visite : ${esc(dfr(rd.date))}${rd.h?' à '+esc(rd.h.replace(':','h')):''}</b>${rd.lieu?'<div class="mut">'+esc(rd.lieu)+'</div>':''}`:'<span class="mut">Visite pas encore programmée.</span>'}</div>${rd?`<button class="btn sm gh" data-rdv="${rd.id}">Modifier</button>`:`<button class="btn sm pri" data-rdvdos="${d.id}">Programmer la visite</button>`}</div></div>`}<h2 style="margin:18px 0 8px">Constats de visite (${C.length})</h2>
 <div class="grid" style="grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px"><label class="btn big pri" style="cursor:pointer">📷 Photo<input type="file" accept="image/*" capture="environment" data-cnew="photo" style="display:none"></label><button class="btn big gh" data-cnew="note">✎ Note</button></div>
 <label class="btn sm gh" style="cursor:pointer;margin:-4px 0 12px;width:100%">Ajouter des photos de la galerie<input type="file" accept="image/*" multiple data-cnew="galerie" style="display:none"></label>
 <div class="mut" id="cmsg"></div>
 ${C.map(constatHtml).join('')||'<div class="card empty">Prenez une photo ou écrivez une note pour chaque chose à signaler.</div>'}
 <div class="card"><h2>Pour le chiffrage et le technicien</h2>${RVF.map(([k,lb,ph])=>`<label>${lb}<textarea data-rv="${k}" placeholder="${ph}" style="min-height:${k==='duree'||k==='contact'?50:80}px">${esc(rv[k]||'')}</textarea></label>`).join('')}</div>
 <div class="grid" style="gap:8px;margin:14px 0"><a class="btn big gh" href="#rv-${d.id}">Voir le rapport de visite</a>${rv.fini?`<div class="ok" style="margin:0">Visite terminée le ${esc(rv.fini.slice(0,10).split('-').reverse().join('/'))}. Le rapport est sur l’ordinateur et chez le technicien.</div><button class="btn gh" data-rvopen>Rouvrir la visite</button>`:`<button class="btn big pri" data-rvfin>Terminer la visite</button>`}</div>`}
function vVisiteDesk(d){return `<div class="grid g2" style="align-items:start"><div>${visiteForm(d).replace('<h2 style="margin:18px 0 8px">','<h2 style="margin:0 0 8px">').replace(/<a class="btn big gh" href="#rv-[^"]+">Voir le rapport de visite<\/a>/,'')}</div><div><div class="row" style="margin-bottom:8px"><b style="flex:1">Aperçu du rapport</b><button class="btn sm pri" data-printrv="${d.id}">🖨 Imprimer</button><a class="btn sm gh" href="#rv-${d.id}">Ouvrir en grand</a></div>${rvBody(d)}</div></div>`}
function docViewRO(x){const n=Math.max(1,ui.pg||1);
 return `<b style="overflow-wrap:anywhere">${esc(x.nom)}</b>${isPdf(x)?`<div class="row" style="margin:8px 0"><button class="btn sm gh" data-pg="-1" aria-label="Page précédente" ${n<=1?'disabled':''}>‹</button><b id="pgn">Page ${n}${ui.np?' / '+ui.np:''}</b><button class="btn sm gh" data-pg="1" aria-label="Page suivante" ${ui.np&&n>=ui.np?'disabled':''}>›</button><button class="btn sm gh" data-zoom="1.4" aria-label="Zoomer">+</button><button class="btn sm gh" data-zoom="0.7" aria-label="Dézoomer">−</button></div>`:''}
 <div class="mut" id="pgst"></div><div class="pv" id="pv" data-doc-id="${x.id}" data-page="${n}" style="height:70vh;margin-top:8px"><div class="stage" id="stage"><img id="pimg" alt="${esc(x.nom)}" width="1000" height="1400" ${isImg(x)?`src="${esc(safeSrc(x.src))}"`:''}></div><div id="pins"></div></div>`}

/* rapport de visite : ordinateur, téléphone du conducteur et du technicien */
function rvBody(d){const l=lyc(d.lyc),C=constatsOf(d.id),rv=rvOf(d),Dc=docsOf(d.id);
 return `<div class="print rvp"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><img src="${LOGO}" alt="spie batignolles" style="height:40px"><span class="mut">${rv.fini?'Visite du '+esc(rv.fini.slice(0,10).split('-').reverse().join('/')):'Visite en cours'}${rv.par?' · '+esc(rv.par):''}</span></div>
 <h3 style="margin:14px 0 4px">Rapport de visite</h3><p style="margin:0 0 10px"><b>${esc(l.nom)}</b>, ${esc(l.ville)}<br>${esc(d.objet)}${d.demandeur?'<br>Demandeur : '+esc(d.demandeur):''}</p>
 ${RVF.filter(([k])=>rv[k]).map(([k,lb])=>`<div class="rvs"><b>${lb}</b><div>${esc(rv[k]).replace(/\n/g,'<br>')}</div></div>`).join('')}
 ${d.visite?`<div class="rvs"><b>Notes</b><div>${esc(d.visite).replace(/\n/g,'<br>')}</div></div>`:''}
 <h3 style="margin:16px 0 6px">Constats (${C.length})</h3>
 ${C.map((c,i)=>`<div class="rvc"><div><b>${i+1}.</b> ${c.lieu?`<b>${esc(c.lieu)}</b> – `:''}${esc(c.txt||'').replace(/\n/g,'<br>')||'<span class="mut">(sans commentaire)</span>'}</div>${(c.photos||[]).length?`<div class="cph">${c.photos.map((p,k)=>`<div><img alt="Constat ${i+1}, photo ${k+1}" src="${esc(safeSrc(p.src))}"></div>`).join('')}</div>`:''}</div>`).join('')||'<div class="mut">Aucun constat.</div>'}
 ${Dc.length?`<div class="rvs"><b>Documents du dossier</b><div>${Dc.map(x=>esc(x.nom)).join(' · ')}</div></div>`:''}</div>`}

/* impression du rapport de visite : fichier autonome qui s'imprime à l'ouverture */
const toDataURL=b=>new Promise((ok,ko)=>{const f=new FileReader();f.onload=()=>ok(f.result);f.onerror=ko;f.readAsDataURL(b)});
async function printRV(id,btn){const d=get('dossiers',id);if(!d)return;const msg=t=>{if(btn){btn.textContent=t;setTimeout(()=>{if(btn.isConnected)btn.textContent='🖨 Imprimer'},3500)}};
 const dl=window.claude&&window.claude.use?await window.claude.use('downloads').catch(()=>null):null;
 if(!dl){if(location.protocol==='file:'||window.SBE_ONLINE){if(!location.hash.startsWith('#rv-'))location.hash='rv-'+id;setTimeout(()=>window.print(),300);return}msg('Impression indisponible ici');return}
 msg('Préparation…');const box=document.createElement('div');box.innerHTML=rvBody(d);
 for(const im of box.querySelectorAll('img')){const s=im.getAttribute('src')||'';if(!s||s.startsWith('data:'))continue;try{im.src=await toDataURL(await (await fetch(s)).blob())}catch(e){im.remove()}}
 const l=lyc(d.lyc),nom=`Rapport de visite - ${l.nom} - ${iso(TODAY)}.html`.replace(/[\\/:*?"<>|]/g,'-');
 const html=`<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>${esc(nom.replace(/\.html$/,''))}</title><style>body{font:14px/1.5 Arial,Helvetica,sans-serif;color:#1d1d1b;max-width:760px;margin:24px auto;padding:0 16px}h3{border-bottom:2px solid #f0b400;padding-bottom:4px}.mut{color:#666}.rvs{margin:10px 0}.rvs>b{display:block;font-size:12px;color:#666;text-transform:uppercase;letter-spacing:.03em}.rvc{padding:10px 0;border-top:1px solid #ddd;break-inside:avoid}.cph{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:8px}.cph img{width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:4px}.x{display:none}@page{size:A4;margin:0}@media print{body{margin:0 auto;padding:14mm 16mm;max-width:none}}</style></head><body>${box.innerHTML}<p class="mut" style="margin-top:24px">Document généré depuis Chantiers SBE le ${esc(nowTxt())}.</p><script>window.onload=function(){setTimeout(function(){window.print()},400)}<\/script></body></html>`;
 try{await dl.save({filename:nom,data:html});msg('Fichier enregistré : ouvrez-le pour imprimer')}catch(e){msg(e&&e.code==='declined'?'Annulé':'Impossible : '+((e&&e.message)||e))}}
function vRV(id){const d=get('dossiers',id);if(!d)return '<p>Dossier introuvable.</p>';
 return `<div class="head"><h1>Rapport de visite</h1><button class="btn pri" data-printrv="${d.id}">🖨 Imprimer</button><a class="btn gh" href="#dossier-${d.id}" data-godt="visite">‹ Retour</a></div>${rvBody(d)}`}

function newConstat(did,o){const c={id:nid('c'),doss:did,txt:'',lieu:'',photos:[],cree:nowTxt(),par:quiSuis(),...o};put('constats',c);return c}
function editC(id,fn,delay){const c=mut('constats',id);if(!c)return;fn(c);put('constats',c,delay)}
function editRV(fn,delay){const id=route().slice(8),d=mut('dossiers',id);if(!d)return;d.rv={...(d.rv||{})};fn(d.rv,d);put('dossiers',d,delay)}
async function addCPhotos(files,cid,did){const m=$('cmsg');if(m)m.textContent='Envoi de '+files.length+' photo(s)…';
 try{const ph=await photoFiles(files);if(cid)editC(cid,c=>{c.photos=[...(c.photos||[]),...ph]});else if(files.length>1)ph.forEach(p=>newConstat(did,{photos:[p]}));else{const c=newConstat(did,{photos:ph});ui.focusC=c.id}
  const n=$('cmsg');if(n)n.textContent='';render()}catch(e){const n=$('cmsg');if(n)n.textContent='Échec de l’envoi : '+((e&&e.message)||e)}}

/* ================= travaux du rapport de visite : fait (photo obligatoire) → validé ou réserve ================= */
const TRST={fait:['À valider par le conducteur','p-o'],ok:['Validé ✓','p-g'],reserve:['Réserve – à reprendre','p-r']};
const trOf=c=>c.trav||{};
const trDone=c=>{const e=trOf(c).etat;return e==='fait'||e==='ok'};
const trCount=did=>{const C=constatsOf(did);return {n:C.length,f:C.filter(trDone).length,v:C.filter(c=>trOf(c).etat==='ok').length,a:C.filter(c=>trOf(c).etat==='fait').length}};
function trItem(c,i,cdt){const t=trOf(c),e=t.etat,done=trDone(c);
 const avant=(c.photos||[]).map((p,k)=>`<div><img alt="Visite, photo ${k+1}" src="${esc(safeSrc(p.src))}"><span class="trlab">Visite</span></div>`).join('');
 const apres=(t.photos||[]).map((p,k)=>`<div><img alt="Travail fait, photo ${k+1}" src="${esc(safeSrc(p.src))}"><span class="trlab ok">Fait</span></div>`).join('');
 const cam=(lb,cls)=>`<label class="btn ${cls}" style="cursor:pointer">${lb}<input type="file" accept="image/*" capture="environment" data-trfait="${c.id}" style="display:none"></label>`;
 return `<div class="card trv ${done?'trdone':''}" id="tr-${c.id}"><div class="row" style="align-items:flex-start"><span class="pnum" style="--c:${e==='ok'?'var(--g,#2e7d32)':e==='reserve'?'var(--r)':'var(--sbe-d)'}">${i+1}</span><div style="flex:1;min-width:0">${c.lieu?`<b>${esc(c.lieu)}</b><br>`:''}${esc(c.txt||'').replace(/\n/g,'<br>')||'<span class="mut">(sans commentaire)</span>'}</div>${e?`<span class="pill ${TRST[e][1]}">${TRST[e][0]}</span>`:''}</div>
 ${e==='reserve'&&t.motif?`<div class="alert" style="margin:8px 0 0"><b>Réserve du conducteur :</b> ${esc(t.motif)}</div>`:''}
 ${avant||apres?`<div class="cph">${avant}${apres}</div>`:''}
 ${done?`<div class="mut" style="font-size:13px">Fait par ${esc(t.par||'?')} le ${esc(t.quand||'')}${e==='ok'&&t.valPar?` · validé par ${esc(t.valPar)} le ${esc(t.valQuand||'')}`:''}</div>`:''}
 ${done||e==='reserve'?`<textarea data-trcom="${c.id}" placeholder="Commentaire du technicien : ce qui a été fait…" aria-label="Commentaire sur le travail ${i+1}" ${e==='ok'?'disabled':''} style="margin-top:8px;min-height:60px">${esc(t.com||'')}</textarea>`:''}
 <div class="row" style="margin-top:8px;gap:8px;flex-wrap:wrap">${!done?cam(`☐ Fait — prendre la photo`,'pri big trbtn'):e!=='ok'?cam('📷 Refaire la photo','sm gh'):''}
 ${cdt&&e==='fait'?`<button class="btn sm pri" data-trok="${c.id}">✓ Valider</button><button class="btn sm gh" data-trres="${c.id}" style="color:var(--r)">Mettre une réserve</button>`:''}
 ${cdt&&e==='ok'?`<button class="btn sm gh" data-trres="${c.id}" style="color:var(--r)">Mettre une réserve</button><button class="btn sm gh" data-trundo="${c.id}">Annuler la validation</button>`:''}
 ${cdt&&e==='reserve'?`<button class="btn sm gh" data-trundo="${c.id}">Lever la réserve</button>`:''}</div></div>`}
function travHtml(d,cdt,part){const C=constatsOf(d.id);if(!C.length)return `<div class="card empty">Pas de travaux : le rapport de visite n’a aucun constat.</div>`;
 const k=trCount(d.id),todo=C.map((c,i)=>[c,i]).filter(([c])=>!trDone(c)),fait=C.map((c,i)=>[c,i]).filter(([c])=>trDone(c));
 return `<div class="mut" style="margin-bottom:8px">${k.f}/${k.n} faits${k.v?` · ${k.v} validés`:''}${k.a?` · <b>${k.a} à valider</b>`:''}. Cocher « Fait » ouvre l’appareil photo : la photo est obligatoire.</div>
 ${part!=='fait'?`<h3 style="margin:10px 0 6px">${part?'Tâches à faire':'À faire'} (${todo.length})</h3>${todo.map(([c,i])=>trItem(c,i,cdt)).join('')||'<div class="mut" style="margin-bottom:8px">Tout est fait.</div>'}`:''}
 ${part!=='todo'?`<h3 style="margin:${part?10:16}px 0 6px">Tâches faites (${fait.length})</h3>${fait.map(([c,i])=>trItem(c,i,cdt)).join('')||'<div class="mut">Rien de coché pour l’instant.</div>'}`:''}<div class="mut" id="trmsg"></div>`}
async function trFait(cid,files){const m=$('trmsg');if(m)m.textContent='Envoi de la photo…';
 try{const ph=await photoFiles(files);if(!ph.length)throw new Error('photo illisible');editC(cid,c=>{const t={...(c.trav||{})};if(t.etat==='reserve')t.hist=[...(t.hist||[]),{motif:t.motif,quand:t.resQuand}];t.etat='fait';t.photos=ph;t.par=quiSuis();t.quand=nowTxt();delete t.valPar;delete t.valQuand;c.trav=t});ui.msg='Tâche faite : photo envoyée au conducteur.';render()}
 catch(e){const n=$('trmsg');if(n)n.textContent='Échec de l’envoi : '+((e&&e.message)||e)}}

/* ---- alertes : un technicien a coché « fait » avec photo ---- */
function trWatch(old,neu){if(me&&me.role==='tech')return;
 for(const[id,v]of neu){const t=v&&v.trav;if(!t||t.etat!=='fait')continue;const o=old.get(id),ot=o&&o.trav;if(ot&&ot.etat==='fait'&&ot.quand===t.quand)continue;
  const d=get('dossiers',v.doss);if(!d||!mine(dzone(d)))continue;
  alerte(`📷 ${t.par||'Un technicien'} : tâche faite`,`${lyc(d.lyc).nom} – ${(v.lieu?v.lieu+' : ':'')+(v.txt||d.objet||'').slice(0,90)}`,d.id,'tr-'+id)}}
let swReg=null;
if('serviceWorker' in navigator&&/^https?:/.test(location.protocol)){navigator.serviceWorker.register('sw.js').then(r=>{swReg=r}).catch(()=>{});
 navigator.serviceWorker.addEventListener('message',e=>{if(e.data&&e.data.go)location.href=e.data.go})}
const notifOk=()=>'Notification' in window&&Notification.permission==='granted';
const notifEtat=()=>!('Notification' in window)?'absent':Notification.permission;
function alerte(titre,txt,did,tag){const url=location.href.split('#')[0]+'#dossier-'+did;
 let el=$('toast');if(!el){el=document.createElement('div');el.id='toast';el.setAttribute('role','status');document.body.appendChild(el)}
 el.innerHTML=`<b>${esc(titre)}</b><div>${esc(txt)}</div><div class="row" style="margin-top:8px;gap:6px"><button class="btn sm pri" data-toastgo="${did}">Voir et valider</button><button class="btn sm gh" data-toastx>Fermer</button></div>`;el.className='on';
 clearTimeout(el._t);el._t=setTimeout(()=>{el.className=''},20000);
 try{navigator.vibrate&&navigator.vibrate([150,80,150])}catch(e){}
 if(notifOk()){const o={body:txt,tag,icon:'logo.png',badge:'logo.png',data:{url}};
  (swReg?swReg.showNotification(titre,o):Promise.reject()).catch(()=>{try{const n=new Notification(titre,o);n.onclick=()=>{window.focus();location.href=url}}catch(e){}})}}
const notifBtn=()=>{const e=notifEtat();return e==='default'?`<button class="btn ${cdtMob()?'big ':''}gh" data-a="notifon" style="width:100%;margin:8px 0">🔔 Activer les notifications</button>`:e==='granted'?`<div class="mut" style="margin:8px 0">🔔 Notifications activées sur cet appareil.</div>`:e==='denied'?`<div class="mut" style="margin:8px 0">🔕 Notifications bloquées sur cet appareil : autorisez-les dans les réglages du navigateur pour ce site.</div>`:''};

/* ================= PV de réception (fait par le conducteur de travaux) ================= */
const PVRDEC={sans:'Réception prononcée sans réserve',avec:'Réception prononcée avec réserves',refus:'Réception refusée / ajournée'};
const pvrOf=d=>d.pvr||{};
function vPVR(id){const d=get('dossiers',id);if(!d)return '<p>Dossier introuvable.</p>';const l=lyc(d.lyc),p=pvrOf(d),S=!!p.signe,mob=isMobile();
 const back=mob?`#dossier-${d.id}`:`#dossier-${d.id}`;
 const P=pointsOf(d.id).filter(x=>x.statut!=='termine');
 const v=k=>esc(p[k]??'');
 const inp=(k,ph,t='text')=>S?`<div><b>${v(k)||'—'}</b></div>`:`<input data-pvr="${k}" type="${t}" value="${v(k)}" placeholder="${esc(ph||'')}">`;
 const txt=(k,ph)=>S?`<div style="white-space:pre-wrap">${v(k)||'—'}</div>`:`<textarea data-pvr="${k}" placeholder="${esc(ph||'')}">${v(k)}</textarea>`;
 const sig=(k,titre,nomk,ph)=>`<div class="pvrsig" style="flex:1;min-width:240px"><b>${titre}</b><label style="margin-top:6px">Nom et fonction${inp(nomk,ph)}</label>
  ${S?(p[k]?`<img alt="Signature" src="${esc(p[k])}" style="width:100%;max-height:160px;object-fit:contain;border:1px solid var(--line);border-radius:8px;background:#fff">`:'<div class="mut">Pas de signature</div>'):`<canvas class="sig" data-pvrsig="${k}"></canvas><button type="button" class="btn sm gh noprint" data-pvrclear="${k}" style="margin-top:6px">Effacer</button>`}</div>`;
 return `<div class="head"><h1>PV de réception</h1><button class="btn" data-printpvr>🖨 Imprimer</button><a class="btn gh" href="${back}">‹ Retour</a></div>
 ${ui.msg?`<div class="ok noprint">${esc(ui.msg)}</div>`:''}
 <div class="card print pvr" style="max-width:860px">
 <div class="row" style="justify-content:space-between;align-items:center;margin-bottom:10px"><img src="${LOGO}" alt="Spie batignolles énergie" style="width:150px"><div style="text-align:right"><b style="font-size:18px">Procès-verbal de réception des travaux</b><div class="mut">${d.devis?'Devis n° '+esc(d.devis):''}</div></div></div>
 <div class="form2">
  <label>Site<div><b>${esc(l.nom)}</b> <span class="mut">${esc(l.ville)}</span></div></label>
  <label>Objet des travaux<div><b>${esc(d.objet)}</b></div></label>
  <label>Maître d’ouvrage / client${inp('mo','Ex. Région Sud – lycée '+l.nom)}</label>
  <label>Entreprise<div><b>Spie batignolles énergie</b></div></label>
  <label>Date de la réception${S?`<div><b>${p.date?pd(p.date).toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'}):'—'}</b></div>`:`<input data-pvr="date" type="date" value="${esc(p.date||iso(TODAY))}">`}</label>
  <label>Personnes présentes${inp('presents','Noms, fonctions')}</label>
 </div>
 <h3 style="margin:16px 0 6px">Décision</h3>
 ${S?`<b>${esc(PVRDEC[p.decision]||'—')}</b>`:Object.entries(PVRDEC).map(([k,t])=>`<label style="display:flex;gap:10px;align-items:center;font-weight:500;min-height:38px"><input type="radio" name="pvrdec" data-pvr="decision" value="${k}" ${p.decision===k?'checked':''} style="width:20px;min-height:20px">${t}</label>`).join('')}
 <h3 style="margin:16px 0 6px">Réserves</h3>
 ${!S&&P.length?`<button type="button" class="btn sm gh noprint" data-pvrpts>Reprendre les ${P.length} point(s) non levé(s) du dossier</button>`:''}
 ${txt('reserves','Une réserve par ligne. Laisser vide si aucune réserve.')}
 <div class="form2" style="margin-top:8px"><label>Délai de levée des réserves${inp('delai','Ex. 30 jours, avant le 31/01/2027')}</label></div>
 <h3 style="margin:16px 0 6px">Observations</h3>${txt('obs','Essais réalisés, documents remis (DOE, notices), remarques…')}
 <h3 style="margin:16px 0 6px">Signatures</h3>
 <div class="row" style="gap:16px;align-items:flex-start;flex-wrap:wrap">${sig('sigc','Pour le maître d’ouvrage / client','nomc','Nom, fonction')}${sig('sigs','Pour Spie batignolles énergie','noms','Nom, conducteur de travaux')}</div>
 ${S?`<div class="note">PV signé le ${esc(p.quand)} · empreinte ${esc(p.empreinte)}</div>
   <button class="btn sm gh noprint" data-pvrundo style="margin-top:10px;color:var(--r)">Annuler la signature pour modifier</button>`
  :`<div class="noprint" style="margin-top:14px"><button class="btn pri" data-pvrsign style="width:100%">Valider et signer le PV</button><div class="mut" style="margin-top:6px">Le PV est enregistré dans le dossier. Vous pouvez aussi l’imprimer vierge pour le faire signer sur papier.</div></div>`}
 </div>`}
function editPVR(id,fn,delay){const d=mut('dossiers',id);if(!d)return;d.pvr={...(d.pvr||{})};fn(d.pvr,d);put('dossiers',d,delay)}
function initPvrSig(){const id=route().slice(4);document.querySelectorAll('canvas[data-pvrsig]').forEach(c=>{const k=c.dataset.pvrsig;const r=c.getBoundingClientRect(),z=window.devicePixelRatio||1;c.width=r.width*z;c.height=r.height*z;const x=c.getContext('2d');x.scale(z,z);x.lineWidth=2.2;x.lineCap='round';x.strokeStyle='#1d1d1b';
 const old=(get('dossiers',id)||{}).pvr;if(old&&old[k]){const im=new Image();im.onload=()=>x.drawImage(im,0,0,r.width,r.height);im.src=old[k]}
 let on=false;const P=e=>{const b=c.getBoundingClientRect();return[e.clientX-b.left,e.clientY-b.top]};
 c.onpointerdown=e=>{on=true;sigBusy=true;c.setPointerCapture(e.pointerId);x.beginPath();x.moveTo(...P(e))};
 c.onpointermove=e=>{if(!on)return;x.lineTo(...P(e));x.stroke()};
 c.onpointerup=()=>{if(!on)return;on=false;const u=c.toDataURL('image/png');editPVR(id,p=>{p[k]=u},300)}})}

/* ================= mon agenda (rendez-vous du conducteur) ================= */
const RDVT={visite:['Visite','#b07d00'],reunion:['Réunion','#2f6fd0'],reception:['Réception / levée de réserves','#2e8b57'],autre:['Autre','#6b6a66']};
const rdvOf=date=>all('rdv').filter(r=>r.date===date).sort((a,b)=>(a.h||'99').localeCompare(b.h||'99'));
const rdvDos=did=>all('rdv').filter(r=>r.doss===did&&r.date>=iso(TODAY)).sort((a,b)=>(a.date+(a.h||'')).localeCompare(b.date+(b.h||'')))[0];
const hTxt=r=>r.h?r.h.replace(':','h')+(r.fin?' – '+r.fin.replace(':','h'):''):'Journée';
function rdvItem(r){const d=r.doss&&get('dossiers',r.doss),t=RDVT[r.type]||RDVT.autre;
 return `<button class="rdv" data-rdv="${r.id}" style="--c:${t[1]}"><b>${esc(hTxt(r))}</b><span>${esc(r.titre||t[0])}</span>${d&&!(r.titre||'').includes(lyc(d.lyc).nom)?`<span class="mut">${esc(lyc(d.lyc).nom)}</span>`:r.lieu?`<span class="mut">${esc(r.lieu)}</span>`:''}</button>`}
function vAgenda(mob){const k=ui.awk||0,m=monOf(k),N=mob?7:5,days=[...Array(N)].map((_,i)=>iso(addD(m,i))),td=iso(TODAY);
 const nav=`<div class="row" style="margin-bottom:12px"><button class="btn sm gh" data-awk="-1" aria-label="Semaine précédente">‹</button><b style="flex:1;text-align:center">Semaine du ${dcourt(days[0])}${k?'':' (en cours)'}</b><button class="btn sm gh" data-awk="1" aria-label="Semaine suivante">›</button>${k?'<button class="btn sm gh" data-awk="0">Aujourd’hui</button>':''}</div>`;
 if(mob)return `<div class="head"><h1>Mon agenda</h1><button class="btn pri" data-newrdv="">+ RDV</button></div>${nav}
  ${days.map(x=>{const L=rdvOf(x);return `<div class="card agd ${x===td?'td':''}"><div class="row"><b style="flex:1">${pd(x).toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'short'})}</b><button class="btn sm gh" data-newrdv="${x}" aria-label="Ajouter un RDV ce jour">+</button></div>${L.map(rdvItem).join('')||'<div class="mut">—</div>'}</div>`}).join('')}`;
 return `<div class="head"><h1>Mon agenda</h1><button class="btn pri" data-newrdv="">+ Rendez-vous</button></div>${nav}
 <div class="agw">${days.map(x=>{const L=rdvOf(x);return `<div class="agd ${x===td?'td':''}"><div class="agh"><span>${pd(x).toLocaleDateString('fr-FR',{weekday:'long'})}</span><b>${pd(x).getDate()}</b></div>${L.map(rdvItem).join('')}<button class="btn sm gh addr" data-newrdv="${x}">+ RDV</button></div>`}).join('')}</div>
 <div class="legend2">${Object.values(RDVT).map(([l,c])=>`<span><i style="background:${c}"></i>${l}</span>`).join('')}</div>`}
function rdvDlg(id,pre){const r=id?mut('rdv',id):{id:nid('r'),date:iso(TODAY),h:'09:00',fin:'',type:'visite',titre:'',doss:'',lieu:'',notes:'',...(pre||{})};
 const DL=all('dossiers').filter(d=>mine(dzone(d))&&d.etape<7).sort((a,b)=>lyc(a.lyc).nom.localeCompare(lyc(b.lyc).nom));
 dlg(`<h2>${id?'Modifier le rendez-vous':'Nouveau rendez-vous'}</h2>
 <div class="form2"><label>Type<select id="rv1">${Object.entries(RDVT).map(([k,[l]])=>`<option value="${k}" ${r.type===k?'selected':''}>${l}</option>`).join('')}</select></label><label>Date<input type="date" id="rv2" value="${esc(r.date)}"></label>
 <label>Début<input type="time" id="rv3" value="${esc(r.h||'')}"></label><label>Fin<input type="time" id="rv4" value="${esc(r.fin||'')}"></label></div>
 <label>Dossier (facultatif)<select id="rv5"><option value="">— Aucun —</option>${DL.map(d=>`<option value="${d.id}" ${r.doss===d.id?'selected':''}>${esc(lyc(d.lyc).nom)} – ${esc(d.objet)}</option>`).join('')}</select></label>
 <label>Titre<input id="rv6" value="${esc(r.titre||'')}" placeholder="Ex. Visite avec le gestionnaire, réunion de chantier…"></label><label>Lieu / contact<input id="rv7" value="${esc(r.lieu||'')}"></label><label>Notes<textarea id="rv8" style="min-height:60px">${esc(r.notes||'')}</textarea></label>
 ${id?`<button class="btn sm gh" data-delrdv="${id}" style="color:var(--r);margin-top:10px">Supprimer ce rendez-vous</button>`:''}`,
 ()=>{const date=$('rv2').value;if(!date){$('rv2').focus();return false}const did=$('rv5').value,d=did&&get('dossiers',did),ty=$('rv1').value;
  Object.assign(r,{type:ty,date,h:$('rv3').value,fin:$('rv4').value,doss:did,titre:$('rv6').value.trim()||(d?RDVT[ty][0]+' – '+lyc(d.lyc).nom:RDVT[ty][0]),lieu:$('rv7').value.trim(),notes:$('rv8').value.trim()});put('rdv',r)})}

/* ================= rendu ================= */
function render(){{const h=route();if(h==='version-telephone'||h==='version-ordinateur'){setMobF(h==='version-telephone'?'1':'0');history.replaceState(null,'','#accueil')}}
 later=false;sigBusy=false;paintNav();const m=$('main'),r=route();
 if(mode==='wait'){m.innerHTML='<p class="mut">Connexion aux données…</p>';return}
 if(!me&&isMobile()){m.innerHTML=pickHtml();return}
 if(me&&me.role==='tech'){if(!tech(me.tech)){setMe(null);return render()}ui.curDos=ui.cur;m.innerHTML=vPhone(false);ui.msg='';if(ui.tv==='pv')initSig();initViewer();showPage();return}
 ui.curDos=r.startsWith('dossier-')?r.slice(8):r==='telephone'?ui.cur:'';
 let page;try{
 page=cdtMob()?(r==='dossiers'?vDossiersMob():r==='compte'?vCompte():r==='planning'?vPlanMob():r==='agenda'?vAgenda(true):r.startsWith('dossier-')&&get('dossiers',r.slice(8))?vVisiteMob(get('dossiers',r.slice(8))):r.startsWith('rv-')?vRV(r.slice(3)):r.startsWith('pvr-')?vPVR(r.slice(4)):vVisites()):r==='accueil'?vAccueil():r==='agenda'?vAgenda(false):r==='jour'?vJour():r==='plus'?vPlus():r==='demandes'?(ui.dtab='afaire',vDossiers()):r==='dossiers'?vDossiers():r==='lycees'?vLycees():r==='planning'?vPlanning():r==='equipe'?vEquipe():r==='commandes'?vCommandes():r==='stats'?vStats():r==='points'?vPointsAll():r.startsWith('rapport-')?vRapport(r.slice(8)):r.startsWith('levee-')?vLevee(r.slice(6)):r.startsWith('rv-')?vRV(r.slice(3)):r.startsWith('pvr-')?vPVR(r.slice(4)):r==='telephone'?(ui.pmode==='cdt'?phoneHead()+cdtPreview():vPhone(true)):r.startsWith('dossier-')?vDossier(r.slice(8)):r.startsWith('imprimer-')?vPrint(r.slice(9)):vTaches();
 }catch(e){console.error(e);page=`<div class="card" style="max-width:640px"><h2>Cette page ne s’affiche pas</h2><div>Une donnée de ce dossier pose problème. Envoyez une capture de ce message pour la correction :</div><pre style="white-space:pre-wrap;font-size:12px;background:var(--line2);padding:8px;border-radius:8px">${esc(r)}\n${esc(e&&e.message||e)}\n${esc((e&&e.stack||'').split('\n').slice(1,3).join('\n'))}</pre><a class="btn" href="#dossiers">Retour aux dossiers</a></div>`}
 m.innerHTML=page+(cdtMob()?bnavHtml():'');
 labelStack();showPage();
 ui.msg='';if(r==='telephone'&&ui.tv==='pv')initSig();if(r.startsWith('pvr-'))initPvrSig();initViewer();
 if(ui.focusC){const t=document.querySelector(`[data-ctxt="${ui.focusC}"]`);ui.focusC=null;if(t){t.scrollIntoView({block:'center'});t.focus()}}}
window.matchMedia(MQ).addEventListener('change',()=>render());
window.addEventListener('hashchange',()=>{ui.sel=null;ui.add=false;if(!route().startsWith('dossier-')){ui.dt='apercu';ui.doc=null}window.scrollTo(0,0);render()});

/* ================= dialogues ================= */
function dlg(html,onOk){$('dlgIn').innerHTML=html+`<div class="row" style="justify-content:flex-end"><button class="btn gh" data-x>Annuler</button><button class="btn pri" data-okd>Valider</button></div>`;
 const Dl=$('dlg');Dl.showModal();Dl.onclick=e=>{if(e.target.closest('[data-x]'))Dl.close();else if(e.target.closest('[data-okd]')&&onOk()!==false){Dl.close();render()}}}
$('dlg').addEventListener('close',()=>{const w=ui.pt;ui.pt=null;$('dlg').classList.remove('wide');if(later||w)render()});
const tZones=t=>(Array.isArray(t.zones)?t.zones:t.zone?[t.zone]:[]).filter(z=>get('zones',z));
const zoneOpts=sel=>zones().map(z=>`<option value="${z.id}" ${sel===z.id?'selected':''}>${esc(z.nom)}</option>`).join('');
function siteHorsZone(nom,ville,zn){let z=zones().find(x=>x.nom.trim().toLowerCase()===zn.toLowerCase());
 if(!z){z={id:nid('z'),nom:zn,ordre:zones().length+1,hz:true};put('zones',z)}
 const c=structuredClone(cfg());if((c.mesZones||[]).length&&!c.mesZones.includes(z.id)){c.mesZones=[...c.mesZones,z.id];put('cfg',c)}
 let l=all('lycees').find(x=>x.zone===z.id&&x.nom.trim().toLowerCase()===nom.toLowerCase()&&(x.ville||'').toLowerCase()===ville.toLowerCase());
 if(!l){l={id:nid('l'),nom,ville,zone:z.id,contact:'',consignes:''};put('lycees',l)}return l.id}
const lycOpts=sel=>zones().filter(z=>mine(z.id)).map(z=>`<optgroup label="${esc(z.nom)}">${all('lycees').filter(l=>l.zone===z.id).sort((a,b)=>a.nom.localeCompare(b.nom)).map(l=>`<option value="${l.id}" ${sel===l.id?'selected':''}>${esc(l.nom)} – ${esc(l.ville)}</option>`).join('')}</optgroup>`).join('');
function newDossier(o){const id=nid('d');put('dossiers',{id,etape:0,devis:'',cree:iso(TODAY),recu:iso(TODAY),tech:'',fapv:null,bc:null,panier:[],autoc:[],pv:null,visite:'',demandeur:'',ech:'',hEst:0,...o});addTask('Visite à faire',id,'Visite');return id}
function parseMail(txt){const low=txt.toLowerCase();const L=all('lycees');const l=L.find(l=>low.includes(l.nom.toLowerCase())&&low.includes(String(l.ville).toLowerCase().split(/[- ]/)[0]))||L.find(l=>low.includes(l.nom.toLowerCase()));
 const obj=(txt.match(/objet\s*:\s*(.+)/i)||[])[1]||txt.split('\n').find(x=>x.trim())||'';const dm=txt.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
 const sig=(txt.match(/(?:cordialement|bien à vous)[,.\s]*\n?\s*([^\n]{3,60})/i)||[])[1]||'';
 return {l,obj:obj.trim().slice(0,90),ech:dm?`${dm[3]}-${dm[2].padStart(2,'0')}-${dm[1].padStart(2,'0')}`:'',chiff:/chiffrage|devis|estimation|demande/i.test(txt),sig:sig.trim()}}

/* ================= actions ================= */
const H=(sel,fn)=>[sel,fn];
const ACT=[
H('[data-dt]',el=>{ui.dt=el.dataset.dt;ui.add=false;render()}),
H('[data-godt]',el=>{ui.dt=el.dataset.godt}),
H('[data-plan]',el=>{ui.plan=el.dataset.plan;ui.add=false;render()}),
H('[data-a="addmode"]',()=>{ui.add=!ui.add;render()}),
H('[data-zoom]',el=>{const pv=$('pv');if(pv&&pv._zoom)pv._zoom(el.dataset.zoom)}),
H('[data-pt]',el=>openPoint(el.dataset.pt)),
H('[data-open-pt]',el=>openPoint(el.dataset.openPt)),
H('[data-pf]',el=>{ui.pf=el.dataset.pf;render()}),
H('[data-gf]',el=>{ui.gf=el.dataset.gf;render()}),
H('[data-a="newpoint"]',()=>newPointDlg(ui.curDos,{},null,null)),
H('[data-a="rapport"]',()=>go('rapport-'+ui.curDos)),
H('[data-delplan]',el=>{const p=get('plans',el.dataset.delplan);dlg(`<h2>Supprimer le plan « ${esc(p.nom)} » ?</h2><div>Les points restent dans la liste, sans position.</div>`,()=>{del('plans',p.id);ui.plan=''})}),
H('[data-a="newplan"]',()=>{const d=get('dossiers',ui.curDos);dlg(`<h2>Ajouter un plan</h2><div class="mut">Pour ${esc(lyc(d.lyc).nom)} : le plan servira à tous les dossiers du site.</div><label>Nom<input id="pl1" placeholder="Ex. RDC bâtiment B"></label><label>Fichier (image ou PDF)<input type="file" id="pl2" accept="image/*,.pdf,application/pdf"></label><label>Page du PDF<input id="pl3" type="number" min="1" value="1"></label><div class="mut" id="plmsg"></div>`,
 ()=>{const f=$('pl2').files[0],n=$('pl1').value.trim()||(f&&f.name.replace(/\.[^.]+$/,''));if(!f){$('plmsg').textContent='Choisissez un fichier.';return false}
  const ok=document.querySelector('[data-okd]');ok.disabled=true;$('plmsg').textContent='Préparation du plan…';
  (async()=>{try{const r=/pdf/i.test(f.type)||/\.pdf$/i.test(f.name)?await pdfPage(f,num($('pl3').value)||1):await shrink(f,2800,0.88);if(!r)throw new Error('Image illisible');
   $('plmsg').textContent='Envoi…';const src=await storeImg(r.blob);const id=nid('pl');put('plans',{id,lyc:d.lyc,nom:n,src,w:r.w,h:r.h,cree:nowTxt()});ui.plan=id;$('dlg').close();render()}
   catch(e){ok.disabled=false;$('plmsg').textContent='Échec : '+(e&&e.message||e)+'. Essayez avec une image (PNG ou JPG) du plan.'}})();return false})}),
H('[data-setst]',el=>{const k=el.dataset.setst,p=get('points',ui.pt);if(!p||p.statut===k)return;editPt(x=>{x.statut=k},`Statut : ${PST[p.statut][0]} → ${PST[k][0]}`);repaintPoint()}),
H('[data-a="ckadd"]',()=>{const t=$('cknew').value.trim();if(!t)return;editPt(x=>{(x.check=x.check||[]).push({t,ok:false})});repaintPoint()}),
H('[data-a="cmadd"]',()=>{const t=$('cmnew').value.trim();if(!t)return;editPt(()=>{},t);repaintPoint()}),
H('[data-a="delpt"]',()=>{const id=ui.pt;$('dlg').close();dlg('<h2>Supprimer ce point ?</h2>',()=>{del('points',id)})}),
H('[data-pmode]',el=>{ui.pmode=el.dataset.pmode;render()}),
H('[data-jd]',el=>{ui.jd=(ui.jd||0)+(+el.dataset.jd);render()}),
H('[data-okpt]',el=>{ui.pt=el.dataset.okpt;editPt(x=>{x.statut='termine'},'Statut : À vérifier → Terminé (validé par le conducteur)');ui.pt=null;ui.msg='Point validé.';render()}),
H('[data-kopt]',el=>{const id=el.dataset.kopt;dlg(`<h2>Renvoyer au technicien</h2><label>Ce qui ne va pas<textarea id="ko1"></textarea></label>`,()=>{const t=$('ko1').value.trim();if(!t){$('ko1').focus();return false}ui.pt=id;editPt(x=>{x.statut='encours'},'Renvoyé : '+t);ui.pt=null;ui.msg='Point renvoyé au technicien.'})}),
H('[data-cgall]',el=>{el.dataset.cgall.split(',').forEach(id=>{const c=mut('conges',id);if(!c)return;c.statut='ok';put('conges',c);all('affect').filter(a=>a.tech===c.tech&&a.date===c.date).forEach(a=>del('affect',a.id))});ui.msg='Congé accepté : les jours sont bloqués au planning.';render()}),
H('[data-cgno]',el=>{el.dataset.cgno.split(',').forEach(id=>del('conges',id));ui.msg='Congé refusé.';render()}),
H('[data-a="qvisite"]',()=>{const L=all('dossiers').filter(d=>d.etape<=1&&mine(dzone(d)));dlg(`<h2>Rapport de visite</h2><label>Dossier<select id="qv1">${L.map(d=>`<option value="${d.id}">${esc(lyc(d.lyc).nom)} – ${esc(d.objet)}</option>`).join('')}</select></label><label>Constats et travaux à prévoir<textarea id="qv2"></textarea></label><label style="display:flex;gap:8px;align-items:center;font-weight:500"><input type="checkbox" id="qv3" checked style="width:20px;min-height:20px">Passer le dossier à l’étape « Visite faite »</label>`,
 ()=>{const id=$('qv1').value,t=$('qv2').value.trim();if(!id||!t)return false;const d=mut('dossiers',id);d.visite=t;if($('qv3').checked&&d.etape===0){d.etape=1;addTask('Devis à faire',id,'Devis')}put('dossiers',d);ui.msg='Rapport de visite enregistré.'})}),
H('[data-opendoc]',el=>{ui.doc=el.dataset.opendoc;ui.pg=1;ui.np=0;ui.add=false;if(me&&me.role==='tech')ui.tv='doc';render()}),
H('[data-godoc]',el=>{ui.doc=el.dataset.godoc;ui.pg=1;ui.np=0;ui.add=false;ui.dt='docs';render()}),
H('[data-closedoc]',()=>{ui.doc=null;ui.add=false;if(me&&me.role==='tech')ui.tv='docs';render()}),
H('[data-pg]',el=>{ui.pg=Math.max(1,Math.min(ui.np||999,(ui.pg||1)+(+el.dataset.pg)));ui.add=false;render()}),
H('[data-gotodoc]',el=>{const p=get('points',el.dataset.gotodoc);$('dlg').close();ui.doc=p.doc;ui.pg=p.page||1;ui.np=0;ui.add=false;if(me&&me.role==='tech'){ui.cur=p.doss;ui.tv='doc';render()}else{const r='dossier-'+p.doss;if(route()===r){ui.dt='docs';render()}else{go(r);setTimeout(()=>{ui.dt='docs';ui.doc=p.doc;ui.pg=p.page||1;render()})}}}),
H('[data-deldoc]',el=>{const x=get('docs',el.dataset.deldoc);dlg(`<h2>Supprimer « ${esc(x.nom)} » ?</h2><div>Les réserves posées dessus restent dans la liste des points.</div>`,()=>{if(assets&&assets.delete&&/^(\/_blob\/|https:)/.test(x.src||''))assets.delete(/^\/_blob\//.test(x.src)?x.src.slice(7):x.src).catch(()=>{});del('docs',x.id)})}),
H('button[data-cnew]',()=>{const c=newConstat(ui.curDos,{});ui.focusC=c.id;render()}),
H('[data-cdel]',el=>{const id=el.dataset.cdel;dlg('<h2>Supprimer ce constat ?</h2><div>Sa photo et son commentaire seront retirés du rapport.</div>',()=>del('constats',id))}),
H('[data-cphdel]',el=>{const [id,k]=el.dataset.cphdel.split('|');dlg('<h2>Retirer cette photo ?</h2>',()=>editC(id,c=>{c.photos=c.photos.filter((_,i)=>i!==+k)}))}),
H('[data-rvfin]',()=>{const id=route().slice(8);editRV((rv,d)=>{rv.fini=nowTxt();rv.par=quiSuis();if(d.etape===0)d.etape=1;if(!all('taches').some(t=>t.doss===d.id&&!t.done&&t.titre==='Devis à faire'))addTask('Devis à faire',d.id,'Devis')});
 all('taches').filter(t=>t.doss===id&&!t.done&&/visite/i.test(t.titre)).forEach(t=>{const x=mut('taches',t.id);x.done=true;put('taches',x)});ui.msg='Visite terminée : le rapport est disponible sur l’ordinateur et pour le technicien.';render()}),
H('[data-rvopen]',()=>{editRV(rv=>{delete rv.fini});render()}),
H('[data-mpv]',el=>{ui.mpv=el.dataset.mpv;render()}),
H('[data-mwk]',el=>{ui.mwk=(ui.mwk||0)+(+el.dataset.mwk);render()}),
H('[data-mobmode]',el=>{setMobF(el.dataset.mobmode);go(el.dataset.mobmode==='1'?'accueil':'accueil');render()}),
H('[data-deltech]',el=>{const id=el.dataset.deltech,t=get('techs',id);if(!t)return;const td=iso(TODAY),A=all('affect').filter(a=>a.tech===id),fut=A.filter(a=>a.date>=td).length,Dd=all('dossiers').filter(d=>d.tech===id).length;
 $('dlg').close();dlg(`<h2>Supprimer ${esc(t.nom)} ?</h2><div>${fut?`<b>${fut} intervention(s) à venir</b> seront retirées du planning. `:''}${Dd?`${Dd} dossier(s) n’auront plus de technicien en charge. `:''}Ses congés et heures pointées sont aussi supprimés.</div><div class="note">Pour le garder dans l’historique sans le voir au planning, décochez plutôt « Actif ».</div>`,()=>{
  A.forEach(a=>del('affect',a.id));all('conges').filter(c=>c.tech===id).forEach(c=>del('conges',c.id));all('heures').filter(h=>h.id.startsWith(id+'_')||h.tech===id).forEach(h=>del('heures',h.id));
  all('dossiers').filter(d=>d.tech===id).forEach(d=>{const x=mut('dossiers',d.id);x.tech='';put('dossiers',x)});all('points').filter(p=>p.tech===id).forEach(p=>{const x=mut('points',p.id);x.tech='';put('points',x)});
  del('techs',id);ui.msg=t.nom+' a été supprimé.'})}),
H('[data-awk]',el=>{const v=+el.dataset.awk;ui.awk=v?(ui.awk||0)+v:0;render()}),
H('[data-newrdv]',el=>rdvDlg(null,el.dataset.newrdv?{date:el.dataset.newrdv}:{})),
H('[data-rdvdos]',el=>rdvDlg(null,{doss:el.dataset.rdvdos,type:'visite',lieu:(()=>{const d=get('dossiers',el.dataset.rdvdos);return d?[d.demandeur,lyc(d.lyc).contact].filter(Boolean).join(' · '):''})()})),
H('[data-rdv]',el=>rdvDlg(el.dataset.rdv)),
H('[data-delrdv]',el=>{const id=el.dataset.delrdv;$('dlg').close();dlg('<h2>Supprimer ce rendez-vous ?</h2>',()=>del('rdv',id))}),
H('[data-printrv]',el=>printRV(el.dataset.printrv,el)),
H('[data-devenv]',el=>{const d=mut('dossiers',route().slice(8));if(!d)return;const on=el.checked;devisEnvoye(d,on);put('dossiers',d);ui.msg=on?'Devis envoyé : la relance apparaîtra dans vos tâches le '+dfr(relanceDate(d.devisEnv)):'Devis remis « à envoyer ».';render()}),
H('[data-me]',el=>{if($('dlg').open)$('dlg').close();const v=el.dataset.me;setMe(v==='cdt'?{role:'cdt'}:{role:'tech',tech:v});ui.tv='jour';if(v==='cdt')go('accueil');else render()}),
H('[data-a="whoami"]',()=>{setMe(null);if(isMobile())render();else dlg(pickHtml(),()=>{})}),
H('[data-tf]',el=>{ui.tf=el.dataset.tf;render()}),
H('[data-zf]',el=>{ui.zf=el.dataset.zf;render()}),
H('[data-pv]',el=>{ui.pv=el.dataset.pv;render()}),
H('[data-wk]',el=>{const v=+el.dataset.wk;ui.wk=v===0?0:ui.wk+v;render()}),
H('[data-gowk]',el=>{ui.wk=+el.dataset.gowk;ui.pv='semaine';render()}),
H('[data-a="newtask"]',()=>dlg(`<h2>Nouvelle tâche</h2><label>Titre<input id="nt1"></label><div class="form2"><label>Échéance<input type="date" id="nt2"></label><label>Type<select id="nt4">${['Divers','Chiffrage','Visite','Devis','Commande','Intervention','Planning'].map(x=>`<option>${x}</option>`).join('')}</select></label></div><label>Dossier rattaché (facultatif)<select id="nt3"><option value="">—</option>${all('dossiers').filter(d=>d.etape<7).map(d=>`<option value="${d.id}">${esc(lyc(d.lyc).nom)} – ${esc(d.objet)}</option>`).join('')}</select></label>`,
 ()=>{const t=$('nt1').value.trim();if(!t){$('nt1').focus();return false}addTask(t,$('nt3').value,$('nt4').value,$('nt2').value)})),
H('[data-a="mail"]',()=>dlg(`<h2>Créer depuis un mail Outlook</h2><div class="mut">Collez le mail : l’appli repère le lycée, l’objet, l’échéance et le demandeur.</div><textarea id="mt" placeholder="Objet : Demande de chiffrage – …"></textarea><label style="display:flex;gap:8px;align-items:center;font-weight:500"><input type="checkbox" id="mcd" checked style="width:20px;min-height:20px">Créer la demande dans le dossier du lycée</label>`,
 ()=>{const p=parseMail($('mt').value);if(!p.obj)return false;
  if(p.l&&$('mcd').checked){newDossier({lyc:p.l.id,objet:p.obj.replace(/^(demande de chiffrage|demande)\s*[–:-]\s*/i,''),ech:p.ech,demandeur:p.sig});ui.msg=''}
  else addTask(p.obj,'',p.chiff?'Chiffrage':'Divers',p.ech)})),
H('[data-a="seuils"]',()=>{const c=cfg();dlg(`<h2>Délais d’urgence</h2><div class="form2"><label>Orange après (jours)<input id="so" type="number" min="1" value="${c.seuils.o}"></label><label>Rouge après (jours)<input id="sr" type="number" min="1" value="${c.seuils.r}"></label></div>`,()=>{put('cfg',{...structuredClone(c),seuils:{o:+$('so').value||3,r:+$('sr').value||5}})})}),
H('[data-a="meszones"]',()=>{const mz=cfg().mesZones||[];dlg(`<h2>Mes zones</h2><div class="mut" style="margin-bottom:10px">Cochez les zones que vous gérez : l’application n’affichera que celles-ci (tâches, dossiers, planning). Rien de coché = toutes les zones.</div>${zones().map(z=>`<label style="display:flex;gap:10px;align-items:center;font-weight:500;margin:8px 0"><input type="checkbox" data-mzd="${z.id}" style="width:20px;min-height:20px" ${mz.includes(z.id)?'checked':''}>${esc(z.nom)}</label>`).join('')||'<div class="mut">Aucune zone pour l’instant.</div>'}<label style="margin-top:12px">Ajouter une zone (facultatif)<input id="mzn" placeholder="Ex. Ouest B (84)"></label>`,()=>{const sel=[...document.querySelectorAll('[data-mzd]')].filter(i=>i.checked).map(i=>i.dataset.mzd);const n=$('mzn').value.trim();if(n){const z={id:nid('z'),nom:n,ordre:zones().length+1};put('zones',z);sel.push(z.id)}const c=structuredClone(cfg());c.id='main';c.mesZones=sel;put('cfg',c);ui.zf=''})}),
H('[data-a="newzone"]',()=>dlg(`<h2>Nouvelle zone</h2><label>Nom<input id="z1" placeholder="Ex. Ouest B (84)"></label>`,()=>{const n=$('z1').value.trim();if(!n)return false;put('zones',{id:nid('z'),nom:n,ordre:zones().length+1})})),
H('[data-ez]',el=>{const z=mut('zones',el.dataset.ez);dlg(`<h2>Renommer la zone</h2><label>Nom<input id="z1" value="${esc(z.nom)}"></label>`,()=>{const n=$('z1').value.trim();if(!n)return false;z.nom=n;put('zones',z)})}),
H('[data-a="newlyc"]',()=>dlg(`<h2>Ajouter un lycée</h2><label>Nom<input id="ly1"></label><label>Ville<input id="ly2"></label><label>Zone<select id="ly3">${zoneOpts()}</select></label><label>Contact permanent<input id="ly4"></label>`,()=>{const n=$('ly1').value.trim();if(!n||!$('ly3').value)return false;put('lycees',{id:nid('l'),nom:n,ville:$('ly2').value.trim(),zone:$('ly3').value,contact:$('ly4').value.trim(),consignes:''})})),
H('[data-el]',el=>{const l=mut('lycees',el.dataset.el);dlg(`<h2>Fiche lycée</h2><label>Nom<input id="ly1" value="${esc(l.nom)}"></label><label>Ville<input id="ly2" value="${esc(l.ville)}"></label><label>Zone (déplacer sans perdre l’historique)<select id="ly3">${zoneOpts(l.zone)}</select></label><label>Contact permanent<input id="ly4" value="${esc(l.contact)}"></label><label>Consignes de sécurité<textarea id="ly5">${esc(l.consignes)}</textarea></label>`,
 ()=>{Object.assign(l,{nom:$('ly1').value.trim()||l.nom,ville:$('ly2').value.trim(),zone:$('ly3').value,contact:$('ly4').value.trim(),consignes:$('ly5').value.trim()});put('lycees',l)})}),
H('[data-lyc]',el=>{ui.lf=el.dataset.lyc;go('dossiers')}),
H('[data-dtab]',el=>{ui.dtab=el.dataset.dtab;render()}),H('[data-dtab0]',el=>{ui.dtab=el.dataset.dtab0}),
H('[data-a="clearlf"]',()=>{ui.lf='';render()}),
H('[data-a="newdos"]',()=>(newFiles=[],dlg(`<h2>Nouvelle demande</h2><label>Lycée / site<select id="nd1">${lycOpts(ui.lf)}<option value="__hz">+ Autre site / hors zone…</option></select></label><div id="ndhz" ${/<option/.test(lycOpts(ui.lf))?'hidden':''} style="border:2px dashed var(--line);border-radius:10px;padding:10px 12px;margin-top:8px"><div class="form2"><label>Nom du site<input id="nd8" placeholder="Ex. Lycée X, collège, bureau…"></label><label>Ville<input id="nd9"></label></div><label>Zone<input id="nd10" list="ndzl" value="Hors zone" placeholder="Ex. Hors zone, Ouest B (84)"></label><datalist id="ndzl">${zones().map(z=>`<option value="${esc(z.nom)}">`).join('')}</datalist><div class="mut">Tapez la zone de votre choix : si elle n’existe pas, elle est créée et ajoutée à vos zones.</div></div><label>Objet de la demande<input id="nd2"></label><div class="form2"><label>Demandeur<input id="nd3" placeholder="Nom, fonction"></label><label>Reçue le<input type="date" id="nd4" value="${iso(TODAY)}"></label><label>Échéance<input type="date" id="nd5"></label><label>Heures estimées<input id="nd6" inputmode="decimal"></label></div><label class="drop dropnew" style="display:block;cursor:pointer;margin-top:10px">Glissez ici les documents de la demande : PDF, rapport du bureau de contrôle, photos du client… ou cliquez<input type="file" multiple id="ndfile" style="display:none"></label><div class="mut" id="ndf"></div>`,
 ()=>{const o=$('nd2').value.trim();if(!o){$('nd2').focus();return false}let ly=$('nd1').value;if(!ly)return false;
 if(ly==='__hz'){const sn=$('nd8').value.trim(),zn=$('nd10').value.trim()||'Hors zone';if(!sn){$('nd8').focus();return false}ly=siteHorsZone(sn,$('nd9').value.trim(),zn)}
 const id=newDossier({lyc:ly,objet:o,demandeur:$('nd3').value.trim(),recu:$('nd4').value||iso(TODAY),ech:$('nd5').value,hEst:num($('nd6').value)});const fs=newFiles;newFiles=[];setTimeout(()=>{if(fs.length)ui.dt='docs';go('dossier-'+id);if(fs.length)uploadDocs(id,fs,null)})}))),
H('[data-a="newtech"]',()=>techDlg(null)),H('[data-a="newst"]',()=>techDlg(null,true)),
H('[data-tstep]',el=>{const[k,dl]=el.dataset.tstep.split('|'),i=document.querySelector(`[data-f="${k}"]`);if(!i)return;const cur=i.value.trim()===''?FTAUX.find(x=>x[0]===k)[2]:num(i.value);
 i.value=String(Math.max(0,Math.round((cur+ +dl)*10)/10)).replace('.',',');i.dispatchEvent(new Event('input',{bubbles:true}))}),
H('[data-pvrclear]',el=>{const k=el.dataset.pvrclear;editPVR(route().slice(4),p=>{delete p[k]});const c=document.querySelector(`canvas[data-pvrsig="${k}"]`);if(c)c.getContext('2d').clearRect(0,0,c.width,c.height)}),
H('[data-pvrpts]',()=>{const id=route().slice(4),L=pointsOf(id).filter(x=>x.statut!=='termine').map(x=>`${x.num}. ${x.titre}${x.ref?' ('+x.ref+')':''}`);const t=document.querySelector('[data-pvr="reserves"]');const cur=t?t.value.trim():'';const v=(cur?cur+'\n':'')+L.join('\n');editPVR(id,p=>{p.reserves=v;if(!p.decision)p.decision='avec'});render()}),
H('[data-pvrsign]',()=>{const id=route().slice(4),d0=get('dossiers',id),p=pvrOf(d0);const miss=[];if(!p.decision)miss.push('la décision');if(!(p.nomc||'').trim())miss.push('le nom du client');if(!p.sigc)miss.push('la signature du client');if(!p.sigs)miss.push('votre signature');
 if(p.decision==='avec'&&!(p.reserves||'').trim())miss.push('les réserves');
 if(miss.length){ui.msg='';dlg(`<h2>PV incomplet</h2><div>Il manque : ${miss.join(', ')}.</div>`,()=>{});return}
 const now=new Date(),q=`${iso(now)} ${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;let h=0;for(const c of (p.nomc||'')+q+id+(p.reserves||''))h=(h*31+c.charCodeAt(0))>>>0;const emp=h.toString(16).padStart(8,'0');
 editPVR(id,(x,d)=>{if(!x.date)x.date=iso(TODAY);x.signe=true;x.quand=q;x.empreinte=emp;if(x.decision!=='refus'){d.pv={nom:x.nomc,quand:q,empreinte:emp,par:'conducteur',decision:x.decision};if(d.etape<6)d.etape=6}});
 if(p.decision==='refus')addTask('Réception refusée – reprendre les travaux',id,'Intervention');else addTask(p.decision==='avec'?'Lever les réserves de réception':'PV de réception signé – clore le dossier',id,'Intervention');
 ui.msg='PV de réception signé et enregistré dans le dossier.';render()}),
H('[data-pvrundo]',()=>{const id=route().slice(4);dlg('<h2>Annuler la signature du PV ?</h2><div>Le PV redevient modifiable ; il faudra le signer à nouveau.</div>',()=>{editPVR(id,(x,d)=>{delete x.signe;delete x.quand;delete x.empreinte;if(d.pv&&d.pv.par==='conducteur')delete d.pv})})}),
H('[data-printpvr]',()=>window.print()),
H('[data-stsadd]',()=>{const d=mut('dossiers',route().slice(8));if(!d)return;d.fapv=d.fapv||{pv:0};d.fapv.sts=[...(d.fapv.sts||[]),{tech:'',presta:'',mt:0,coef:1}];put('dossiers',d);render()}),
H('[data-stsdel]',el=>{const d=mut('dossiers',route().slice(8));if(!d||!d.fapv||!d.fapv.sts)return;d.fapv.sts.splice(+el.dataset.stsdel,1);put('dossiers',d);render()}),H('[data-et]',el=>techDlg(el.dataset.et)),
H('[data-a="visite"]',()=>{const id=route().slice(8);dlg(`<h2>Rapport de visite</h2><label>Constats et travaux à prévoir<textarea id="rv"></textarea></label>`,()=>{const v=$('rv').value.trim();if(!v)return false;const d=mut('dossiers',id);d.visite=v;put('dossiers',d)})}),
H('[data-a="deldos"]',()=>{const id=route().slice(8);dlg(`<h2>Supprimer ce dossier ?</h2><div>Ses tâches et ses interventions planifiées seront aussi supprimées.</div>`,()=>{all('taches').filter(t=>t.doss===id).forEach(t=>del('taches',t.id));all('affect').filter(a=>a.doss===id).forEach(a=>del('affect',a.id));del('dossiers',id);setTimeout(()=>go('dossiers'))})}),
H('[data-backto]',el=>{const i=+el.dataset.backto,id=route().slice(8),d0=get('dossiers',id);dlg(`<h2>Revenir à l’étape « ${STEPS[i]} » ?</h2><div>Le dossier repasse de « ${STEPS[d0.etape]} » à « ${STEPS[i]} ». Les informations déjà saisies (devis, FAPV, planning, points) sont conservées.</div>`,()=>{const d=mut('dossiers',id);d.etape=i;if(i<2){all('taches').filter(t=>t.doss===id&&!t.done&&t.titre==='Devis à relancer').forEach(t=>del('taches',t.id));delete d.devisEnv}put('dossiers',d)},'Revenir')}),
H('[data-a="att"]',()=>{const id=route().slice(8),y=TODAY.getFullYear(),m=TODAY.getMonth();const def=m>=8?`${y+1}-01-15`:iso(addD(TODAY,30));
 dlg(`<h2>Devis en attente</h2><div class="mut" style="margin-bottom:6px">Le devis quitte « Devis envoyés » pour l’onglet « En attente ». La relance habituelle est remplacée par une relance à la date choisie.</div>
 <label style="display:flex;gap:10px;align-items:center;font-weight:500;min-height:40px"><input type="radio" name="att" value="budget" checked style="width:20px;min-height:20px">En attente de budget (année prochaine)</label>
 <label style="display:flex;gap:10px;align-items:center;font-weight:500;min-height:40px"><input type="radio" name="att" value="sans" style="width:20px;min-height:20px">Sans retour (relancé, pas de réponse)</label>
 <label>Commentaire (facultatif)<input id="at1" placeholder="Ex. la Région attend le budget 2027"></label><label>Relancer le<input type="date" id="at2" value="${def}"></label>`,()=>{
  const d=mut('dossiers',id),r=$('at2').value;d.attente={type:document.querySelector('input[name=att]:checked').value,quand:iso(TODAY),motif:$('at1').value.trim(),relance:r};
  all('taches').filter(t=>t.doss===id&&!t.done&&/^devis à relancer$/i.test(t.titre)).forEach(t=>del('taches',t.id));
  if(r)put('taches',{id:nid('k'),titre:'Devis à relancer',doss:id,type:'Devis',cree:r,des:r,ech:'',done:false});put('dossiers',d);ui.dtab='attente'})}),
H('[data-a="unatt"]',()=>{const d=mut('dossiers',route().slice(8));delete d.attente;put('dossiers',d);ui.dtab='envoye';render()}),
H('[data-a="refus"]',()=>{const id=route().slice(8);dlg(`<h2>Devis refusé</h2><div class="mut">Le dossier passe dans l’onglet « Refusés » et la relance est supprimée.</div><label>Motif (facultatif)<input id="rf1" placeholder="Ex. trop cher, travaux reportés, autre entreprise…"></label>`,()=>{const d=mut('dossiers',id);d.refus={quand:iso(TODAY),motif:$('rf1').value.trim()};delete d.attente;all('taches').filter(t=>t.doss===id&&!t.done&&/^devis à (relancer|faire)$/i.test(t.titre)).forEach(t=>del('taches',t.id));put('dossiers',d);ui.dtab='refus'});setTimeout(()=>{const i=$('rf1');if(i)i.focus()},50)}),
H('[data-a="unrefus"]',()=>{const d=mut('dossiers',route().slice(8));delete d.refus;if(d.etape===2&&d.devisEnv){const r=relanceDate(d.devisEnv);put('taches',{id:nid('k'),titre:'Devis à relancer',doss:d.id,type:'Devis',cree:r,des:r,ech:'',done:false})}put('dossiers',d);ui.dtab='envoye';render()}),
H('[data-offoui]',el=>{const o=OFFRES.find(x=>x.k===el.dataset.offoui);dlg(`<h2>Importer : ${esc(o.titre)} ?</h2><div>Ils seront créés dans <b>ce compte</b>, ${o.etape===2?'à l’étape « Devis envoyé », avec leur relance':o.etape>=3?'à l’étape « À programmer » (devis accepté) : ils apparaîtront dans le Planning':'à l’étape « Visite faite », avec la tâche « Devis à faire »'}. Les lycées manquants seront ajoutés.</div>`,()=>importOffre(o.k))}),
H('[data-offnon]',el=>{offreFlag(el.dataset.offnon);render()}),
H('[data-a="collegues"]',()=>collDlg()),
H('[data-voir]',el=>{const [o,...n]=el.dataset.voir.split('|');$('dlg').close();voirCollegue(o,n.join('|'))}),
H('[data-a="moiplan"]',()=>{ui.voir=null;OTH={owner:null,nom:'',maps:null,err:''};render()}),
H('[data-shme]',async()=>{const n=$('shme').value.trim();if(!n){$('shme').focus();return}const c=get('cfg','main')?mut('cfg','main'):{...cfg()};c.monPrenom=n;put('cfg',c);collDlg()}),
H('[data-shadd]',async()=>{const m=$('sh1').value.trim().toLowerCase(),n=$('sh2').value.trim(),me=PSH().moi(),moi=cfg().monPrenom;
 if(!moi){$('shmsg').textContent='Enregistrez d’abord votre prénom (en haut).';$('shme').focus();return}
 if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m)){$('shmsg').textContent='E-mail invalide.';$('sh1').focus();return}if(me.email&&m===me.email.toLowerCase()){$('shmsg').textContent='C’est votre propre e-mail.';return}
 $('shmsg').textContent='Enregistrement…';try{await PSH().ajouter(m,moi);const c=get('cfg','main')?mut('cfg','main'):{...cfg()};c.partNoms={...(c.partNoms||{}),[m]:n||m};put('cfg',c);collDlg()}catch(e){$('shmsg').textContent=shErr(e)}}),
H('[data-shdel]',async el=>{try{await PSH().retirer(el.dataset.shdel);collDlg()}catch(e){alert(shErr(e))}}),
H('[data-a="next"]',()=>{const d=mut('dossiers',route().slice(8));d.etape++;const T=(...a)=>addTask(...a);
 if(d.etape===1){ui.msg='Visite faite : tâche « Devis à faire » créée.';if(!all('taches').some(t=>t.doss===d.id&&!t.done&&t.titre==='Devis à faire'))T('Devis à faire',d.id,'Devis')}
 if(d.etape===2){devisEnvoye(d,true);ui.msg='Devis envoyé : la relance apparaîtra dans vos tâches le '+dfr(relanceDate(d.devisEnv))}
 if(d.etape===3){delete d.attente;all('taches').filter(t=>t.doss===d.id&&!t.done&&t.titre==='Devis à relancer').forEach(t=>del('taches',t.id));if(!(d.panier||[]).length)d.panier=[{art:'Matériel selon devis (lignes Batiprix)',ref:'—',qte:1,four:'REXEL',st:'afaire'}];if(!d.hEst&&d.fapv)d.hEst=(d.fapv.hc||0)+(d.fapv.hch||0);ui.msg='Devis accepté : panier rempli, le technicien voit le dossier.';T('Commande à passer',d.id,'Commande')}
 if(d.etape===4){ui.msg='À programmer : l’intervention apparaît dans le planning.'}
 if(d.etape===6){ui.msg='Terminée : tâche « PV à récupérer » créée.';T('PV à récupérer',d.id,'Intervention')}
 if(d.etape===7){ui.msg='PV signé : dossier clos.';all('taches').filter(t=>t.doss===d.id&&!t.done).forEach(t=>put('taches',{...structuredClone(t),done:true}))}
 put('dossiers',d);render()}),
H('[data-a="printdos"]',()=>go('imprimer-'+route().slice(8))),
H('[data-cyc]',el=>{const[id,i]=el.dataset.cyc.split(':');const d0=get('dossiers',id),p0=d0&&d0.panier[+i];if(!p0)return;
 dlg(`<h2>Statut de la commande</h2><div class="mut" style="margin-bottom:8px">${esc(p0.art)}${p0.four?' · '+esc(p0.four):''}</div>${Object.entries(STC).map(([k,v])=>`<label style="display:flex;gap:10px;align-items:center;font-weight:500;min-height:40px"><input type="radio" name="cst" value="${k}" ${p0.st===k?'checked':''} style="width:20px;min-height:20px">${v}</label>`).join('')}<label id="cstr" style="${p0.st==='partiel'?'':'display:none'}">Ce qui reste à commander<textarea id="cstx" placeholder="Ex. 2 blocs BAES, 50 m de câble 3G2,5, coffret…">${esc(p0.reste||'')}</textarea></label>`,
 ()=>{const st=(document.querySelector('input[name=cst]:checked')||{}).value||p0.st,r=$('cstx').value.trim();if(st==='partiel'&&!r){$('cstx').focus();return false}
  const d=mut('dossiers',id),p=d.panier[+i];p.st=st;if(st==='partiel')p.reste=r;else delete p.reste;put('dossiers',d);cmdMaj(d)});
 document.querySelectorAll('input[name=cst]').forEach(x=>x.onchange=()=>{const on=document.querySelector('input[name=cst]:checked').value==='partiel';$('cstr').style.display=on?'':'none';if(on)$('cstx').focus()})}),
H('[data-allcmd]',el=>{const d=mut('dossiers',el.dataset.allcmd);d.panier.forEach(p=>{if(cmdPend(p)){p.st='commande';delete p.reste}});put('dossiers',d);cmdTask(d.id,true);render()}),
H('[data-cgnew]',el=>{const[tid,d]=el.dataset.cgnew.split('|');cgDlg(null,tid,d)}),
H('[data-cgar]',el=>{const c=mut('conges',el.dataset.cgar);if(!c)return;all('conges').filter(x=>x.tech===c.tech&&cgMal(x)&&!x.arret).forEach(x=>{const y=mut('conges',x.id);y.arret=true;put('conges',y)});ui.msg='Arrêt de travail reçu.';render()}),
H('[data-cgdel]',el=>{del('conges',el.dataset.cgdel);$('dlg').close();ui.msg='Congé supprimé.';render()}),
H('[data-cged]',el=>{const c=get('conges',el.dataset.cged);if(c)cgDlg(c,c.tech,c.date)}),
H('[data-cg]',el=>{const c=mut('conges',el.dataset.cg);c.statut='ok';put('conges',c);all('affect').filter(a=>a.tech===c.tech&&a.date===c.date).forEach(a=>del('affect',a.id));ui.msg='Congé validé : la journée est bloquée.';render()}),
H('[data-cgx]',el=>{del('conges',el.dataset.cgx);ui.msg='Congé refusé.';render()}),
H('[data-edaff]',el=>{const a=get('affect',el.dataset.edaff);if(!a)return;const x=get('dossiers',a.doss),t=tech(a.tech);
 dlg(`<h2>Modifier les heures</h2><div class="mut">${x?esc(lyc(x.lyc).nom)+' · '+esc(x.objet):''}<br>${t?esc(t.nom)+' · ':''}${dfr(a.date)}</div><label>Heures ce jour-là<input id="edh" inputmode="decimal" value="${fr(a.h,1)}"></label><div class="mut">Mettez 0 pour retirer l’intervention de ce jour.</div>`,
 ()=>{const h=num($('edh').value);if(!(h>=0)||h>24){$('edh').focus();return false}if(!h){del('affect',a.id);return}const y=mut('affect',a.id);y.h=h;put('affect',y)});setTimeout(()=>{const i=$('edh');if(i){i.focus();i.select()}},50)}),
H('[data-edhest]',el=>{const d=get('dossiers',el.dataset.edhest);if(!d)return;const fp=d.fapv?(d.fapv.hc||0)+(d.fapv.hch||0):0;
 dlg(`<h2>Heures prévues du chantier</h2><div class="mut">${esc(lyc(d.lyc).nom)} · ${esc(d.objet)}</div><label>Heures prévues au total<input id="edh" inputmode="decimal" value="${hEst(d)?fr(hEst(d),1):''}" placeholder="${fp?fr(fp)+' (FAPV)':''}"></label><div class="mut">Déjà planifié : ${fr(hPlan(d.id),1)} h.${fp?' Laissez vide pour reprendre les heures de la FAPV ('+fr(fp)+' h).':''}</div>`,
 ()=>{const v=$('edh').value.trim(),h=v?num(v):0;if(v&&!(h>=0)){$('edh').focus();return false}const y=mut('dossiers',d.id);y.hEst=h;put('dossiers',y)});setTimeout(()=>{const i=$('edh');if(i){i.focus();i.select()}},50)}),
H('[data-unplan]',el=>{del('affect',el.dataset.unplan);render()}),
H('[data-pick]',el=>{ui.sel=ui.sel===el.dataset.pick?null:el.dataset.pick;render()}),
H('[data-cell]',el=>{if(ui.sel)place(ui.sel,...el.dataset.cell.split('|'))}),
H('[data-open]',el=>{ui.cur=el.dataset.open;ui.tv=el.dataset.v;render()}),
H('[data-start]',el=>{const d=mut('dossiers',el.dataset.start);d.etape=5;put('dossiers',d);ui.msg='Intervention démarrée.';render()}),
H('[data-trok]',el=>{editC(el.dataset.trok,c=>{const t={...(c.trav||{}),etat:'ok',valPar:quiSuis(),valQuand:nowTxt()};delete t.motif;c.trav=t});render()}),
H('[data-trres]',el=>{const id=el.dataset.trres;dlg(`<h2>Mettre une réserve</h2><div class="mut">La tâche repasse « à faire » chez le technicien, avec votre motif. Il devra refaire une photo.</div><label>Motif<textarea id="trm" placeholder="Ex. Repérage manquant, cache non reposé…"></textarea></label>`,()=>{const m=$('trm').value.trim();if(!m){$('trm').focus();return false}editC(id,c=>{c.trav={...(c.trav||{}),etat:'reserve',motif:m,resPar:quiSuis(),resQuand:nowTxt()}})})}),
H('[data-trundo]',el=>{editC(el.dataset.trundo,c=>{const t={...(c.trav||{})};t.etat=t.photos&&t.photos.length?'fait':'';delete t.valPar;delete t.valQuand;delete t.motif;if(!t.etat)delete t.etat;c.trav=t});render()}),
H('[data-a="notifon"]',()=>{if(!('Notification' in window))return;Notification.requestPermission().then(p=>{if(p==='granted'){const o={body:'Vous serez prévenu quand un technicien coche une tâche avec photo.',icon:'logo.png'};(swReg?swReg.showNotification('Notifications activées',o):Promise.reject()).catch(()=>{try{new Notification('Notifications activées',o)}catch(e){}})}render()})}),
H('[data-toastgo]',el=>{const t=$('toast');if(t)t.className='';const id=el.dataset.toastgo;if(cdtMob())ui.mdt={id,t:'faites'};else ui.dt='trav';location.hash='dossier-'+id;render()}),
H('[data-toastx]',()=>{const t=$('toast');if(t)t.className=''}),
H('[data-hbadd]',el=>hbDlg(el.dataset.hbadd)),
H('[data-hbed]',el=>{const[d,i]=el.dataset.hbed.split('|');hbDlg(d,i)}),
H('[data-hbdel]',el=>{const[did,i]=el.dataset.hbdel.split('|');const d=mut('dossiers',did);d.hb=(d.hb||[]).filter(y=>y.id!==i);put('dossiers',d);$('dlg').close();render()}),
H('[data-sm]',el=>{ui.sm=el.dataset.sm;render()}),
H('[data-sy]',el=>{ui.sy=el.dataset.sy;render()}),
H('[data-mdt]',el=>{const [id,t]=el.dataset.mdt.split('|');ui.mdt={id,t};render()}),
H('[data-tv]',el=>{ui.tv=el.dataset.tv;render()}),
H('[data-a="heures"]',()=>{const t=curTech(),td=iso(TODAY);put('heures',{id:t+'_'+td,tech:t,date:td,h:num($('hj').value)});ui.msg='Heures enregistrées.';ui.tv='jour';render()}),
H('[data-a="conge"]',()=>{const t=curTech();let d=pd($('cg1').value),f=pd($('cg2').value),n=0;while(d<=f&&n<40){if(d.getDay()%6)put('conges',{id:t+'_'+iso(d),tech:t,date:iso(d),statut:'att',type:$('cgt').value});d=addD(d,1);n++}
 addTask(`Congé à valider – ${tech(t).nom} (${$('cgt').value}, ${dcourt($('cg1').value)} → ${dcourt($('cg2').value)})`,'','Planning');ui.msg='Demande envoyée au conducteur de travaux.';ui.tv='jour';render()}),
H('[data-a="sigclear"]',()=>initSig()),
H('[data-a="sign"]',()=>{const n=$('signom').value.trim();if(!n||!sigDrawn){$('signom').focus();return}const d=mut('dossiers',ui.cur),now=new Date();
 const q=`${iso(now)} ${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;let h=0;for(const c of n+q+d.id)h=(h*31+c.charCodeAt(0))>>>0;
 d.pv={nom:n,quand:q,empreinte:h.toString(16).padStart(8,'0')};if(d.etape<6)d.etape=6;put('dossiers',d);addTask('PV signé reçu – clore le dossier',d.id,'Intervention');ui.msg='PV signé et envoyé au bureau.';sigBusy=false;render()})];
document.addEventListener('click',e=>{for(const[s,fn]of ACT){const el=e.target.closest(s);if(el){if(el.closest('[data-cell]')&&s!=='[data-cell]')e.stopPropagation();fn(el,e);return}}});
const curTech=()=>me&&me.role==='tech'?me.tech:(ui.phoneTech||(techs()[0]||{}).id);
function techDlg(id,st){const t=id?mut('techs',id):{id:nid('t'),nom:'',tel:'',cap:CAP0,zone:'',zones:[],actif:true,...(st?{st:true}:{})};const S=!!t.st;
 dlg(`<h2>${id?'Modifier':'Ajouter'} ${S?'un sous-traitant':'un technicien'}</h2><label>${S?'Entreprise':'Nom'}<input id="te1" value="${esc(t.nom)}" placeholder="${S?'Nom de l’entreprise':'Prénom Nom'}"></label>
 ${S?`<div class="form2"><label>Spécialité<input id="te6" value="${esc(t.metier||'')}" placeholder="Ex. SSI, courants faibles, nacelle…"></label><label>Contact<input id="te7" value="${esc(t.contact||'')}" placeholder="Prénom Nom"></label><label>E-mail<input id="te8" type="email" value="${esc(t.mail||'')}"></label><label>Téléphone<input id="te2" value="${esc(t.tel)}" inputmode="tel"></label></div><label>Heures / semaine au planning<input id="te3" value="${t.cap||CAP0}" inputmode="decimal"></label>`
 :`<div class="form2"><label>Téléphone<input id="te2" value="${esc(t.tel)}" inputmode="tel"></label><label>Heures / semaine<input id="te3" value="${t.cap||CAP0}" inputmode="decimal"></label></div><div class="form2"><label>Dont le vendredi (h)<input id="te8" value="${frh(capVen(t))}" inputmode="decimal"></label><div class="mut" style="align-self:end;padding-bottom:10px">Lundi → jeudi : le reste ÷ 4 (35 h → 7,5 h/jour)</div></div>`}
 <fieldset style="border:0;padding:0;margin:0"><legend style="font-size:13px;font-weight:600;margin-bottom:4px">Zones (plusieurs possibles)</legend><div class="row" style="gap:6px 16px;flex-wrap:wrap">${zones().map(z=>`<label style="display:flex;gap:8px;align-items:center;font-weight:500;min-height:40px"><input type="checkbox" data-tez="${z.id}" style="width:20px;min-height:20px" ${tZones(t).includes(z.id)?"checked":""}>${esc(z.nom)}</label>`).join("")||'<span class="mut">Aucune zone créée.</span>'}</div></fieldset>${id?`<label style="display:flex;gap:8px;align-items:center;font-weight:500"><input type="checkbox" id="te5" style="width:20px;min-height:20px" ${t.actif!==false?'checked':''}>Actif (apparaît au planning)</label><button class="btn sm gh" data-deltech="${id}" style="color:var(--r);margin-top:12px">Supprimer ${S?'ce sous-traitant':'ce technicien'}</button>`:''}`,
 ()=>{const n=$('te1').value.trim();if(!n){$('te1').focus();return false}Object.assign(t,{nom:n,tel:$('te2').value.trim(),cap:num($('te3').value)||CAP0,...($('te8')?{ven:Math.max(0,num($('te8').value))}:{}),zones:[...document.querySelectorAll('[data-tez]:checked')].map(x=>x.dataset.tez),zone:(document.querySelector('[data-tez]:checked')||{dataset:{}}).dataset.tez||'',actif:id?$('te5').checked:true});
  if(S)Object.assign(t,{metier:$('te6').value.trim(),contact:$('te7').value.trim(),mail:$('te8').value.trim()});put('techs',t)})}
function place(did,tid,date){const t=tech(tid),d=get('dossiers',did);if(!t||!d)return;const L=dayLoad(t,date);
 if(L.cg){ui.msg=`⚠ ${t.nom} est en congé ce jour-là.`;render();return}
 const free=Math.max(0,L.cap-L.h),rest=hEst(d)?Math.max(0,hEst(d)-hPlan(did)):L.cap;
 const h=free>0?Math.min(free,rest||free):Math.min(4,rest||4);
 put('affect',{id:nid('a'),tech:tid,date,doss:did,h,lib:lyc(d.lyc).nom+' · '+(d.objet||'')});
 if(!d.tech||d.etape===3){const x=mut('dossiers',did);if(!x.tech)x.tech=tid;if(x.etape===3)x.etape=4;put('dossiers',x)}
 ui.msg=free<=0?`⚠ ${t.nom} est déjà plein le ${dfr(date)} : ${fr(h,1)} h ajoutées en dépassement.`:`${fr(h,1)} h posées pour ${t.nom}, ${dfr(date)}`;
 if(hEst(d)&&hPlan(did)>=hEst(d))ui.sel=null;render()}
document.addEventListener('dragstart',e=>{const el=e.target.closest('[data-pick]');if(el)e.dataTransfer.setData('text/plain',el.dataset.pick)});
document.addEventListener('dragover',e=>{if(e.target.closest('[data-cell],.dropdocs,.dropnew,.dropbcc,.dropbcf,.dropsts')){e.preventDefault();const z=e.target.closest('.dropdocs,.dropnew,.dropbcc,.dropbcf,.dropsts');if(z)z.classList.add('over')}});
document.addEventListener('dragleave',e=>{const z=e.target.closest&&e.target.closest('.dropdocs,.dropnew,.dropbcc,.dropbcf,.dropsts');if(z)z.classList.remove('over')});
document.addEventListener('drop',e=>{const zs=e.target.closest('.dropsts');if(zs&&e.dataTransfer.files.length){e.preventDefault();zs.classList.remove('over');uploadDocs(route().slice(8),e.dataTransfer.files,$('stsmsg'),'Devis sous-traitant');return}
 const zb=e.target.closest('.dropbcc,.dropbcf');if(zb&&e.dataTransfer.files.length){e.preventDefault();zb.classList.remove('over');if(zb.classList.contains('dropbcc'))bcClient(e.dataTransfer.files[0]);else uploadDocs(route().slice(8),e.dataTransfer.files,$('bcmsg'),'Bon de commande fournisseur');return}
 const z=e.target.closest('.dropdocs');if(z&&e.dataTransfer.files.length){e.preventDefault();z.classList.remove('over');uploadDocs(ui.curDos,e.dataTransfer.files,$('updmsg'));return}
 const zn=e.target.closest('.dropnew');if(zn&&e.dataTransfer.files.length){e.preventDefault();zn.classList.remove('over');newFiles=[...newFiles,...e.dataTransfer.files];$('ndf').textContent=newFiles.map(f=>f.name).join(', ');return}
 const c=e.target.closest('[data-cell]');if(!c)return;e.preventDefault();const id=e.dataTransfer.getData('text/plain');if(id)place(id,...c.dataset.cell.split('|'))});
document.addEventListener('input',e=>{const el=e.target;
 if(el.id==='lsearch'){ui.ls=el.value;const p=el.selectionStart;render();const n=$('lsearch');n.focus();n.setSelectionRange(p,p)}
 else if(el.dataset.f){const d=mut('dossiers',route().slice(8));const g=k=>num(document.querySelector(`[data-f="${k}"]`).value);
  const tx={};FTED.forEach(k=>{const i=document.querySelector(`[data-f="${k}"]`);const v=i?i.value.trim():'';if(v!=='')tx[k]=num(v)});
  FAUTRES.forEach(([k])=>{const v=g(k);if(v)tx[k]=v});
  const sts=d.fapv&&d.fapv.sts&&d.fapv.sts.length?{sts:d.fapv.sts}:{};
  d.fapv=g('pv')||sts.sts?{pv:g('pv'),fo:g('fo'),hc:g('hc'),hch:g('hch'),pan:g('pan'),...tx,...sts}:null;$('verd').innerHTML=verdHtml(fapv(d.fapv));put('dossiers',d,800)}
 else if(el.dataset.sts){const[i,k]=el.dataset.sts.split('|'),d=mut('dossiers',route().slice(8));if(!d||!d.fapv||!d.fapv.sts||!d.fapv.sts[i])return;
  d.fapv.sts[i][k]=k==='mt'||k==='coef'?(el.value.trim()===''&&k==='coef'?1:num(el.value)):el.value;
  const f=fapv(d.fapv);$('verd').innerHTML=verdHtml(f);const T=$('ststot');if(T)T.textContent=eur((d.fapv.sts||[]).reduce((a,x)=>a+(x.mt||0)*(x.coef||1),0));put('dossiers',d,800)}
 else if(el.dataset.pvr&&route().startsWith('pvr-')){const k=el.dataset.pvr;if(el.type==='radio'&&!el.checked)return;editPVR(route().slice(4),p=>{p[k]=el.value},el.type==='radio'?0:800)}
 else if(el.dataset.g){const d=mut('dossiers',route().slice(8));d[el.dataset.g]=el.dataset.g==='hEst'?num(el.value):el.value;put('dossiers',d,800)}
 else if(el.dataset.pf2&&el.tagName!=='SELECT'&&el.type!=='date'){const k=el.dataset.pf2;editPt(x=>{x[k]=el.value})}
 else if(el.dataset.trcom){const v=el.value;editC(el.dataset.trcom,c=>{c.trav={...(c.trav||{}),com:v}},800);later=true}
 else if(el.dataset.ctxt){const v=el.value;editC(el.dataset.ctxt,c=>{c.txt=v},800);later=true}
 else if(el.dataset.clieu){const v=el.value;editC(el.dataset.clieu,c=>{c.lieu=v},800);later=true}
 else if(el.dataset.rv){const k=el.dataset.rv,v=el.value;editRV(rv=>{rv[k]=v},800);later=true}
 else if(el.id==='msearch'){ui.ms=el.value;const p=el.selectionStart;render();const n=$('msearch');n.focus();n.setSelectionRange(p,p)}
 else if(el.dataset.g2){const d=mut('dossiers',ui.cur);d[el.dataset.g2]=el.value;put('dossiers',d,800)}});
document.addEventListener('submit',e=>e.preventDefault());
document.addEventListener('change',e=>{const el=e.target;
 if(el.dataset.done){const t=mut('taches',el.dataset.done);t.done=el.checked;put('taches',t);render()}
 else if(el.dataset.mz){const c=structuredClone(cfg());const s=new Set(c.mesZones||[]);el.checked?s.add(el.dataset.mz):s.delete(el.dataset.mz);c.mesZones=[...s];put('cfg',c);ui.zf='';render()}
 else if(el.dataset.pf2){const k=el.dataset.pf2,v=k==='prio'?+el.value:el.value;const lab={prio:'Priorité',cat:'Catégorie',tech:'Assigné à',ech:'Échéance'}[k];editPt(x=>{x[k]=v},lab+' : '+(k==='tech'?((tech(v)||{}).nom||'—'):k==='prio'?PRIO[v]:k==='ech'?dcourt(v):v));repaintPoint()}
 else if(el.dataset.ck){editPt(x=>{x.check[+el.dataset.ck].ok=el.checked})}
 else if(el.dataset.pphoto!==undefined&&el.files.length){const fs=[...el.files],id=ui.pt;$('upmsg').textContent='Envoi de '+fs.length+' photo(s)…';photoFiles(fs).then(ph=>{if(ui.pt!==id)return;editPt(x=>{x.photos=[...(x.photos||[]),...ph]},ph.length+' photo(s) ajoutée(s)');repaintPoint()}).catch(e=>{const m=$('upmsg');if(m)m.textContent='Échec : '+(e&&e.message||e)})}
 else if(el.dataset.updocs!==undefined&&el.files.length){uploadDocs(ui.curDos,el.files,$('updmsg'));el.value=''}
 else if(el.dataset.doctype){const x=mut('docs',el.dataset.doctype);x.type=el.value;put('docs',x)}
 else if(el.id==='ndfile'&&el.files.length){newFiles=[...newFiles,...el.files];$('ndf').textContent=newFiles.map(f=>f.name).join(', ')}
 else if(el.dataset.cnew&&el.files&&el.files.length){addCPhotos([...el.files],null,ui.curDos);el.value=''}
 else if(el.dataset.trfait&&el.files.length){trFait(el.dataset.trfait,[...el.files].slice(0,1));el.value=''}
 else if(el.dataset.cphoto&&el.files.length){addCPhotos([...el.files],el.dataset.cphoto,ui.curDos);el.value=''}
 else if(el.id==='nd1'){$('ndhz').hidden=el.value!=='__hz';if(el.value==='__hz')$('nd8').focus()}
 else if(el.id==='gtech'){ui.gt=el.value;render()}
 else if(el.id==='techsel'){const d=mut('dossiers',route().slice(8));d.tech=el.value;put('dossiers',d);render()}
 else if(el.id==='techpick'){ui.phoneTech=el.value;ui.tv='jour';ui.cur=null;render()}
 else if(el.dataset.ac){const d=mut('dossiers',ui.cur);if(!(d.autoc||[]).length)d.autoc=AUTOC.map(()=>false);d.autoc[+el.dataset.ac]=el.checked;put('dossiers',d)}
 else if(el.id==='stsfile'&&el.files.length){uploadDocs(route().slice(8),el.files,$('stsmsg'),'Devis sous-traitant');el.value=''}
 else if(el.id==='bcffile'&&el.files.length){uploadDocs(route().slice(8),el.files,$('bcmsg'),'Bon de commande fournisseur');el.value=''}
 else if(el.id==='bcfile'&&el.files[0]){bcClient(el.files[0]);el.value=''}});
function bcClient(f){{const id=route().slice(8),d0=get('dossiers',id);uploadDocs(id,[f],$('bcmsg'),'Bon de commande client');
  dlg(`<h2>Bon de commande client</h2><div class="mut">Fichier : ${esc(f.name)}</div><label>N° de BC<input id="bc1"></label><label>Montant HT (€)<input id="bc2" inputmode="decimal" value="${d0.fapv?d0.fapv.pv:''}"></label>`,()=>{const m=num($('bc2').value);if(!$('bc1').value.trim()||!m)return false;const d=mut('dossiers',id);d.bc={num:$('bc1').value.trim(),montant:m};put('dossiers',d);if(d.fapv&&Math.abs(m-d.fapv.pv)>0.5)ui.msg='Attention : le montant du BC diffère du devis.'})}}

/* ================= signature ================= */
let newFiles=[];let sigDrawn=false,sigBusy=false;
function initSig(){const c=$('sig');if(!c)return;sigDrawn=false;const r=c.getBoundingClientRect(),k=window.devicePixelRatio||1;c.width=r.width*k;c.height=r.height*k;const x=c.getContext('2d');x.scale(k,k);x.lineWidth=2.2;x.lineCap='round';x.strokeStyle='#1d1d1b';
 let on=false;const P=e=>{const b=c.getBoundingClientRect();return[e.clientX-b.left,e.clientY-b.top]};
 c.onpointerdown=e=>{on=true;sigBusy=true;c.setPointerCapture(e.pointerId);x.beginPath();x.moveTo(...P(e))};
 c.onpointermove=e=>{if(!on)return;x.lineTo(...P(e));x.stroke();sigDrawn=true};c.onpointerup=()=>on=false}

render();initStore();
}
/* infobulle des graphiques */
(function(){let tip=null;document.addEventListener('mousemove',e=>{const el=e.target.closest&&e.target.closest('[data-tip]');if(!tip){tip=document.createElement('div');tip.id='vtip';document.body.appendChild(tip)}
 if(!el){tip.style.opacity=0;return}tip.textContent=el.getAttribute('data-tip');tip.style.opacity=1;const x=Math.min(e.clientX+14,innerWidth-tip.offsetWidth-8),y=Math.min(e.clientY+14,innerHeight-tip.offsetHeight-8);tip.style.left=x+'px';tip.style.top=y+'px'})})();
