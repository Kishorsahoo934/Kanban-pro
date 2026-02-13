import { useState, useEffect, useContext } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import { 
  Plus, Trash2, ArrowLeft, CheckCircle2, Circle, 
  History, Settings, Sparkles, X, Send, Layout, Zap, UserPlus, AlertTriangle, ShieldAlert 
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion"; 
import API from "../api/axios";
import { SocketContext } from "../context/SocketContext";

const BoardView = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const socket = useContext(SocketContext);
  
  const [board, setBoard] = useState(null);
  const [selectedTask, setSelectedTask] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activities, setActivities] = useState([]);
  const [showLog, setShowLog] = useState(false);
  const [isAiLoading, setIsAiLoading] = useState(false);

  // Modern UI States
  const [activeTaskInput, setActiveTaskInput] = useState(null);
  const [taskInputText, setTaskInputText] = useState("");
  const [isAddingColumn, setIsAddingColumn] = useState(false);
  const [newColTitle, setNewColTitle] = useState("");
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [isAddingSubtask, setIsAddingSubtask] = useState(false);
  const [subtaskText, setSubtaskText] = useState("");
  
  const [deleteConfirm, setDeleteConfirm] = useState({ show: false, type: null, id: null });
  const [permissionError, setPermissionError] = useState({ show: false, message: "" });

  const fetchBoard = async () => {
    try {
      const { data } = await API.get(`/boards/${id}`);
      setBoard(data);
      if (selectedTask) {
        const updatedTask = data.columns.flatMap(col => col.tasks).find(t => t._id === selectedTask._id);
        if (updatedTask) setSelectedTask(updatedTask);
      }
    } catch (err) { navigate("/"); }
  };

  const fetchActivities = async () => {
    try {
      const { data } = await API.get(`/boards/${id}/activity`);
      setActivities(data);
    } catch (err) { console.error("History fetch error", err); }
  };

  useEffect(() => {
    fetchBoard();
    fetchActivities();
    if (socket) {
      socket.emit("joinBoard", id);
      socket.on("boardUpdated", () => {
        fetchBoard();
        fetchActivities();
      });
      return () => socket.off("boardUpdated");
    }
  }, [id, socket]);

  // --- SMOOTH DRAG AND DROP ENGINE (Optimistic Update) ---
  const onDragEnd = async (result) => {
    const { destination, source } = result;
    if (!destination) return;
    if (destination.droppableId === source.droppableId && destination.index === source.index) return;

    const newBoard = { ...board };
    const sourceCol = newBoard.columns.find(c => c._id === source.droppableId);
    const destCol = newBoard.columns.find(c => c._id === destination.droppableId);
    
    const [movedTask] = sourceCol.tasks.splice(source.index, 1);
    destCol.tasks.splice(destination.index, 0, movedTask);
    
    setBoard(newBoard);

    try { 
      await API.patch(`/boards/${id}/move-task`, { 
        droppableIdStart: source.droppableId, 
        droppableIdEnd: destination.droppableId, 
        droppableIndexStart: source.index, 
        droppableIndexEnd: destination.index 
      }); 
      fetchActivities();
    } catch (err) { 
      fetchBoard(); 
      setPermissionError({ show: true, message: "Sync Error: You may not have permission to move tasks." });
    }
  };

  const confirmDeletion = async () => {
    const { type, id: targetId } = deleteConfirm;
    try {
      if (type === 'task') { await API.delete(`/boards/${id}/tasks/${targetId}`); } 
      else if (type === 'column') { await API.delete(`/boards/${id}/columns/${targetId}`); } 
      else if (type === 'board') { await API.delete(`/boards/${id}`); navigate("/"); return; }
      setDeleteConfirm({ show: false, type: null, id: null });
      fetchBoard();
      fetchActivities();
    } catch (err) {
      setDeleteConfirm({ show: false, type: null, id: null });
      setPermissionError({ show: true, message: err.response?.data?.message || "Only the Admin/Owner can perform this action." });
    }
  };

  const handleAISuggestions = async () => {
    if (!selectedTask?.title) return;
    setIsAiLoading(true);
    try {
      const { data } = await API.post("/boards/ai/suggest-subtasks", { taskTitle: selectedTask.title });
      const newChecklist = [...(selectedTask.checklist || []), ...data.subtasks.map(t => ({ text: t, completed: false }))];
      const res = await API.patch(`/boards/tasks/${selectedTask._id}`, { checklist: newChecklist });
      setSelectedTask(res.data);
      fetchBoard();
      fetchActivities();
    } catch (err) { setPermissionError({ show: true, message: "AI services are for board members only." }); } 
    finally { setIsAiLoading(false); }
  };

  const handleInvite = async (e) => {
    e.preventDefault();
    try {
      await API.post(`/boards/${id}/invite`, { email: inviteEmail });
      setIsInviteModalOpen(false);
      setInviteEmail("");
      fetchBoard();
      fetchActivities();
    } catch (err) { setPermissionError({ show: true, message: err.response?.data?.message || "Failed to invite user." }); }
  };

  const toggleChecklistItem = async (index) => {
    const newChecklist = [...selectedTask.checklist];
    newChecklist[index].completed = !newChecklist[index].completed;
    try {
      const { data } = await API.patch(`/boards/tasks/${selectedTask._id}`, { checklist: newChecklist });
      setSelectedTask(data);
      fetchBoard();
      fetchActivities();
    } catch (err) { setPermissionError({ show: true, message: "Cannot update checklist." }); }
  };

  if (!board) return <div className="h-screen bg-slate-950 flex items-center justify-center text-indigo-500 font-black tracking-tighter text-2xl animate-pulse">CONNECTING...</div>;

  return (
    <div className="h-screen w-full relative overflow-hidden bg-slate-950 font-sans selection:bg-indigo-500/30">
      
      {/* AMBIENT BACKGROUND */}
      <div className="absolute inset-0 z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-indigo-600/20 blur-[120px] rounded-full animate-pulse" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-purple-600/20 blur-[120px] rounded-full animate-pulse delay-1000" />
      </div>

      {/* NAV BAR */}
      <nav className="h-16 border-b border-white/10 bg-black/20 backdrop-blur-xl px-4 md:px-6 flex items-center justify-between z-50 sticky top-0">
        <div className="flex items-center gap-2 md:gap-6">
          <motion.button whileHover={{ scale: 1.1 }} onClick={() => navigate("/")} className="p-2 bg-white/5 rounded-xl text-white border border-white/10"><ArrowLeft size={18} /></motion.button>
          <div className="flex items-center gap-2 md:gap-3">
            <div className="p-1.5 md:p-2 bg-indigo-500 rounded-lg shadow-lg text-white"><Layout size={18} /></div>
            <input className="text-sm md:text-xl font-black bg-transparent text-white border-none outline-none focus:ring-0 w-24 md:w-full" defaultValue={board.title} onBlur={(e) => API.patch(`/boards/${id}`, { title: e.target.value })} />
          </div>
        </div>

        <div className="flex items-center gap-2 md:gap-4">
          <div className="hidden sm:flex -space-x-3">
            {board.members?.map((m, i) => (
              <div key={m._id} className="w-8 h-8 md:w-9 md:h-9 rounded-full border-2 border-slate-900 flex items-center justify-center text-white text-[10px] md:text-xs font-black" style={{ backgroundColor: ['#6366f1', '#a855f7', '#ec4899', '#f59e0b'][i % 4] }}>{m.name?.charAt(0)}</div>
            ))}
          </div>
          <motion.button whileHover={{ scale: 1.1 }} onClick={() => setIsInviteModalOpen(true)} className="w-8 h-8 md:w-9 md:h-9 rounded-full bg-indigo-500 border-2 border-slate-900 flex items-center justify-center text-white shadow-lg"><UserPlus size={16} /></motion.button>
          
          <button onClick={() => { setShowLog(!showLog); fetchActivities(); }} className={`p-2 transition-all ${showLog ? "text-indigo-400" : "text-slate-400 hover:text-white"}`}>
            <History size={20} md:size={24} />
          </button>
          <button onClick={() => setDeleteConfirm({ show: true, type: 'board', id: id })} className="p-2 text-rose-500/50 hover:text-rose-500">
            <Trash2 size={18} md:size={20} />
          </button>
        </div>
      </nav>

      {/* KANBAN AREA */}
      <main className="h-[calc(100vh-64px)] overflow-x-auto p-4 md:p-8 flex gap-4 md:gap-8 items-start relative z-10 scrollbar-thin scrollbar-thumb-indigo-500/20">
        <DragDropContext onDragEnd={onDragEnd}>
          {board.columns.map((column, colIdx) => (
            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: colIdx * 0.1 }} key={column._id} className="w-[280px] md:w-80 shrink-0 bg-white/5 backdrop-blur-lg rounded-[1.5rem] md:rounded-[2rem] flex flex-col max-h-full border border-white/10 shadow-2xl overflow-hidden">
              <div className="p-4 md:p-5 flex justify-between items-center bg-white/5">
                <div className="flex items-center gap-3">
                  <h3 className="text-[10px] md:text-xs font-black text-indigo-400 uppercase tracking-[0.2em]">{column.title}</h3>
                  <span className="bg-white/10 text-white text-[10px] px-2 py-0.5 rounded-full font-bold">{column.tasks.length}</span>
                </div>
                <div className="flex gap-1 md:gap-2">
                  <button onClick={() => setActiveTaskInput(column._id)} className="p-1.5 hover:bg-white/10 rounded-lg text-white"><Plus size={16} /></button>
                  <button onClick={() => setDeleteConfirm({ show: true, type: 'column', id: column._id })} className="p-1.5 hover:text-red-400 text-white/20"><Trash2 size={14} /></button>
                </div>
              </div>

              <Droppable droppableId={column._id}>
                {(provided) => (
                  <div {...provided.droppableProps} ref={provided.innerRef} className="flex-1 overflow-y-auto p-3 md:p-4 space-y-3 md:space-y-4 min-h-[100px]">
                    {column.tasks.map((task, index) => (
                      <Draggable key={task._id} draggableId={task._id} index={index}>
                        {(provided, snapshot) => (
                          <motion.div 
                            ref={provided.innerRef} {...provided.draggableProps} {...provided.dragHandleProps} 
                            onClick={() => { setSelectedTask(task); setIsModalOpen(true); }}
                            whileHover={{ y: -5, scale: 1.02 }}
                            className={`bg-white/[0.03] p-4 md:p-5 rounded-xl md:rounded-2xl border border-white/10 backdrop-blur-md group cursor-pointer transition-all hover:bg-white/[0.08] hover:border-indigo-500/50 ${snapshot.isDragging ? "shadow-2xl shadow-indigo-500/20 border-indigo-500 bg-white/10" : ""}`}
                          >
                            <div className="flex justify-between items-start mb-3">
                                <p className="text-xs md:text-sm font-bold text-white group-hover:text-indigo-300">{task.title}</p>
                                <button onClick={(e) => { e.stopPropagation(); setDeleteConfirm({ show: true, type: 'task', id: task._id }); }} className="opacity-0 group-hover:opacity-100 p-1 text-slate-500 hover:text-red-500">
                                    <Trash2 size={12} />
                                </button>
                            </div>
                            {task.checklist?.length > 0 && (
                              <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden">
                                <motion.div initial={{ width: 0 }} animate={{ width: `${(task.checklist.filter(i => i.completed).length / task.checklist.length) * 100}%` }} className="h-full bg-indigo-500 shadow-[0_0_10px_#6366f1]" />
                              </div>
                            )}
                          </motion.div>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}

                    <AnimatePresence>
                      {activeTaskInput === column._id && (
                        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="bg-slate-900 p-4 rounded-xl border-2 border-indigo-500 shadow-2xl">
                          <textarea autoFocus className="w-full bg-transparent text-white text-xs md:text-sm outline-none resize-none mb-3" placeholder="Task name..." rows="2" value={taskInputText} onChange={(e) => setTaskInputText(e.target.value)} onKeyDown={(e) => e.key === 'Escape' && setActiveTaskInput(null)} />
                          <div className="flex justify-end gap-2">
                            <button onClick={() => setActiveTaskInput(null)} className="p-1 text-slate-500"><X size={14} /></button>
                            <button onClick={async () => {
                              if (!taskInputText.trim()) return;
                              try {
                                await API.post(`/boards/${id}/columns/${column._id}/tasks`, { content: taskInputText });
                                setTaskInputText(""); setActiveTaskInput(null); fetchBoard(); fetchActivities();
                              } catch(err) { setPermissionError({ show: true, message: "Admins only can add tasks." }); }
                            }} className="bg-indigo-500 text-white px-3 py-1 rounded-lg text-[10px] font-black uppercase">Add</button>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )}
              </Droppable>
            </motion.div>
          ))}
          
          <div className="w-[280px] md:w-80 shrink-0">
            {isAddingColumn ? (
              <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="bg-white/5 backdrop-blur-lg p-4 md:p-5 rounded-[1.5rem] md:rounded-[2rem] border-2 border-indigo-500 shadow-2xl">
                <input autoFocus className="w-full bg-transparent text-white text-xs md:text-sm font-bold outline-none mb-4 border-b border-white/10 pb-2" placeholder="List Title..." value={newColTitle} onChange={(e) => setNewColTitle(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { API.post(`/boards/${id}/columns`, { title: newColTitle }).then(() => { setNewColTitle(""); setIsAddingColumn(false); fetchBoard(); fetchActivities(); }).catch(()=>setPermissionError({show:true, message: "Only Owner can add lists."})); } }} />
                <div className="flex gap-2">
                  <button onClick={() => API.post(`/boards/${id}/columns`, { title: newColTitle }).then(() => { setNewColTitle(""); setIsAddingColumn(false); fetchBoard(); fetchActivities(); }).catch(()=>setPermissionError({show:true, message: "Only Owner can add lists."}))} className="bg-indigo-500 text-white px-3 py-1.5 rounded-lg text-[10px] font-black uppercase">Create</button>
                  <button onClick={() => setIsAddingColumn(false)} className="p-1 text-slate-400"><X size={16} /></button>
                </div>
              </motion.div>
            ) : (
              <motion.button whileHover={{ scale: 1.02 }} onClick={() => setIsAddingColumn(true)} className="w-full border-2 border-dashed border-white/10 rounded-[1.5rem] md:rounded-[2rem] py-8 md:py-12 flex flex-col items-center justify-center text-white/20 hover:text-indigo-400 hover:border-indigo-500/50 transition-all gap-2 md:gap-3 uppercase font-black text-[10px] tracking-widest">
                <Plus size={24} /> Add List
              </motion.button>
            )}
          </div>
        </DragDropContext>
      </main>

      {/* --- STYLISH DANGER MODAL --- */}
      <AnimatePresence>
        {deleteConfirm.show && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/80 backdrop-blur-md z-[200] flex items-center justify-center p-4">
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} className="bg-slate-900 border border-rose-500/30 p-6 md:p-8 rounded-[2rem] md:rounded-[2.5rem] w-full max-w-sm shadow-2xl">
              <div className="w-12 h-12 md:w-16 md:h-16 bg-rose-500/10 rounded-2xl flex items-center justify-center text-rose-500 mb-6 mx-auto">
                <AlertTriangle size={32} />
              </div>
              <h2 className="text-lg md:text-xl font-black text-white text-center mb-2 uppercase">Confirm</h2>
              <p className="text-slate-400 text-center text-xs md:text-sm mb-8">This action is permanent.</p>
              <div className="grid grid-cols-2 gap-4">
                <button onClick={() => setDeleteConfirm({ show: false, type: null, id: null })} className="py-3 md:py-4 rounded-xl md:rounded-2xl bg-white/5 text-white font-bold text-xs">Cancel</button>
                <button onClick={confirmDeletion} className="py-3 md:py-4 rounded-xl md:rounded-2xl bg-rose-600 text-white font-black text-xs">Delete</button>
              </div>
            </motion.div>
          </motion.div>
        )}

        {permissionError.show && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/80 backdrop-blur-md z-[300] flex items-center justify-center p-4">
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} className="bg-slate-900 border border-indigo-500/30 p-6 md:p-8 rounded-[2rem] w-full max-w-sm">
              <div className="w-12 h-12 md:w-16 md:h-16 bg-indigo-500/10 rounded-2xl flex items-center justify-center text-indigo-400 mb-6 mx-auto"><ShieldAlert size={32} /></div>
              <h2 className="text-lg font-black text-white text-center mb-2 uppercase">Denied</h2>
              <p className="text-slate-400 text-center text-[10px] md:text-xs mb-8">{permissionError.message}</p>
              <button onClick={() => setPermissionError({ show: false, message: "" })} className="w-full py-3 md:py-4 rounded-xl bg-indigo-600 text-white font-black text-xs uppercase">Understood</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* INVITE MODAL */}
      <AnimatePresence>
        {isInviteModalOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/80 backdrop-blur-md z-[100] flex items-center justify-center p-4">
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} className="bg-slate-900 border border-white/10 p-6 md:p-8 rounded-[2rem] w-full max-w-sm">
              <h2 className="text-xl md:text-2xl font-black text-white mb-6 flex items-center gap-3 uppercase italic"><UserPlus className="text-indigo-500" /> Team</h2>
              <input type="email" placeholder="email@example.com" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} className="w-full p-3 md:p-4 bg-white/5 border border-white/10 rounded-xl md:rounded-2xl text-white outline-none focus:border-indigo-500 mb-6 text-sm" />
              <button onClick={handleInvite} className="w-full bg-indigo-500 text-white font-black py-3 md:py-4 rounded-xl md:rounded-2xl shadow-xl uppercase text-xs">Invite</button>
              <button onClick={() => setIsInviteModalOpen(false)} className="w-full mt-4 text-slate-500 text-[10px] font-bold tracking-widest uppercase">Cancel</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* TASK MODAL */}
      <AnimatePresence>
        {isModalOpen && selectedTask && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/90 backdrop-blur-xl z-[100] flex items-center justify-center p-4">
            <motion.div initial={{ y: 50 }} animate={{ y: 0 }} className="bg-slate-900 border border-white/10 w-full max-w-2xl rounded-[2rem] md:rounded-[3rem] shadow-2xl overflow-hidden">
              <div className="p-6 md:p-8 border-b border-white/5 flex justify-between items-center bg-white/5">
                <div className="flex items-center gap-3 md:gap-4">
                  <div className="w-10 h-10 md:w-12 md:h-12 bg-indigo-500 rounded-xl md:rounded-2xl flex items-center justify-center text-white"><Sparkles size={20} /></div>
                  <h2 className="text-lg md:text-2xl font-black text-white truncate max-w-[200px] md:max-w-md">{selectedTask.title}</h2>
                </div>
                <button onClick={() => setIsModalOpen(false)} className="text-slate-500 hover:text-white text-3xl md:text-4xl">&times;</button>
              </div>
              <div className="p-6 md:p-10 space-y-6 md:space-y-10 max-h-[70vh] overflow-y-auto custom-scrollbar">
                <div>
                  <h4 className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-4 italic">Description</h4>
                  <textarea className="w-full p-4 md:p-6 bg-white/5 border border-white/5 rounded-[1.5rem] md:rounded-[2rem] text-white text-xs md:text-sm min-h-[120px] md:min-h-[150px] outline-none focus:border-indigo-500/50" defaultValue={selectedTask.description} onBlur={(e) => API.patch(`/boards/tasks/${selectedTask._id}`, { description: e.target.value })} />
                </div>
                <div>
                  <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
                    <h4 className="text-[10px] font-black text-indigo-400 uppercase tracking-widest italic">Checklist</h4>
                    <motion.button whileHover={{ scale: 1.05 }} onClick={handleAISuggestions} disabled={isAiLoading} className="bg-gradient-to-r from-indigo-500 to-purple-600 text-white text-[9px] md:text-[10px] font-black px-4 md:px-6 py-2 rounded-full uppercase">
                      {isAiLoading ? "Processing..." : "✨ AI Suggest"}
                    </motion.button>
                  </div>
                  <div className="space-y-2 md:space-y-3">
                    {selectedTask.checklist?.map((item, idx) => (
                      <div key={idx} className="flex items-center gap-3 p-3 md:p-4 bg-white/5 rounded-xl md:rounded-2xl group">
                        <button onClick={() => toggleChecklistItem(idx)}>{item.completed ? <CheckCircle2 className="text-green-500" size={18} /> : <Circle className="text-slate-600" size={18} />}</button>
                        <span className={`text-xs md:text-sm font-medium ${item.completed ? 'line-through text-slate-500' : 'text-slate-300'}`}>{item.text}</span>
                      </div>
                    ))}
                    {isAddingSubtask ? (
                      <div className="flex gap-2">
                        <input autoFocus className="flex-1 bg-white/5 border border-white/10 rounded-lg p-2 md:p-3 text-white text-xs" value={subtaskText} onChange={(e) => setSubtaskText(e.target.value)} onKeyDown={(e) => {
                           if (e.key === 'Enter') { API.patch(`/boards/tasks/${selectedTask._id}`, { checklist: [...(selectedTask.checklist||[]), {text:subtaskText, completed:false}] }).then(r=>{setSelectedTask(r.data);setSubtaskText("");setIsAddingSubtask(false);fetchActivities();}) }
                           if (e.key === 'Escape') setIsAddingSubtask(false);
                        }} />
                        <button onClick={() => setIsAddingSubtask(false)} className="p-1 text-white"><X size={16}/></button>
                      </div>
                    ) : (
                      <button onClick={() => setIsAddingSubtask(true)} className="text-[10px] text-indigo-400 font-black p-2 uppercase">+ Manual Item</button>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* HISTORY SIDEBAR - FULLY RESPONSIVE DRAWER */}
      <AnimatePresence>
        {showLog && (
          <>
            {/* Background Overlay for Mobile only */}
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowLog(false)} className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[140] lg:bg-transparent" />
            
            <motion.div 
              initial={{ x: "100%" }} 
              animate={{ x: 0 }} 
              exit={{ x: "100%" }} 
              transition={{ type: "spring", damping: 25, stiffness: 200 }} 
              className="fixed top-0 right-0 h-full w-[280px] md:w-[350px] bg-slate-900 border-l border-white/10 shadow-2xl z-[150] flex flex-col"
            >
              <div className="p-6 border-b border-white/10 flex justify-between items-center bg-white/5">
                <h2 className="font-black text-[10px] md:text-xs text-white flex items-center gap-2 uppercase italic tracking-widest"><History size={16} className="text-indigo-500" /> Activity</h2>
                <button onClick={() => setShowLog(false)} className="text-slate-500 hover:text-white text-3xl md:text-4xl">&times;</button>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-hide">
                {activities.map((act) => (
                  <div key={act._id} className="flex gap-3 md:gap-4 items-start p-3 hover:bg-white/5 rounded-xl transition-all">
                    <div className="w-7 h-7 md:w-8 md:h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-[10px] text-white font-black shrink-0 shadow-md">{act.user?.name?.charAt(0)}</div>
                    <div className="overflow-hidden">
                      <p className="text-[10px] md:text-xs text-slate-300 leading-relaxed font-medium">{act.text}</p>
                      <span className="text-[9px] md:text-[10px] text-zinc-500 font-black uppercase mt-1 block tracking-tighter">
                        {new Date(act.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};

export default BoardView;