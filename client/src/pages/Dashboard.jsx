import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { 
  Layout as LayoutIcon, Plus, LogOut, Grid, Clock, 
  ChevronRight, X, Zap, Settings, Search, SlidersHorizontal,
  User, Bell, Moon, Sun, Save, CheckCircle2, Menu // Added Menu icon
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import API from "../api/axios";

function Dashboard() {
  const [boards, setBoards] = useState([]);
  const [title, setTitle] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [user, setUser] = useState({ name: "User", email: "", bio: "", theme: "dark", notifications: true });
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("dashboard");
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  
  // Responsive State
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // NOTIFICATION STATES
  const [showNotifDropdown, setShowNotifDropdown] = useState(false);
  const [notifications, setNotifications] = useState([
    { id: 1, text: "Welcome to KanbanPro! 🚀", time: "Just now", unread: true },
    { id: 2, text: "Kishor, your 'MERN' board is ready.", time: "5 mins ago", unread: true }
  ]);
  
  const navigate = useNavigate();

  const fetchBoards = async () => {
    try {
      const { data } = await API.get("/boards");
      setBoards(data);
    } catch (err) { console.error(err); }
  };

  useEffect(() => {
    fetchBoards();
    const storedUser = JSON.parse(localStorage.getItem("user"));
    if (storedUser) {
      setUser(prev => ({
        ...prev,
        ...storedUser,
        name: storedUser.name || "Kishor Kumar Sahoo",
        bio: storedUser.bio || "Computer Science Student & Developer",
        theme: storedUser.theme || "dark",
        notifications: storedUser.notifications ?? true 
      }));
    }
  }, []);

  const handleUpdateSettings = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      localStorage.setItem("user", JSON.stringify(user));
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) { alert("Update failed"); } finally { setIsSaving(false); }
  };

  const clearNotificationHistory = () => {
    setNotifications([]);
    setShowNotifDropdown(false);
  };

  const createBoard = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    try {
      await API.post("/boards", { title });
      setTitle(""); setIsCreating(false); fetchBoards();
    } catch (err) { alert("Failed to create board"); }
  };

  const handleLogout = () => {
    localStorage.clear();
    navigate("/login");
  };

  const filteredBoards = boards
    .filter(b => b.title.toLowerCase().includes(searchQuery.toLowerCase()))
    .sort((a, b) => (activeTab === "recent" ? new Date(b.updatedAt) - new Date(a.updatedAt) : 0));

  // Shared Sidebar Content
  const SidebarView = () => (
    <>
      <div className="p-8">
        <div className="flex items-center justify-between mb-10">
            <div className="flex items-center gap-3">
                <div className="bg-indigo-600 p-2 rounded-xl shadow-lg shadow-indigo-500/20"><LayoutIcon className="text-white" size={24} /></div>
                <h1 className={`font-black text-xl tracking-tighter italic ${user.theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>KanbanPro</h1>
            </div>
            <button className="lg:hidden p-2 text-zinc-500" onClick={() => setIsMobileMenuOpen(false)}><X /></button>
        </div>
        <nav className="space-y-2">
          {[{ id: "dashboard", icon: Grid, label: "Dashboard" }, { id: "recent", icon: Clock, label: "Recent" }, { id: "settings", icon: Settings, label: "Settings" }].map((item) => (
            <button key={item.id} onClick={() => { setActiveTab(item.id); setIsMobileMenuOpen(false); }} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-sm transition-all ${activeTab === item.id ? "bg-indigo-600 text-white shadow-lg" : "text-zinc-500 hover:text-zinc-200 hover:bg-white/5"}`}>
              <item.icon size={18} /> {item.label}
            </button>
          ))}
        </nav>
      </div>
      <div className="mt-auto p-6 space-y-4">
        <div className={`flex items-center gap-3 p-3 rounded-2xl border transition-colors ${user.theme === 'dark' ? 'bg-white/5 border-white/5' : 'bg-slate-100 border-slate-200'}`}>
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center text-white font-black uppercase shadow-md">{user.name.charAt(0)}</div>
          <div className="overflow-hidden"><p className={`text-xs font-black truncate uppercase tracking-widest ${user.theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>{user.name}</p><p className="text-[9px] text-zinc-500 font-bold truncate opacity-60">Verified Member</p></div>
        </div>
        <button onClick={handleLogout} className="w-full flex items-center gap-3 px-4 py-3 text-rose-400 hover:bg-rose-500/10 rounded-xl font-bold text-sm transition-all"><LogOut size={18} /> Logout</button>
      </div>
    </>
  );

  return (
    <div className={`h-screen w-full flex overflow-hidden font-sans relative transition-colors duration-500 ${user.theme === 'dark' ? 'bg-[#09090b]' : 'bg-slate-50'}`}>
      
      {/* MESH BACKGROUND */}
      <div className="absolute inset-0 overflow-hidden z-0 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-indigo-600/10 blur-[120px] animate-pulse" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-purple-600/10 blur-[120px] animate-pulse delay-700" />
      </div>

      {/* DESKTOP SIDEBAR */}
      <aside className={`hidden lg:flex w-64 backdrop-blur-xl h-full flex-col border-r z-50 transition-colors ${user.theme === 'dark' ? 'bg-[#09090b]/80 border-white/5' : 'bg-white/80 border-slate-200'}`}>
        <SidebarView />
      </aside>

      {/* MOBILE SIDEBAR (DRAWER) */}
      <AnimatePresence>
        {isMobileMenuOpen && (
            <>
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsMobileMenuOpen(false)} className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] lg:hidden" />
                <motion.aside initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }} transition={{ type: "spring", damping: 25, stiffness: 200 }} className={`fixed left-0 top-0 h-full w-72 z-[101] flex flex-col lg:hidden border-r shadow-2xl ${user.theme === 'dark' ? 'bg-[#09090b] border-white/5' : 'bg-white border-slate-200'}`}>
                    <SidebarView />
                </motion.aside>
            </>
        )}
      </AnimatePresence>

      {/* MAIN AREA */}
      <main className="flex-1 h-full overflow-y-auto bg-transparent p-4 md:p-8 lg:p-12 relative z-10 scrollbar-hide">
        <div className="max-w-6xl mx-auto">
          
          <header className="flex flex-col gap-6 mb-12">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    {/* MOBILE TOGGLE */}
                    <button className="lg:hidden p-2 text-zinc-500 hover:bg-white/5 rounded-xl transition-all" onClick={() => setIsMobileMenuOpen(true)}>
                        <Menu size={24} />
                    </button>
                    <h2 className={`text-2xl md:text-3xl lg:text-4xl font-black tracking-tight uppercase italic ${user.theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                        {activeTab === 'settings' ? 'Settings' : activeTab === 'recent' ? 'Recent' : 'Workspaces'}
                    </h2>
                </div>

                {/* HEADER ACTIONS */}
                <div className="flex items-center gap-2 md:gap-4">
                    {user.notifications && (
                        <div className="relative">
                        <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={() => setShowNotifDropdown(!showNotifDropdown)} className={`p-2.5 md:p-3.5 rounded-2xl border transition-all relative ${user.theme === 'dark' ? 'bg-white/5 border-white/10 text-zinc-400' : 'bg-white border-slate-200 text-slate-600 shadow-sm'}`}>
                            <Bell size={20} />
                            {notifications.some(n => n.unread) && <span className="absolute top-2.5 right-2.5 md:top-3 md:right-3 w-2.5 h-2.5 bg-rose-500 border-2 border-[#09090b] rounded-full shadow-[0_0_10px_#f43f5e]" />}
                        </motion.button>
                        <AnimatePresence>
                            {showNotifDropdown && (
                            <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 15 }} className={`absolute right-0 mt-4 w-72 md:w-80 rounded-[2.5rem] border shadow-2xl z-[100] overflow-hidden p-2 backdrop-blur-3xl ${user.theme === 'dark' ? 'bg-zinc-900/95 border-white/10' : 'bg-white/95 border-slate-200'}`}>
                                <div className="p-4 md:p-5 border-b border-white/5 flex justify-between items-center"><h4 className={`text-xs font-black uppercase tracking-widest ${user.theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Alerts</h4><button onClick={() => setNotifications(notifications.map(n => ({...n, unread: false})))} className="text-[10px] text-indigo-400 font-black hover:underline uppercase">Mark all read</button></div>
                                <div className="max-h-80 overflow-y-auto custom-scrollbar">
                                {notifications.length > 0 ? notifications.map((n) => (
                                    <div key={n.id} className="p-4 md:p-5 hover:bg-white/5 transition-colors border-b border-white/5 last:border-0 relative group">
                                    <p className={`text-xs mb-1.5 leading-relaxed ${n.unread ? (user.theme === 'dark' ? 'text-white font-bold' : 'text-slate-900 font-bold') : 'text-zinc-500 font-medium'}`}>{n.text}</p>
                                    <span className="text-[9px] text-zinc-600 uppercase font-black tracking-tighter">{n.time}</span>
                                    {n.unread && <div className="absolute right-5 top-1/2 -translate-y-1/2 w-1.5 h-1.5 bg-indigo-500 rounded-full shadow-[0_0_8px_#6366f1]" />}
                                    </div>
                                )) : <div className="py-10 text-center text-zinc-600 text-xs font-bold uppercase tracking-widest">No New Alerts</div>}
                                </div>
                                <button onClick={clearNotificationHistory} className="w-full py-4 text-[9px] text-rose-500/70 font-black uppercase tracking-[0.3em] hover:text-rose-500 transition-colors border-t border-white/5">Clear History</button>
                            </motion.div>)}
                        </AnimatePresence>
                        </div>
                    )}
                    <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={() => setIsCreating(true)} className="bg-indigo-600 text-white p-2.5 md:px-6 md:py-3.5 rounded-2xl font-black shadow-xl shadow-indigo-500/20 hover:bg-indigo-700 transition-all uppercase text-xs tracking-widest"><Plus className="md:mr-2 inline" size={20} /><span className="hidden md:inline">Create</span></motion.button>
                </div>
            </div>

            {/* SEARCH BAR (Full width on mobile) */}
            <div className="relative group w-full lg:max-w-md">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500 group-focus-within:text-indigo-400" size={18} />
                <input type="text" placeholder="Search projects..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                  className={`border text-white pl-12 pr-4 py-3 md:py-3.5 rounded-2xl outline-none focus:border-indigo-500/50 w-full transition-all ${user.theme === 'dark' ? 'bg-white/5 border-white/10' : 'bg-slate-100 border-slate-200 text-slate-900'}`}
                />
            </div>
          </header>

          <AnimatePresence mode="wait">
            {activeTab === "settings" ? (
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className={`rounded-[2rem] md:rounded-[3rem] border p-6 md:p-12 shadow-2xl ${user.theme === 'dark' ? 'bg-white/5 border-white/5' : 'bg-white border-slate-200'}`}>
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 md:gap-12">
                  <div className="lg:col-span-2 space-y-8">
                    <section>
                      <h3 className={`text-xl font-black mb-6 flex items-center gap-2 ${user.theme === 'dark' ? 'text-white' : 'text-slate-900'}`}><User size={20} className="text-indigo-500"/> Profile Information</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2"><label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest ml-1">Full Name</label>
                        <input type="text" value={user.name} onChange={(e) => setUser({...user, name: e.target.value})} className={`w-full p-4 rounded-2xl border outline-none focus:border-indigo-500 transition-all font-bold ${user.theme === 'dark' ? 'bg-black/20 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`} /></div>
                        <div className="space-y-2"><label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest ml-1">Email</label>
                        <input type="email" value={user.email} disabled className={`w-full p-4 rounded-2xl border opacity-50 cursor-not-allowed ${user.theme === 'dark' ? 'bg-black/20 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`} /></div>
                        <div className="md:col-span-2 space-y-2"><label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest ml-1">Bio</label>
                        <textarea rows="3" value={user.bio} onChange={(e) => setUser({...user, bio: e.target.value})} className={`w-full p-4 rounded-2xl border outline-none focus:border-indigo-500 transition-all font-bold resize-none ${user.theme === 'dark' ? 'bg-black/20 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`} /></div>
                      </div>
                    </section>
                    <div className="pt-6 border-t border-white/5 flex flex-wrap items-center gap-4">
                      <button onClick={handleUpdateSettings} className="w-full md:w-auto bg-indigo-600 text-white px-8 py-4 rounded-2xl font-black flex items-center justify-center gap-2 hover:bg-indigo-700 shadow-xl transition-all">{isSaving ? <LoaderIcon className="animate-spin" size={18}/> : <Save size={18} />} Save Changes</button>
                      {saveSuccess && <span className="text-emerald-500 font-bold flex items-center gap-1 animate-bounce"><CheckCircle2 size={16}/> Saved!</span>}
                    </div>
                  </div>
                  <div className={`p-6 md:p-8 rounded-[2rem] space-y-8 ${user.theme === 'dark' ? 'bg-white/5' : 'bg-slate-50'}`}>
                    <section className="space-y-6">
                      <h4 className={`text-xs font-black uppercase tracking-widest flex items-center gap-2 ${user.theme === 'dark' ? 'text-zinc-400' : 'text-slate-600'}`}><SlidersHorizontal size={14} /> Preferences</h4>
                      <div className="flex items-center justify-between p-4 bg-black/10 rounded-2xl">
                        <div className="flex items-center gap-3">{user.theme === 'dark' ? <Moon size={18} className="text-indigo-400" /> : <Sun size={18} className="text-amber-500" />}<span className={`text-sm font-bold ${user.theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Dark Theme</span></div>
                        <button onClick={() => setUser({...user, theme: user.theme === 'dark' ? 'light' : 'dark'})} className={`w-12 h-6 rounded-full relative transition-colors ${user.theme === 'dark' ? 'bg-indigo-600' : 'bg-zinc-300'}`}><div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${user.theme === 'dark' ? 'left-7' : 'left-1'}`} /></button>
                      </div>
                      <div className="flex items-center justify-between p-4 bg-black/10 rounded-2xl">
                        <div className="flex items-center gap-3"><Bell size={18} className="text-indigo-400" /><span className={`text-sm font-bold ${user.theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Notifications</span></div>
                        <button onClick={() => setUser({...user, notifications: !user.notifications})} className={`w-12 h-6 rounded-full relative transition-colors ${user.notifications ? 'bg-indigo-600' : 'bg-zinc-300'}`}><div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${user.notifications ? 'left-7' : 'left-1'}`} /></button>
                      </div>
                    </section>
                  </div>
                </div>
              </motion.div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
                {filteredBoards.map((board, index) => (
                  <motion.div layout initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} key={board._id} onClick={() => navigate(`/boards/${board._id}`)} className={`group p-6 md:p-8 rounded-[2rem] border hover:border-indigo-500/50 cursor-pointer transition-all relative overflow-hidden ${user.theme === 'dark' ? 'bg-white/5 border-white/5 hover:bg-white/[0.08]' : 'bg-white border-slate-200 hover:shadow-xl'}`}>
                    <div className="absolute top-0 left-0 w-2 h-full bg-indigo-600 opacity-0 group-hover:opacity-100 transition-all shadow-[0_0_15px_#4f46e5]" />
                    <div className="flex justify-between items-start mb-8"><div className={`p-3 rounded-2xl group-hover:bg-indigo-500/10 transition-colors ${user.theme === 'dark' ? 'bg-white/5' : 'bg-slate-50'}`}><LayoutIcon className="text-zinc-500 group-hover:text-indigo-400" size={24} /></div><ChevronRight className="text-zinc-600 group-hover:text-indigo-400 transition-all group-hover:translate-x-1" size={20} /></div>
                    <h3 className={`text-xl font-black mb-2 group-hover:text-indigo-400 transition-colors uppercase tracking-tight italic ${user.theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>{board.title}</h3>
                    <div className="flex items-center gap-2 text-[10px] font-black text-zinc-500 uppercase tracking-tighter"><Zap size={12} className="text-amber-400" /> Active Workspace</div>
                  </motion.div>
                ))}
              </div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* CREATE MODAL */}
      <AnimatePresence>
        {isCreating && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/80 backdrop-blur-md z-[100] flex items-center justify-center p-4">
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} className={`rounded-[2.5rem] p-8 md:p-10 w-full max-w-md shadow-2xl border ${user.theme === 'dark' ? 'bg-[#09090b] border-white/10' : 'bg-white border-slate-200'}`}>
              <div className="flex justify-between items-center mb-8"><h3 className={`text-2xl font-black tracking-tight uppercase italic ${user.theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>New Project</h3><button onClick={() => setIsCreating(false)} className="text-zinc-500 hover:text-rose-500 transition-colors"><X size={24} /></button></div>
              <form onSubmit={createBoard} className="space-y-6">
                <div className="space-y-2"><label className="text-[10px] font-black text-zinc-500 uppercase tracking-[0.2em] ml-1">Board Title</label><input autoFocus type="text" placeholder="e.g. Portfolio" value={title} onChange={(e) => setTitle(e.target.value)} className={`w-full p-4 border-2 rounded-2xl outline-none focus:border-indigo-500 font-bold ${user.theme === 'dark' ? 'bg-white/5 border-white/5 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`}/></div>
                <button type="submit" className="w-full bg-indigo-600 text-white font-black py-5 rounded-3xl shadow-xl shadow-indigo-100 hover:bg-indigo-700 transition-all uppercase tracking-widest text-sm">Initialize</button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

const LoaderIcon = ({ size, className }) => <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }} className={className}><Zap size={size} /></motion.div>;

export default Dashboard;