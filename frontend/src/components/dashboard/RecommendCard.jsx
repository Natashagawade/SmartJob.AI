import React from 'react';
import { MapPin, Building2, ExternalLink } from 'lucide-react';

export default function RecommendCard({ job, delay=0 }) {
  const pct = job.matchPct || Math.min(100,Math.round((job.score||0)/2.5));
  return (
    <div className="card p-4 animate-fade-up flex flex-col gap-3" style={{ animationDelay:`${delay}ms` }}>
      <div className="flex items-start justify-between gap-2">
        <h4 className="text-sm font-bold text-white line-clamp-2">{job.title}</h4>
        <span className="badge shrink-0" style={{ background:pct>=70?'rgba(255,255,255,.1)':'rgba(255,255,255,.04)', color:pct>=70?'#fff':'#6B6B6B', border:`1px solid ${pct>=70?'#555':'#2A2A2A'}` }}>{pct}%</span>
      </div>
      <div className="space-y-1">
        <div className="flex items-center gap-1.5 text-xs text-[#BFBFBF]"><Building2 className="w-3 h-3 text-[#6B6B6B]" />{job.company}</div>
        <div className="flex items-center gap-1.5 text-xs text-[#6B6B6B]"><MapPin className="w-3 h-3" />{job.location||'—'}</div>
        <p className="text-xs font-bold" style={{ color:job.salaryINR>0?'#4ade80':'#3A3A3A' }}>{job.salaryINRFormatted||'Salary Not Disclosed'}</p>
      </div>
      <a href={job.applyUrl} target="_blank" rel="noopener noreferrer" className="btn btn-ghost text-xs py-2 w-full">
        <ExternalLink className="w-3 h-3" />Apply
      </a>
    </div>
  );
}
