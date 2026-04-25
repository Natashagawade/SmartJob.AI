const STOP = new Set(['a','an','the','and','or','in','on','at','to','for','of','with','is','are','was','were','be','this','that','it','we','you','they','can','will','would','should','may','have','has','had','do','does']);
const SYN = { js:'javascript',ts:'typescript',reactjs:'react',nodejs:'node',k8s:'kubernetes',ml:'machine learning',ai:'artificial intelligence',py:'python',ux:'user experience',ui:'user interface' };
const EXP = { intern:['intern','internship'],entry:['junior','jr','entry','fresher','graduate'],mid:['mid','intermediate'],senior:['senior','sr','lead','principal','staff'],lead:['lead','principal','architect'],executive:['director','vp','head','cto','ceo'] };

const tok = t => (t||'').toLowerCase().replace(/[^a-z0-9\s]/g,' ').split(/\s+/).filter(w=>w.length>1&&!STOP.has(w)).map(w=>SYN[w]||w);
const uniq = a => [...new Set(a)];
const days = d => d ? Math.max(0,Math.floor((Date.now()-new Date(d).getTime())/86400000)) : 30;
const recency = d => { const n=days(d); return n<=1?15:n<=3?12:n<=7?8:n<=14?4:n<=30?2:0; };

const score = (job, role, loc, resumeKws=[], exp='') => {
  let s = 0;
  const tl = (job.title||'').toLowerCase(), dl = (job.description||'').toLowerCase(), searchable = `${tl} ${dl} ${(job.company||'').toLowerCase()}`;
  const rl = role.toLowerCase(), rToks = uniq(tok(role)), sSet = new Set(tok(searchable));
  if (tl===rl) s+=100; else if (tl.includes(rl)) s+=60; else if (rToks.every(k=>tl.includes(k))) s+=40;
  let ex=0,px=0; for (const k of rToks) { if (sSet.has(k)) ex++; else if (k.length>3&&searchable.includes(k)) px++; }
  s += Math.min(ex,5)*40 + Math.min(px,4)*20;
  if (resumeKws.length) { let h=0; for (const k of resumeKws.map(k=>(SYN[k.toLowerCase()]||k.toLowerCase()))) if(k.length>2&&searchable.includes(k)) h++; s+=Math.min(h,10)*12; }
  if (loc) { const lp=loc.toLowerCase().split(/[,\s]+/).filter(p=>p.length>2); const lj=(job.location||'').toLowerCase(); const hits=lp.filter(p=>lj.includes(p)).length; if(hits>0) s+=10+hits*3; }
  if (job.isRemote) s+=5; if (job.salaryINR) s+=5; if (job.salaryINR>=800000) s+=3;
  s += recency(job.postedAt);
  if (exp) { const terms=EXP[exp]||[]; if(terms.some(t=>tl.includes(t))) s+=20; else { const other=Object.entries(EXP).filter(([k])=>k!==exp).flatMap(([,v])=>v); if(other.some(t=>tl.includes(t))) s-=10; } }
  return Math.max(0,s);
};

const normTitle = t => (t||'').toLowerCase().replace(/\b(senior|sr|junior|jr|lead|principal|staff|associate|mid)\b/g,'').replace(/[^a-z0-9\s]/g,'').replace(/\s+/g,' ').trim();
const dedup = jobs => { const m=new Map(); for (const j of jobs) { const k=`${normTitle(j.title)}_${(j.company||'').toLowerCase().replace(/\s/g,'')}`; if (!m.has(k)) m.set(k,j); else { const e=m.get(k),r=j=>((j.salaryINR?3:0)+(j.description?.length>200?2:0)+(j.applyUrl?1:0)); if(r(j)>r(e)) m.set(k,j); } } return [...m.values()]; };

module.exports.rankJobs = (jobs, role, loc, resumeKws=[], exp='') =>
  dedup(jobs).map(j=>({...j, score: score(j,role,loc,resumeKws,exp), matchPct: Math.min(100,Math.round(score(j,role,loc,resumeKws,exp)/2.5))})).sort((a,b)=>b.score-a.score);
