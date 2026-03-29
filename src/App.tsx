import { useState, useEffect, useMemo, type FormEvent } from 'react';
import { format, startOfToday, parseISO, isSameDay } from 'date-fns';
import { 
  Lock, 
  Unlock, 
  Calendar, 
  Plus, 
  ChevronLeft, 
  ChevronRight, 
  Save, 
  CheckCircle2, 
  Circle, 
  Settings,
  History,
  LogOut,
  Bell,
  Quote
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { db } from './db';
import type { JournalEntry, Goal } from './types';
import { cn } from './lib/utils';

const DEFAULT_GOALS: Goal[] = [
  { id: '1', outcome: '', purpose: '', plan: '', time: '', duration: '', done: false },
  { id: '2', outcome: '', purpose: '', plan: '', time: '', duration: '', done: false },
];

const EMPTY_ENTRY = (date: Date): JournalEntry => ({
  id: format(date, 'yyyy-MM-dd'),
  date: format(date, 'yyyy-MM-dd'),
  quote: "Stand up to your obstacles and do something about them. You will find that they haven’t half the strength you think they have” – Book: Power of Positive Thinking",
  gratefulFor: '',
  affirmations: '',
  goals: JSON.parse(JSON.stringify(DEFAULT_GOALS)),
  otherNotes: '',
  lessonsLearned: '',
  wins: ['', '', ''],
  bestQuestionsDone: false,
  createdAt: Date.now(),
  updatedAt: Date.now(),
});

export default function App() {
  const [masterKey, setMasterKey] = useState<string | null>(localStorage.getItem('journal_master_key'));
  const [isLocked, setIsLocked] = useState(true);
  const [currentDate, setCurrentDate] = useState(startOfToday());
  const [entry, setEntry] = useState<JournalEntry | null>(null);
  const [history, setHistory] = useState<JournalEntry[]>([]);
  const [view, setView] = useState<'journal' | 'history' | 'settings'>('journal');
  const [isSaving, setIsSaving] = useState(false);
  const [notificationStatus, setNotificationStatus] = useState<NotificationPermission>('default');

  useEffect(() => {
    if (masterKey) {
      setIsLocked(false);
      loadEntry(currentDate);
      loadHistory();
    }
  }, [masterKey]);

  useEffect(() => {
    if ("Notification" in window) {
      setNotificationStatus(Notification.permission);
    }
  }, []);

  const loadEntry = async (date: Date) => {
    if (!masterKey) return;
    const id = format(date, 'yyyy-MM-dd');
    const existing = await db.getEntry(id, masterKey);
    setEntry(existing || EMPTY_ENTRY(date));
  };

  const loadHistory = async () => {
    if (!masterKey) return;
    const all = await db.getAllEntries(masterKey);
    setHistory(all);
  };

  const saveEntry = async () => {
    if (!entry || !masterKey) return;
    setIsSaving(true);
    try {
      const toSave = { ...entry, updatedAt: Date.now() };
      await db.saveEntry(toSave, masterKey);
      setEntry(toSave);
      loadHistory();
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('journal_master_key');
    setMasterKey(null);
    setIsLocked(true);
    setEntry(null);
    setHistory([]);
  };

  const requestNotifications = async () => {
    const permission = await Notification.requestPermission();
    setNotificationStatus(permission);
    if (permission === 'granted') {
      // In a real app, we'd schedule this via a service worker
      console.log('Notifications granted');
    }
  };

  if (isLocked) {
    return <LockScreen onUnlock={(key) => {
      localStorage.setItem('journal_master_key', key);
      setMasterKey(key);
    }} />;
  }

  return (
    <div className="min-h-screen bg-[#FDFCFB] text-slate-800 font-sans selection:bg-orange-100 pb-20">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-slate-100 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-orange-500 rounded-lg flex items-center justify-center text-white shadow-lg shadow-orange-200">
            <Quote size={18} />
          </div>
          <h1 className="font-bold text-lg tracking-tight">PowerDay</h1>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setView('history')}
            className={cn("p-2 rounded-full transition-colors", view === 'history' ? "bg-orange-50 text-orange-600" : "text-slate-400 hover:bg-slate-50")}
          >
            <History size={20} />
          </button>
          <button 
            onClick={() => setView('settings')}
            className={cn("p-2 rounded-full transition-colors", view === 'settings' ? "bg-orange-50 text-orange-600" : "text-slate-400 hover:bg-slate-50")}
          >
            <Settings size={20} />
          </button>
          <button 
            onClick={handleLogout}
            className="p-2 text-slate-400 hover:bg-slate-50 rounded-full transition-colors"
          >
            <LogOut size={20} />
          </button>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-6">
        <AnimatePresence mode="wait">
          {view === 'journal' && (
            <motion.div
              key="journal"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-8"
            >
              {/* Date Navigation */}
              <div className="flex items-center justify-between bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                <button 
                  onClick={() => {
                    const prev = new Date(currentDate);
                    prev.setDate(prev.getDate() - 1);
                    setCurrentDate(prev);
                    loadEntry(prev);
                  }}
                  className="p-2 hover:bg-slate-50 rounded-xl transition-colors text-slate-400"
                >
                  <ChevronLeft size={20} />
                </button>
                <div className="text-center">
                  <div className="text-xs font-semibold uppercase tracking-widest text-slate-400 mb-0.5">
                    {format(currentDate, 'EEEE')}
                  </div>
                  <div className="font-bold text-lg">
                    {format(currentDate, 'MMMM d, yyyy')}
                  </div>
                </div>
                <button 
                  onClick={() => {
                    const next = new Date(currentDate);
                    next.setDate(next.getDate() + 1);
                    setCurrentDate(next);
                    loadEntry(next);
                  }}
                  className="p-2 hover:bg-slate-50 rounded-xl transition-colors text-slate-400"
                >
                  <ChevronRight size={20} />
                </button>
              </div>

              {entry && (
                <div className="space-y-10">
                  {/* Quote Section */}
                  <section className="relative p-6 bg-slate-900 rounded-3xl text-white overflow-hidden shadow-xl">
                    <div className="absolute top-0 right-0 p-4 opacity-10">
                      <Quote size={80} />
                    </div>
                    <p className="relative z-10 italic text-lg leading-relaxed font-serif opacity-90">
                      "{entry.quote}"
                    </p>
                  </section>

                  {/* Morning Section */}
                  <section className="space-y-4">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-1.5 h-6 bg-orange-400 rounded-full" />
                      <h2 className="font-bold text-xl">Self-Care for the Morning</h2>
                    </div>
                    <div className="grid gap-4">
                      <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 space-y-2">
                        <label className="text-xs font-bold uppercase tracking-wider text-slate-400">Grateful for:</label>
                        <textarea 
                          value={entry.gratefulFor}
                          onChange={(e) => setEntry({ ...entry, gratefulFor: e.target.value })}
                          placeholder="What are you thankful for today?"
                          className="w-full bg-transparent border-none focus:ring-0 p-0 text-slate-700 placeholder:text-slate-300 resize-none min-h-[60px]"
                        />
                      </div>
                      <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 space-y-2">
                        <label className="text-xs font-bold uppercase tracking-wider text-slate-400">Affirmations:</label>
                        <textarea 
                          value={entry.affirmations}
                          onChange={(e) => setEntry({ ...entry, affirmations: e.target.value })}
                          placeholder="I am..."
                          className="w-full bg-transparent border-none focus:ring-0 p-0 text-slate-700 placeholder:text-slate-300 resize-none min-h-[60px]"
                        />
                      </div>
                    </div>
                  </section>

                  {/* Goals Section */}
                  <section className="space-y-4">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-1.5 h-6 bg-blue-400 rounded-full" />
                      <h2 className="font-bold text-xl">Daily Outcome-Based Goals</h2>
                    </div>
                    <div className="space-y-4">
                      {entry.goals.map((goal, idx) => (
                        <div key={goal.id} className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                          <div className="bg-slate-50 px-5 py-2 border-b border-slate-100 flex items-center justify-between">
                            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Outcome #{idx + 1}</span>
                            <button 
                              onClick={() => {
                                const newGoals = [...entry.goals];
                                newGoals[idx].done = !newGoals[idx].done;
                                setEntry({ ...entry, goals: newGoals });
                              }}
                              className={cn("flex items-center gap-1.5 text-xs font-bold px-2 py-1 rounded-lg transition-colors", 
                                goal.done ? "bg-green-100 text-green-700" : "bg-slate-200 text-slate-500")}
                            >
                              {goal.done ? <CheckCircle2 size={14} /> : <Circle size={14} />}
                              {goal.done ? "DONE" : "DO"}
                            </button>
                          </div>
                          <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-slate-400 uppercase">Articulate Outcome:</label>
                              <input 
                                value={goal.outcome}
                                onChange={(e) => {
                                  const newGoals = [...entry.goals];
                                  newGoals[idx].outcome = e.target.value;
                                  setEntry({ ...entry, goals: newGoals });
                                }}
                                className="w-full bg-transparent border-none focus:ring-0 p-0 text-sm font-medium"
                                placeholder="What's the goal?"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-slate-400 uppercase">Purpose:</label>
                              <input 
                                value={goal.purpose}
                                onChange={(e) => {
                                  const newGoals = [...entry.goals];
                                  newGoals[idx].purpose = e.target.value;
                                  setEntry({ ...entry, goals: newGoals });
                                }}
                                className="w-full bg-transparent border-none focus:ring-0 p-0 text-sm"
                                placeholder="Why this matters?"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-slate-400 uppercase">Plan:</label>
                              <input 
                                value={goal.plan}
                                onChange={(e) => {
                                  const newGoals = [...entry.goals];
                                  newGoals[idx].plan = e.target.value;
                                  setEntry({ ...entry, goals: newGoals });
                                }}
                                className="w-full bg-transparent border-none focus:ring-0 p-0 text-sm"
                                placeholder="How will you do it?"
                              />
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <div className="space-y-1">
                                <label className="text-[10px] font-bold text-slate-400 uppercase">Time:</label>
                                <input 
                                  value={goal.time}
                                  onChange={(e) => {
                                    const newGoals = [...entry.goals];
                                    newGoals[idx].time = e.target.value;
                                    setEntry({ ...entry, goals: newGoals });
                                  }}
                                  className="w-full bg-transparent border-none focus:ring-0 p-0 text-sm"
                                  placeholder="When?"
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="text-[10px] font-bold text-slate-400 uppercase">Duration:</label>
                                <input 
                                  value={goal.duration}
                                  onChange={(e) => {
                                    const newGoals = [...entry.goals];
                                    newGoals[idx].duration = e.target.value;
                                    setEntry({ ...entry, goals: newGoals });
                                  }}
                                  className="w-full bg-transparent border-none focus:ring-0 p-0 text-sm"
                                  placeholder="How long?"
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>

                  {/* Notes Section */}
                  <section className="space-y-4">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-1.5 h-6 bg-purple-400 rounded-full" />
                      <h2 className="font-bold text-xl">Other Notes and Memories</h2>
                    </div>
                    <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100">
                      <textarea 
                        value={entry.otherNotes}
                        onChange={(e) => setEntry({ ...entry, otherNotes: e.target.value })}
                        placeholder="Capture thoughts, ideas, or special moments..."
                        className="w-full bg-transparent border-none focus:ring-0 p-0 text-slate-700 placeholder:text-slate-300 resize-none min-h-[120px]"
                      />
                    </div>
                  </section>

                  {/* Evening Section */}
                  <section className="space-y-4">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-1.5 h-6 bg-indigo-400 rounded-full" />
                      <h2 className="font-bold text-xl">Self-Care for the Evening</h2>
                    </div>
                    <div className="grid gap-4">
                      <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 space-y-2">
                        <label className="text-xs font-bold uppercase tracking-wider text-slate-400">Lessons Learned:</label>
                        <textarea 
                          value={entry.lessonsLearned}
                          onChange={(e) => setEntry({ ...entry, lessonsLearned: e.target.value })}
                          placeholder="What did today teach you?"
                          className="w-full bg-transparent border-none focus:ring-0 p-0 text-slate-700 placeholder:text-slate-300 resize-none min-h-[60px]"
                        />
                      </div>
                      <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 space-y-4">
                        <label className="text-xs font-bold uppercase tracking-wider text-slate-400">Amazing Wins:</label>
                        <div className="space-y-3">
                          {entry.wins.map((win, i) => (
                            <div key={i} className="flex items-center gap-3">
                              <span className="flex-shrink-0 w-6 h-6 rounded-full bg-indigo-50 text-indigo-500 flex items-center justify-center text-xs font-bold">{i + 1}</span>
                              <input 
                                value={win}
                                onChange={(e) => {
                                  const newWins = [...entry.wins];
                                  newWins[i] = e.target.value;
                                  setEntry({ ...entry, wins: newWins });
                                }}
                                className="w-full bg-transparent border-none focus:ring-0 p-0 text-sm"
                                placeholder="A win from today..."
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                      <button 
                        onClick={() => setEntry({ ...entry, bestQuestionsDone: !entry.bestQuestionsDone })}
                        className={cn("w-full p-5 rounded-2xl shadow-sm border transition-all flex items-center justify-between group", 
                          entry.bestQuestionsDone ? "bg-green-50 border-green-100 text-green-700" : "bg-white border-slate-100 text-slate-600")}
                      >
                        <span className="font-bold text-sm">Did I do my best questions?</span>
                        {entry.bestQuestionsDone ? (
                          <CheckCircle2 className="text-green-500" />
                        ) : (
                          <Circle className="text-slate-200 group-hover:text-slate-300" />
                        )}
                      </button>
                    </div>
                  </section>
                </div>
              )}
            </motion.div>
          )}

          {view === 'history' && (
            <motion.div
              key="history"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-2xl">Journal History</h2>
                <button 
                  onClick={() => setView('journal')}
                  className="text-sm font-bold text-orange-500"
                >
                  Back to Today
                </button>
              </div>
              
              <div className="grid gap-4">
                {history.length === 0 ? (
                  <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-slate-200">
                    <History className="mx-auto text-slate-200 mb-4" size={48} />
                    <p className="text-slate-400 font-medium">No entries yet. Start writing!</p>
                  </div>
                ) : (
                  history.map((h) => (
                    <button 
                      key={h.id}
                      onClick={() => {
                        setCurrentDate(parseISO(h.date));
                        setEntry(h);
                        setView('journal');
                      }}
                      className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 text-left hover:border-orange-200 transition-colors group"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">{format(parseISO(h.date), 'EEEE')}</span>
                        <span className="text-xs font-bold text-slate-300">{format(h.updatedAt, 'h:mm a')}</span>
                      </div>
                      <div className="font-bold text-lg group-hover:text-orange-600 transition-colors">{format(parseISO(h.date), 'MMMM d, yyyy')}</div>
                      <div className="mt-2 text-sm text-slate-500 line-clamp-1 italic">
                        {h.gratefulFor || "No morning notes..."}
                      </div>
                    </button>
                  ))
                )}
              </div>
            </motion.div>
          )}

          {view === 'settings' && (
            <motion.div
              key="settings"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-2xl">Settings</h2>
                <button 
                  onClick={() => setView('journal')}
                  className="text-sm font-bold text-orange-500"
                >
                  Back to Today
                </button>
              </div>

              <div className="bg-white rounded-3xl shadow-sm border border-slate-100 divide-y divide-slate-50">
                <div className="p-6 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-blue-50 text-blue-500 rounded-xl flex items-center justify-center">
                      <Bell size={20} />
                    </div>
                    <div>
                      <div className="font-bold">Daily Reminders</div>
                      <div className="text-xs text-slate-400">Get prompted to journal daily</div>
                    </div>
                  </div>
                  <button 
                    onClick={requestNotifications}
                    className={cn("px-4 py-2 rounded-xl text-xs font-bold transition-all", 
                      notificationStatus === 'granted' ? "bg-green-50 text-green-600" : "bg-blue-500 text-white shadow-lg shadow-blue-200")}
                  >
                    {notificationStatus === 'granted' ? "ENABLED" : "ENABLE"}
                  </button>
                </div>
                <div className="p-6 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-orange-50 text-orange-500 rounded-xl flex items-center justify-center">
                      <Lock size={20} />
                    </div>
                    <div>
                      <div className="font-bold">Privacy & Encryption</div>
                      <div className="text-xs text-slate-400">Your data is encrypted locally</div>
                    </div>
                  </div>
                  <div className="text-xs font-bold text-green-500 bg-green-50 px-3 py-1 rounded-full">SECURE</div>
                </div>
              </div>

              <div className="bg-slate-900 p-6 rounded-3xl text-white">
                <h3 className="font-bold mb-2">About PowerDay</h3>
                <p className="text-sm text-slate-400 leading-relaxed">
                  PowerDay is a private-first journal designed to help you focus on what matters. 
                  All your data is stored on your device and encrypted with your master key. 
                  We never see your entries.
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Floating Action Button / Save */}
      <div className="fixed bottom-6 right-6 z-40">
        <button 
          onClick={saveEntry}
          disabled={isSaving || !entry}
          className={cn(
            "w-14 h-14 rounded-2xl flex items-center justify-center text-white shadow-2xl transition-all active:scale-95 disabled:opacity-50",
            isSaving ? "bg-slate-400" : "bg-orange-500 hover:bg-orange-600 shadow-orange-200"
          )}
        >
          {isSaving ? (
            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            <Save size={24} />
          )}
        </button>
      </div>

      {/* Bottom Nav (Mobile) */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur-md border-t border-slate-100 px-6 py-3 flex items-center justify-around z-30 md:hidden">
        <button 
          onClick={() => setView('journal')}
          className={cn("flex flex-col items-center gap-1", view === 'journal' ? "text-orange-500" : "text-slate-300")}
        >
          <Plus size={24} />
          <span className="text-[10px] font-bold uppercase tracking-widest">Today</span>
        </button>
        <button 
          onClick={() => setView('history')}
          className={cn("flex flex-col items-center gap-1", view === 'history' ? "text-orange-500" : "text-slate-300")}
        >
          <History size={24} />
          <span className="text-[10px] font-bold uppercase tracking-widest">History</span>
        </button>
        <button 
          onClick={() => setView('settings')}
          className={cn("flex flex-col items-center gap-1", view === 'settings' ? "text-orange-500" : "text-slate-300")}
        >
          <Settings size={24} />
          <span className="text-[10px] font-bold uppercase tracking-widest">Settings</span>
        </button>
      </nav>
    </div>
  );
}

function LockScreen({ onUnlock }: { onUnlock: (key: string) => void }) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (pin.length >= 4) {
      onUnlock(pin);
    } else {
      setError(true);
      setTimeout(() => setError(false), 500);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-6">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-sm space-y-8 text-center"
      >
        <div className="mx-auto w-20 h-20 bg-orange-500 rounded-3xl flex items-center justify-center text-white shadow-2xl shadow-orange-500/20">
          <Lock size={40} />
        </div>
        
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-white tracking-tight">PowerDay</h1>
          <p className="text-slate-400 text-sm">Enter your master key to unlock your journal</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input 
            type="password"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            placeholder="PIN or Password"
            className={cn(
              "w-full bg-slate-800 border-none rounded-2xl p-4 text-center text-white text-xl tracking-[0.5em] focus:ring-2 focus:ring-orange-500 transition-all placeholder:tracking-normal placeholder:text-slate-600",
              error && "animate-shake bg-red-900/20"
            )}
            autoFocus
          />
          <button 
            type="submit"
            className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold py-4 rounded-2xl shadow-xl shadow-orange-500/10 transition-all active:scale-[0.98]"
          >
            Unlock Journal
          </button>
        </form>

        <div className="pt-8">
          <p className="text-[10px] text-slate-500 uppercase tracking-[0.2em] font-bold">
            End-to-End Encrypted & Offline First
          </p>
        </div>
      </motion.div>
    </div>
  );
}
