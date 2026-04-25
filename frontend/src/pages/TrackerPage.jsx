import React, { useEffect, useState, useCallback } from 'react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { getTracker, updateTrackerStatus, removeFromTracker } from '../services/api';
import { KanbanSquare, Trash2, MapPin, Building2, Calendar, Star, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';

const COLUMNS = [
  { id: 'applied',  label: 'Applied',  color: '#fbbf24', bg: 'rgba(251,191,36,.06)',  border: 'rgba(251,191,36,.2)' },
  { id: 'accepted', label: 'Accepted', color: '#4ade80', bg: 'rgba(74,222,128,.06)',  border: 'rgba(74,222,128,.2)' },
  { id: 'rejected', label: 'Rejected', color: '#f87171', bg: 'rgba(248,113,113,.06)', border: 'rgba(248,113,113,.2)' },
];

function TrackerCard({ job, index, onDelete }) {
  const pct = job.matchPct || Math.min(100, Math.round((job.score||0)/2.5));
  return (
    <Draggable draggableId={job._id} index={index}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          className="rounded-2xl p-4 space-y-3 cursor-grab active:cursor-grabbing transition-all duration-150"
          style={{
            ...provided.draggableProps.style,
            background: snapshot.isDragging ? '#1E1E1E' : '#161616',
            border: '1px solid #2A2A2A',
            boxShadow: snapshot.isDragging ? '0 16px 48px rgba(0,0,0,.8)' : 'none',
            transform: snapshot.isDragging ? `${provided.draggableProps.style?.transform} rotate(2deg)` : provided.draggableProps.style?.transform,
          }}
        >
          <div className="flex items-start justify-between gap-2">
            <h4 className="text-sm font-bold text-white line-clamp-2">{job.title}</h4>
            <button onClick={() => onDelete(job._id)} className="shrink-0 w-6 h-6 rounded-lg flex items-center justify-center text-[#444] hover:text-red-400 hover:bg-red-500/10 transition-all">
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-xs text-[#BFBFBF]"><Building2 className="w-3 h-3 text-[#6B6B6B]" />{job.company}</div>
            {job.location && <div className="flex items-center gap-1.5 text-xs text-[#6B6B6B]"><MapPin className="w-3 h-3" />{job.location}</div>}
            {job.salaryINR > 0 && (
              <div className="text-xs font-bold" style={{ color: '#4ade80' }}>
                ₹{job.salaryINR.toLocaleString('en-IN')} / yr
              </div>
            )}
            <div className="flex items-center gap-1.5 text-xs text-[#444]">
              <Calendar className="w-3 h-3" />
              {new Date(job.appliedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
            </div>
          </div>
          {/* Score bar */}
          <div>
            <div className="flex justify-between text-[10px] font-bold mb-1" style={{ color: pct>=70?'#fff':pct>=45?'#BFBFBF':'#3A3A3A' }}>
              <span>Match</span><span>{pct}%</span>
            </div>
            <div className="h-1 rounded-full" style={{ background: '#2A2A2A' }}>
              <div className="h-full rounded-full" style={{ width: `${pct}%`, background: pct>=70?'#fff':pct>=45?'#888':'#3A3A3A' }} />
            </div>
          </div>
        </div>
      )}
    </Draggable>
  );
}

export default function TrackerPage() {
  const [cols, setCols] = useState({ applied: [], accepted: [], rejected: [] });
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const r = await getTracker();
      const grouped = { applied: [], accepted: [], rejected: [] };
      (r.data || []).forEach(j => { if (grouped[j.status]) grouped[j.status].push(j); });
      setCols(grouped);
    } catch { toast.error('Failed to load tracker'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const onDragEnd = useCallback(async result => {
    const { source, destination, draggableId } = result;
    if (!destination || (source.droppableId === destination.droppableId && source.index === destination.index)) return;

    const srcCol = [...cols[source.droppableId]];
    const dstCol = source.droppableId === destination.droppableId ? srcCol : [...cols[destination.droppableId]];
    const [moved] = srcCol.splice(source.index, 1);
    dstCol.splice(destination.index, 0, { ...moved, status: destination.droppableId });

    setCols(prev => ({
      ...prev,
      [source.droppableId]: source.droppableId === destination.droppableId ? dstCol : srcCol,
      [destination.droppableId]: dstCol,
    }));

    try {
      await updateTrackerStatus(draggableId, destination.droppableId);
      toast.success(`Moved to ${destination.droppableId}`);
    } catch {
      toast.error('Failed to update status');
      load(); // revert
    }
  }, [cols]);

  const handleDelete = useCallback(async (id) => {
    setCols(prev => {
      const n = {};
      for (const k of Object.keys(prev)) n[k] = prev[k].filter(j => j._id !== id);
      return n;
    });
    try { await removeFromTracker(id); toast.success('Removed'); }
    catch { toast.error('Failed to remove'); load(); }
  }, []);

  const total = Object.values(cols).reduce((a, c) => a + c.length, 0);

  return (
    <div className="min-h-screen" style={{ background: '#000' }}>
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <KanbanSquare className="w-5 h-5 text-[#BFBFBF]" />
              <h1 className="text-2xl font-extrabold text-white tracking-tight">Application Tracker</h1>
            </div>
            <p className="text-sm text-[#6B6B6B]">{total} application{total !== 1 ? 's' : ''} tracked · Drag to update status</p>
          </div>
          <Link to="/search" className="btn btn-ghost gap-2 text-sm">
            <Plus className="w-4 h-4" />Add Jobs
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {COLUMNS.map(c => (
              <div key={c.id} className="rounded-2xl p-4 space-y-3" style={{ background: '#111', border: '1px solid #2A2A2A' }}>
                <div className="shimmer h-5 w-24 rounded-lg" />
                {[...Array(2)].map((_,i) => <div key={i} className="shimmer h-32 rounded-2xl" />)}
              </div>
            ))}
          </div>
        ) : (
          <DragDropContext onDragEnd={onDragEnd}>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {COLUMNS.map(col => (
                <div key={col.id} className="rounded-2xl flex flex-col" style={{ background: col.bg, border: `1px solid ${col.border}`, minHeight: 400 }}>
                  {/* Column header */}
                  <div className="flex items-center justify-between px-4 py-3 border-b" style={{ borderColor: col.border }}>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full" style={{ background: col.color }} />
                      <span className="font-bold text-sm text-white">{col.label}</span>
                    </div>
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ background: 'rgba(0,0,0,.3)', color: col.color }}>{cols[col.id].length}</span>
                  </div>

                  <Droppable droppableId={col.id}>
                    {(provided, snapshot) => (
                      <div
                        ref={provided.innerRef}
                        {...provided.droppableProps}
                        className="flex-1 p-3 space-y-3 transition-colors duration-150"
                        style={{ background: snapshot.isDraggingOver ? `${col.bg}` : 'transparent', minHeight: 200 }}
                      >
                        {cols[col.id].map((job, i) => (
                          <TrackerCard key={job._id} job={job} index={i} onDelete={handleDelete} />
                        ))}
                        {provided.placeholder}
                        {cols[col.id].length === 0 && !snapshot.isDraggingOver && (
                          <div className="flex flex-col items-center justify-center py-10 text-center">
                            <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-2" style={{ background: 'rgba(0,0,0,.3)', border: `1px dashed ${col.border}` }}>
                              <KanbanSquare className="w-5 h-5" style={{ color: col.color, opacity: 0.5 }} />
                            </div>
                            <p className="text-xs text-[#444]">Drop jobs here</p>
                          </div>
                        )}
                      </div>
                    )}
                  </Droppable>
                </div>
              ))}
            </div>
          </DragDropContext>
        )}

        {!loading && total === 0 && (
          <div className="text-center py-12 mt-4 animate-fade-up">
            <p className="text-sm text-[#6B6B6B] mb-4">Search for jobs and click the <strong className="text-white">+ Add to Tracker</strong> button on any job card.</p>
            <Link to="/search" className="btn btn-primary gap-2"><Plus className="w-4 h-4" />Find Jobs to Track</Link>
          </div>
        )}
      </div>
    </div>
  );
}
