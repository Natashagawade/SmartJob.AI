import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import JobCard from '../components/ui/JobCard';
import { GridSkeleton } from '../components/ui/Skeleton';
import { searchJobs, getHistory } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  Search, MapPin, SlidersHorizontal, X, ChevronDown, Wifi,
  LayoutGrid, List, RefreshCw, ChevronRight, Loader2, Clock
} from 'lucide-react';
import toast from 'react-hot-toast';

const ROLES = ['Software Engineer','Frontend Developer','Backend Developer','Full Stack Developer','React Developer','Node.js Developer','Python Developer','Data Scientist','Machine Learning Engineer','DevOps Engineer','UI/UX Designer','Product Manager','Data Analyst','Android Developer','iOS Developer','Cybersecurity Analyst'];
const LOCS  = ['Remote','Bangalore, India','Mumbai, India','Hyderabad, India','Pune, India','Delhi NCR, India','Chennai, India','New York, NY','San Francisco, CA','London, UK'];
const EXP_LEVELS = [{ v:'',l:'Any Level'},{ v:'intern',l:'Internship'},{ v:'entry',l:'Entry / Junior'},{ v:'mid',l:'Mid-level'},{ v:'senior',l:'Senior'},{ v:'lead',l:'Lead / Principal'}];
const PAGE = 12;

function Suggest({ show, query, items, onSelect, icon: Icon }) {
  const filtered = query.length >= 1 ? items.filter(s => s.toLowerCase().includes(query.toLowerCase()) && s.toLowerCase() !== query.toLowerCase()).slice(0, 6) : items.slice(0, 5);
  if (!show || !filtered.length) return null;
  return (
    <div className="absolute top-full left-0 right-0 mt-1.5 rounded-2xl shadow-2xl z-50 overflow-hidden animate-fade-in" style={{ background: '#161616', border: '1px solid #2A2A2A' }}>
      {filtered.map(s => (
        <button key={s} type="button" onClick={() => onSelect(s)}
          className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-[#BFBFBF] hover:text-white hover:bg-white/5 transition-all text-left">
          <Icon className="w-3.5 h-3.5 text-[#444] shrink-0" />
          <span dangerouslySetInnerHTML={{ __html: query.length > 0 ? s.replace(new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'), '<strong style="color:#fff">$1</strong>') : s }} />
        </button>
      ))}
    </div>
  );
}

function parseQuery(q) {
  const lower = q.toLowerCase();
  const expMap = [
    { terms:['fresher','junior','jr','entry','intern','graduate'], v:'entry' },
    { terms:['senior','sr','lead','principal','staff'], v:'senior' },
    { terms:['mid','intermediate'], v:'mid' },
  ];
  let exp = '', remote = false;
  expMap.forEach(({ terms, v }) => { if (terms.some(t => lower.includes(t))) exp = v; });
  if (lower.includes('remote')) { remote = true; }
  const clean = q.replace(/\b(remote|fresher|junior|jr|senior|sr|lead|mid|intern|entry|graduate|intermediate)\b/gi, '').replace(/\s+/g, ' ').trim() || q;
  return { role: clean, exp, remote };
}

export default function SearchPage() {
  const [role, setRole] = useState('');
  const [loc, setLoc] = useState('');
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [sources, setSources] = useState({});
  const [showRoleSug, setShowRoleSug] = useState(false);
  const [showLocSug, setShowLocSug] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [viewMode, setViewMode] = useState('grid');
  const [page, setPage] = useState(1);
  const [recentRoles, setRecentRoles] = useState([]);
  const [lastSearch, setLastSearch] = useState(null);
  const [filters, setFilters] = useState({ sort: 'score', employmentType: '', exp: '', remoteOnly: false, salaryOnly: false, salaryMinINR: 0, postedDays: '' });
  const roleRef = useRef(null), locRef = useRef(null);
  const { dbUser } = useAuth();
  const routerLoc = useLocation();
  const navigate = useNavigate();

  const qp = new URLSearchParams(routerLoc.search);
  const initRole = qp.get('role') || '';
  const initLoc  = qp.get('loc')  || '';

  useEffect(() => {
    getHistory().then(r => setRecentRoles([...new Set((r.data||[]).map(h=>h.role))])).catch(()=>{});
    if (initRole) { setRole(initRole); setLoc(initLoc); doSearch(initRole, initLoc, filters); }
  }, []); // eslint-disable-line

  useEffect(() => {
    const close = e => {
      if (!roleRef.current?.contains(e.target)) setShowRoleSug(false);
      if (!locRef.current?.contains(e.target)) setShowLocSug(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const doSearch = useCallback(async (r, l, f) => {
    if (!r?.trim()) return;
    const parsed = parseQuery(r);
    const finalRole = parsed.role;
    const finalFilters = { ...f, exp: f.exp || parsed.exp, remoteOnly: f.remoteOnly || parsed.remote };
    setSearched(true); setLoading(true); setPage(1); setLastSearch({ role: finalRole, loc: l });
    navigate(`/search?role=${encodeURIComponent(finalRole)}&loc=${encodeURIComponent(l||'')}`, { replace: true });
    try {
      const res = await searchJobs(finalRole, l?.trim(), {
        sort: finalFilters.sort,
        employmentType: finalFilters.employmentType || undefined,
        experience: finalFilters.exp || undefined,
        remoteOnly: finalFilters.remoteOnly || undefined,
        salaryOnly: finalFilters.salaryOnly || undefined,
        salaryMin: finalFilters.salaryMinINR > 0 ? finalFilters.salaryMinINR : undefined,
        postedDays: finalFilters.postedDays || undefined,
      });
      setJobs(res.data.jobs || []);
      setSources(res.data.sources || {});
      setRecentRoles(prev => [finalRole, ...prev.filter(x => x !== finalRole)].slice(0, 8));
      if (!(res.data.jobs||[]).length) toast('No jobs found — try different keywords', { icon: '🔍' });
    } catch { toast.error('Search failed'); }
    finally { setLoading(false); }
  }, [navigate]);

  const handleSubmit = e => { e.preventDefault(); setShowRoleSug(false); setShowLocSug(false); doSearch(role, loc, filters); };

  const filteredJobs = useMemo(() => {
    let r = [...jobs];
    if (filters.remoteOnly) r = r.filter(j => j.isRemote || (j.location||'').toLowerCase().includes('remote'));
    if (filters.salaryOnly) r = r.filter(j => j.salaryINR > 0);
    if (filters.salaryMinINR > 0) r = r.filter(j => !j.salaryINR || j.salaryINR >= filters.salaryMinINR);
    if (filters.sort === 'date') r.sort((a,b)=>new Date(b.postedAt||0)-new Date(a.postedAt||0));
    else if (filters.sort === 'salary') r.sort((a,b)=>(b.salaryINR||0)-(a.salaryINR||0));
    return r;
  }, [jobs, filters]);

  const paged = useMemo(() => filteredJobs.slice(0, page * PAGE), [filteredJobs, page]);
  const hasMore = paged.length < filteredJobs.length;
  const activeFilters = [filters.employmentType, filters.exp, filters.remoteOnly, filters.salaryOnly, filters.salaryMinINR > 0, filters.postedDays, filters.sort !== 'score'].filter(Boolean).length;

  const upd = (k, v) => { const nf = { ...filters, [k]: v }; setFilters(nf); setPage(1); };

  return (
    <div className="min-h-screen" style={{ background: '#000' }}>
      {/* Sticky search hero */}
      <div className="sticky top-14 z-30 px-4 py-6" style={{ background: 'rgba(0,0,0,.9)', backdropFilter: 'blur(20px)', borderBottom: '1px solid #1A1A1A' }}>
        <div className="max-w-4xl mx-auto space-y-3">
          <div className="text-center">
            <h1 className="text-xl font-extrabold text-white">Find Smarter Jobs with AI</h1>
            <p className="text-xs text-[#6B6B6B] mt-0.5">
              {dbUser?.resumeKeywords?.length > 0 ? `✦ AI ranking active · ${dbUser.resumeKeywords.length} resume keywords` : 'Search roles by skill, location, and experience level'}
            </p>
          </div>
          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1" ref={roleRef}>
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6B6B6B] pointer-events-none z-10" />
              <input value={role} onChange={e=>{setRole(e.target.value);setShowRoleSug(true);}} onFocus={()=>setShowRoleSug(true)} placeholder="Role, skill, or keyword…" className="input pl-10 pr-8" autoComplete="off" required />
              {role && <button type="button" onClick={()=>{setRole('');setShowRoleSug(false);}} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#444] hover:text-[#BFBFBF]"><X className="w-3.5 h-3.5" /></button>}
              <Suggest show={showRoleSug} query={role} items={[...recentRoles.map(r=>r), ...ROLES]} onSelect={v=>{setRole(v);setShowRoleSug(false);}} icon={Search} />
            </div>
            <div className="relative flex-1" ref={locRef}>
              <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6B6B6B] pointer-events-none z-10" />
              <input value={loc} onChange={e=>{setLoc(e.target.value);setShowLocSug(true);}} onFocus={()=>setShowLocSug(true)} placeholder="Location or Remote…" className="input pl-10 pr-8" autoComplete="off" />
              {loc && <button type="button" onClick={()=>{setLoc('');setShowLocSug(false);}} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#444] hover:text-[#BFBFBF]"><X className="w-3.5 h-3.5" /></button>}
              <Suggest show={showLocSug} query={loc} items={LOCS} onSelect={v=>{setLoc(v);setShowLocSug(false);}} icon={MapPin} />
            </div>
            <button type="submit" disabled={loading||!role.trim()} className="btn btn-primary shrink-0 min-w-[130px]">
              {loading ? <><Loader2 className="w-4 h-4 animate-spin" />Searching…</> : <><Search className="w-4 h-4" />Search</>}
            </button>
          </form>

          {/* Quick filters row */}
          <div className="flex flex-wrap items-center gap-2">
            {EXP_LEVELS.map(({ v, l }) => (
              <button key={v} type="button" onClick={() => upd('exp', v === filters.exp ? '' : v)}
                className="px-3 py-1.5 rounded-xl text-xs font-medium border transition-all"
                style={filters.exp === v && v ? { background: 'rgba(255,255,255,.1)', borderColor: '#555', color: '#fff' } : { borderColor: '#2A2A2A', color: '#6B6B6B', background: 'transparent' }}>
                {l}
              </button>
            ))}
            <button type="button" onClick={() => upd('remoteOnly', !filters.remoteOnly)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-all"
              style={filters.remoteOnly ? { background:'rgba(255,255,255,.1)',borderColor:'#555',color:'#fff' } : { borderColor:'#2A2A2A',color:'#6B6B6B',background:'transparent' }}>
              <Wifi className="w-3 h-3" />Remote
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6 space-y-5">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={() => setShowFilters(s=>!s)}
            className="btn btn-ghost text-xs py-2 gap-1.5"
            style={showFilters || activeFilters > 0 ? { borderColor:'#555',color:'#fff',background:'rgba(255,255,255,.06)' } : {}}>
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Filters {activeFilters > 0 && <span className="w-4 h-4 rounded-full text-[10px] font-bold flex items-center justify-center" style={{background:'#fff',color:'#000'}}>{activeFilters}</span>}
            <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showFilters?'rotate-180':''}`} />
          </button>
          {searched && !loading && (
            <button onClick={() => lastSearch && doSearch(lastSearch.role, lastSearch.loc, filters)} className="btn btn-ghost text-xs py-2 gap-1.5">
              <RefreshCw className="w-3.5 h-3.5" />Refresh
            </button>
          )}
          <div className="flex-1" />
          {searched && jobs.length > 0 && (
            <div className="flex rounded-xl overflow-hidden" style={{ border: '1px solid #2A2A2A' }}>
              {[['grid', LayoutGrid], ['list', List]].map(([m, Icon]) => (
                <button key={m} onClick={() => setViewMode(m)} className="w-8 h-8 flex items-center justify-center transition-all"
                  style={{ background: viewMode===m?'#fff':'transparent', color: viewMode===m?'#000':'#6B6B6B' }}>
                  <Icon className="w-4 h-4" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Advanced filters panel */}
        {showFilters && (
          <div className="rounded-2xl p-5 space-y-4 animate-fade-up" style={{ background: '#111', border: '1px solid #2A2A2A' }}>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              {/* Sort */}
              <div>
                <p className="text-[10px] font-bold tracking-widest uppercase text-[#444] mb-2">Sort by</p>
                <select value={filters.sort} onChange={e=>upd('sort',e.target.value)} className="input text-sm py-2">
                  <option value="score">AI Relevance</option>
                  <option value="date">Most Recent</option>
                  <option value="salary">Highest Salary (INR)</option>
                </select>
              </div>
              {/* Job type */}
              <div>
                <p className="text-[10px] font-bold tracking-widest uppercase text-[#444] mb-2">Job Type</p>
                <select value={filters.employmentType} onChange={e=>upd('employmentType',e.target.value)} className="input text-sm py-2">
                  <option value="">Any Type</option>
                  <option value="FULLTIME">Full-time</option>
                  <option value="PARTTIME">Part-time</option>
                  <option value="CONTRACT">Contract</option>
                  <option value="INTERN">Internship</option>
                </select>
              </div>
              {/* Posted */}
              <div>
                <p className="text-[10px] font-bold tracking-widest uppercase text-[#444] mb-2">Posted</p>
                <select value={filters.postedDays} onChange={e=>upd('postedDays',e.target.value)} className="input text-sm py-2">
                  <option value="">Any time</option>
                  <option value="1">Last 24h</option>
                  <option value="7">Last 7 days</option>
                  <option value="30">Last 30 days</option>
                </select>
              </div>
              {/* Min Salary INR */}
              <div>
                <p className="text-[10px] font-bold tracking-widest uppercase text-[#444] mb-2">Min Salary {filters.salaryMinINR > 0 ? `· ₹${(filters.salaryMinINR/100000).toFixed(0)}L` : ''}</p>
                <input type="range" min="0" max="5000000" step="100000" value={filters.salaryMinINR} onChange={e=>upd('salaryMinINR',Number(e.target.value))} className="w-full accent-white h-1 mt-2" />
                <div className="flex justify-between text-[10px] text-[#444] mt-1"><span>₹0</span><span>₹50L</span></div>
              </div>
              {/* Toggles */}
              <div>
                <p className="text-[10px] font-bold tracking-widest uppercase text-[#444] mb-2">Options</p>
                <div className="space-y-2">
                  {[['remoteOnly','Remote only'],['salaryOnly','With salary']].map(([k,l])=>(
                    <button key={k} type="button" onClick={()=>upd(k,!filters[k])}
                      className="flex items-center gap-2 w-full text-xs font-medium transition-all"
                      style={{ color: filters[k]?'#fff':'#6B6B6B' }}>
                      <div className="w-7 h-3.5 rounded-full flex items-center px-0.5 transition-colors shrink-0" style={{ background: filters[k]?'#fff':'#2A2A2A' }}>
                        <div className="w-2.5 h-2.5 rounded-full transition-all duration-200" style={{ background: filters[k]?'#000':'#444', transform: filters[k]?'translateX(12px)':'translateX(0)' }} />
                      </div>
                      {l}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Results */}
        {loading ? (
          <GridSkeleton count={9} />
        ) : searched ? (
          <>
            {jobs.length > 0 && (
              <div className="flex flex-wrap items-center justify-between text-xs text-[#6B6B6B] gap-2">
                <span>
                  Showing <span className="text-white font-semibold">{paged.length}</span> of <span className="text-white font-semibold">{filteredJobs.length}</span> results
                  {sources.adzuna !== undefined && <>
                    <span className="mx-2 text-[#2A2A2A]">·</span>
                    <span style={{ color:'#60a5fa' }}>Adzuna {sources.adzuna}</span>
                    <span className="mx-1 text-[#2A2A2A]">·</span>
                    <span style={{ color:'#4ade80' }}>JSearch {sources.jsearch}</span>
                  </>}
                </span>
              </div>
            )}

            {paged.length > 0 ? (
              <>
                <div className={viewMode==='grid' ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4' : 'flex flex-col gap-3'}>
                  {paged.map((job, i) => (
                    <div key={job.id} style={{ animationDelay: `${Math.min(i,11)*40}ms` }}>
                      <JobCard job={job} />
                    </div>
                  ))}
                </div>
                {hasMore && (
                  <div className="text-center pt-4">
                    <button onClick={() => setPage(p=>p+1)} className="btn btn-ghost gap-2">
                      Load more <ChevronRight className="w-4 h-4" />
                      <span className="text-[#444] text-xs">({filteredJobs.length-paged.length} remaining)</span>
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-20 animate-fade-up">
                <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4" style={{ background:'#161616',border:'1px solid #2A2A2A' }}>
                  <Search className="w-7 h-7 text-[#444]" />
                </div>
                <p className="text-white font-semibold mb-1">No jobs match your filters</p>
                <p className="text-sm text-[#6B6B6B] mb-4">Try broader keywords or adjust filters</p>
                <button onClick={()=>setFilters({sort:'score',employmentType:'',exp:'',remoteOnly:false,salaryOnly:false,salaryMinINR:0,postedDays:''})} className="btn btn-ghost text-sm">Clear filters</button>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-28 animate-fade-up">
            <div className="w-20 h-20 rounded-3xl flex items-center justify-center mx-auto mb-6" style={{ background:'#111',border:'1px solid #2A2A2A' }}>
              <Search className="w-9 h-9 text-[#333]" />
            </div>
            <h2 className="text-xl font-bold text-white mb-2">Search to get started</h2>
            <p className="text-sm text-[#6B6B6B]">AI-ranked jobs from Adzuna + JSearch · Salaries in INR</p>
          </div>
        )}
      </div>
    </div>
  );
}
