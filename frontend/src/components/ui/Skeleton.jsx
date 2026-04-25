import React from 'react';
export function Bone({ className='' }) { return <div className={`shimmer rounded-lg ${className}`} />; }
export function CardSkeleton() {
  return (
    <div className="card-flat p-5 space-y-4">
      <div className="space-y-2"><Bone className="h-3 w-14" /><Bone className="h-5 w-4/5" /></div>
      <div className="space-y-2"><Bone className="h-3.5 w-1/2" /><Bone className="h-3.5 w-2/5" /><Bone className="h-4 w-1/3" /></div>
      <Bone className="h-2 w-full rounded-full" />
      <div className="flex gap-2"><Bone className="h-9 flex-1 rounded-xl" /><Bone className="h-9 w-9 rounded-xl" /></div>
    </div>
  );
}
export function GridSkeleton({ count=9, stages=true }) {
  return (
    <div className="space-y-4">
      {stages && (
        <div className="flex flex-wrap gap-2">
          {['Analyzing keywords…','Fetching listings…','Ranking results…'].map((s,i)=>(
            <span key={s} className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-full" style={{ background:'#161616',border:'1px solid #2A2A2A',color:'#6B6B6B',opacity:1-i*.2 }}>
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" style={{animationDelay:`${i*.3}s`}} />{s}
            </span>
          ))}
        </div>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {Array.from({length:count}).map((_,i)=><CardSkeleton key={i} />)}
      </div>
    </div>
  );
}
