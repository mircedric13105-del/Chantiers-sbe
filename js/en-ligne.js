/* Liaison avec Supabase : connexion, données partagées PC / téléphones, photos et documents.
   Fournit à l'application la même interface que le stockage de la version Claude :
   window.claude.use('db') et window.claude.use('assets'). */
(function(){
 const C=window.SBE_CONFIG||{};
 const startApp=()=>{const s=document.createElement('script');s.src='js/app.js?v='+(window.SBE_V||'');document.body.appendChild(s)};
 if(!C.url||!C.key||!window.supabase){startApp();return}
 window.SBE_ONLINE=true;
 const sb=window.supabase.createClient(C.url,C.key,{auth:{persistSession:true,autoRefreshToken:true}});
 const BUCKET='fichiers';
 const ck=r=>{if(r&&r.error)throw r.error;return r};

 /* ---- données ---- */
 const maps={},subs={};let chan=null,joined=false,uid=null,email='';
 const emit=c=>{const docs=[...maps[c].entries()].map(([id,v])=>({id,data:()=>v}));(subs[c]||[]).forEach(s=>s.cb({docs}))};
 async function load(c){const m=new Map();for(let i=0;;i+=1000){let qq=sb.from('docs').select('id,data').eq('coll',c);if(uid)qq=qq.eq('owner',uid);const r=ck(await qq.range(i,i+999));r.data.forEach(x=>m.set(x.id,x.data));if(r.data.length<1000)break}maps[c]=m;emit(c)}
 const reloadAll=()=>Object.keys(subs).forEach(c=>load(c).catch(e=>subs[c].forEach(s=>s.err&&s.err(e))));
 function ensureChan(){if(chan)return;
  chan=sb.channel('docs-sbe').on('postgres_changes',{event:'*',schema:'public',table:'docs'},p=>{
   const row=p.eventType==='DELETE'?p.old:p.new,c=row&&row.coll;if(!c||!maps[c])return;
   if(row.owner&&uid&&row.owner!==uid)return; /* données d'un autre compte */
   if(p.eventType==='DELETE')maps[c].delete(row.id);else maps[c].set(row.id,row.data);emit(c)})
  .subscribe(st=>{if(st==='SUBSCRIBED'){if(joined)reloadAll();joined=true}});
  /* téléphone mis en veille : on recharge au retour pour ne rien rater */
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')reloadAll()});
 }
 const split=k=>{const i=k.indexOf('/');return [k.slice(0,i),k.slice(i+1)]};
 const db={
  collection:c=>({onSnapshot(cb,err){(subs[c]=subs[c]||[]).push({cb,err});maps[c]=maps[c]||new Map();ensureChan();load(c).catch(e=>err&&err(e));return()=>{subs[c]=subs[c].filter(s=>s.cb!==cb)}}}),
  doc:k=>{const[c,id]=split(k);return{
   set:async data=>{ck(await sb.from('docs').upsert({coll:c,id,data,updated_at:new Date().toISOString()}))},
   delete:async()=>{let qq=sb.from('docs').delete().eq('coll',c).eq('id',id);if(uid)qq=qq.eq('owner',uid);ck(await qq)}}},
  /* plannings partagés entre conducteurs (lecture seule) */
  partage:{
   moi:()=>({uid,email}),
   mesPartages:async()=>ck(await sb.from('partages').select('email,nom').eq('owner',uid)).data||[],
   ajouter:async(mail,nom)=>{ck(await sb.from('partages').upsert({owner:uid,email:String(mail).trim().toLowerCase(),nom}))},
   retirer:async mail=>{ck(await sb.from('partages').delete().eq('owner',uid).eq('email',mail))},
   recus:async()=>{if(!email)return [];return (ck(await sb.from('partages').select('owner,nom,email').eq('email',email.toLowerCase())).data||[]).filter(x=>x.owner!==uid)},
   lire:async(owner,c)=>{const m=new Map();for(let i=0;;i+=1000){const r=ck(await sb.from('docs').select('id,data').eq('owner',owner).eq('coll',c).range(i,i+999));r.data.forEach(x=>m.set(x.id,x.data));if(r.data.length<1000)break}return m}
  }
 };

 /* ---- photos et documents ---- */
 const EXT={'image/jpeg':'.jpg','image/png':'.png','image/webp':'.webp','application/pdf':'.pdf'};
 const assets={
  async upload(blob){const ext=EXT[blob.type]||(blob.name&&/\.[a-z0-9]{1,5}$/i.exec(blob.name)||[''])[0].toLowerCase();
   const path=new Date().toISOString().slice(0,7)+'/'+Date.now().toString(36)+Math.random().toString(36).slice(2,10)+ext;
   ck(await sb.storage.from(BUCKET).upload(path,blob,{contentType:blob.type||'application/octet-stream',upsert:false}));
   return {id:path,url:sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl}},
  async delete(u){const m=/\/object\/public\/[^/]+\/(.+)$/.exec(u);const path=m?decodeURIComponent(m[1]):u;ck(await sb.storage.from(BUCKET).remove([path]))}
 };
 window.claude={use:async n=>{if(n==='db')return db;if(n==='assets')return assets;throw new Error('indisponible')}};

 /* ---- connexion ---- */
 document.addEventListener('click',e=>{if(e.target.closest('[data-sblogout]'))sb.auth.signOut().finally(()=>location.reload())});
 const box=document.getElementById('login');
 sb.auth.getSession().then(({data})=>{
  if(data&&data.session){const u=data.session.user||{};uid=u.id||null;email=u.email||'';startApp();return}
  box.hidden=false;const f=box.querySelector('form'),msg=box.querySelector('.lmsg');
  f.addEventListener('submit',async e=>{e.preventDefault();msg.textContent='Connexion…';
   const r=await sb.auth.signInWithPassword({email:f.email.value.trim(),password:f.pass.value});
   if(r.error){msg.textContent=/invalid/i.test(r.error.message)?'E-mail ou mot de passe incorrect.':'Connexion impossible : '+r.error.message;return}
   const u=(r.data&&r.data.user)||{};uid=u.id||null;email=u.email||'';box.remove();startApp()});
 });
})();
