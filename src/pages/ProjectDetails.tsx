import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { doc, getDoc, updateDoc, collection, query, where, onSnapshot, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../contexts/AuthContext';
import { Clock, Play, Square, Pause, Save, ArrowLeft, FileText, Printer, Calculator } from 'lucide-react';
import { differenceInSeconds } from 'date-fns';

export function ProjectDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const [project, setProject] = useState<any>(null);
  const [client, setClient] = useState<any>(null);
  const [timeEntries, setTimeEntries] = useState<any[]>([]);
  
  // Timer State
  const [isTracking, setIsTracking] = useState(false);
  const [startTime, setStartTime] = useState<Date | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Printing Calculator State
  const [printCalc, setPrintCalc] = useState({
    cardSize: '5x7',
    paperType: 'Matte 300gsm',
    printingColor: 'Full Color',
    numberOfCards: 100,
    envelopeIncluded: true,
    foilEmboss: false,
    printingCostPerCard: 1.5,
  });

  useEffect(() => {
    if (!id || !user) return;

    const fetchProject = async () => {
      const docRef = doc(db, 'projects', id);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const pData = docSnap.data();
        setProject({ id: docSnap.id, ...pData });
        
        if (pData.clientId) {
          const cSnap = await getDoc(doc(db, 'clients', pData.clientId));
          if (cSnap.exists()) setClient({ id: cSnap.id, ...cSnap.data() });
        }
      }
    };
    fetchProject();

    const q = query(collection(db, 'timeEntries'), where('projectId', '==', id));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setTimeEntries(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
    });

    return () => unsubscribe();
  }, [id, user]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isTracking && startTime) {
      interval = setInterval(() => {
        setElapsedSeconds(differenceInSeconds(new Date(), startTime));
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isTracking, startTime]);

  const handleStartTimer = () => {
    setStartTime(new Date());
    setIsTracking(true);
    setElapsedSeconds(0);
  };

  const handleStopTimer = async () => {
    if (!isTracking || !startTime || !user) return;
    
    const endTime = new Date();
    const duration = differenceInSeconds(endTime, startTime);
    
    try {
      await addDoc(collection(db, 'timeEntries'), {
        projectId: id,
        startTime: startTime.toISOString(),
        endTime: endTime.toISOString(),
        durationSeconds: duration,
        billable: true,
        createdBy: user.uid
      });
      setIsTracking(false);
      setStartTime(null);
      setElapsedSeconds(0);
    } catch (error) {
      console.error("Error saving time entry:", error);
    }
  };

  const formatTime = (totalSeconds: number) => {
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const totalTrackedSeconds = timeEntries.reduce((acc, entry) => acc + (entry.durationSeconds || 0), 0);
  const totalTrackedHours = totalTrackedSeconds / 3600;
  const designCost = totalTrackedHours * (profile?.hourlyRate || 50);

  // Printing Calc Logic
  const totalPrintingCost = printCalc.numberOfCards * printCalc.printingCostPerCard;
  const envelopeCost = printCalc.envelopeIncluded ? printCalc.numberOfCards * 0.5 : 0;
  const foilCost = printCalc.foilEmboss ? printCalc.numberOfCards * 0.8 : 0;
  const finalPrintingCost = totalPrintingCost + envelopeCost + foilCost;
  const finalCustomerPrice = designCost + finalPrintingCost + (finalPrintingCost * 0.3); // 30% margin on print

  if (!project) return <div>Loading...</div>;

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex items-center gap-4">
        <button onClick={() => navigate('/projects')} className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors">
          <ArrowLeft className="h-5 w-5 text-zinc-500" />
        </button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
            {project.name}
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            {client?.name} • {project.type}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm">
            <h3 className="text-lg font-semibold mb-4 text-zinc-900 dark:text-zinc-100">Project Details</h3>
            <p className="text-zinc-600 dark:text-zinc-400 whitespace-pre-wrap">{project.description}</p>
            
            <div className="mt-6 grid grid-cols-2 gap-4">
              <div className="p-4 bg-zinc-50 dark:bg-zinc-800/50 rounded-xl border border-zinc-200 dark:border-zinc-700">
                <div className="text-sm text-zinc-500 dark:text-zinc-400 mb-1">Status</div>
                <div className="font-medium text-zinc-900 dark:text-zinc-100">{project.status}</div>
              </div>
              <div className="p-4 bg-zinc-50 dark:bg-zinc-800/50 rounded-xl border border-zinc-200 dark:border-zinc-700">
                <div className="text-sm text-zinc-500 dark:text-zinc-400 mb-1">Deadline</div>
                <div className="font-medium text-zinc-900 dark:text-zinc-100">
                  {project.deadline ? new Date(project.deadline).toLocaleDateString() : 'None'}
                </div>
              </div>
              <div className="p-4 bg-zinc-50 dark:bg-zinc-800/50 rounded-xl border border-zinc-200 dark:border-zinc-700">
                <div className="text-sm text-zinc-500 dark:text-zinc-400 mb-1">Difficulty</div>
                <div className="font-medium text-zinc-900 dark:text-zinc-100">{project.difficulty}</div>
              </div>
              <div className="p-4 bg-zinc-50 dark:bg-zinc-800/50 rounded-xl border border-zinc-200 dark:border-zinc-700">
                <div className="text-sm text-zinc-500 dark:text-zinc-400 mb-1">Estimated Hours</div>
                <div className="font-medium text-zinc-900 dark:text-zinc-100">{project.estimatedHours}h</div>
              </div>
            </div>
          </div>

          {project.type === 'Wedding Card' && (
            <div className="bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm">
              <div className="flex items-center gap-2 mb-6 text-indigo-600 dark:text-indigo-400">
                <Printer className="h-5 w-5" />
                <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">Printing Calculator</h3>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Number of Cards</label>
                  <input
                    type="number"
                    value={printCalc.numberOfCards}
                    onChange={e => setPrintCalc({ ...printCalc, numberOfCards: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-zinc-900 dark:text-zinc-100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Base Cost per Card ($)</label>
                  <input
                    type="number" step="0.1"
                    value={printCalc.printingCostPerCard}
                    onChange={e => setPrintCalc({ ...printCalc, printingCostPerCard: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-zinc-900 dark:text-zinc-100"
                  />
                </div>
                <div className="flex items-center gap-2 mt-4">
                  <input
                    type="checkbox" id="env"
                    checked={printCalc.envelopeIncluded}
                    onChange={e => setPrintCalc({ ...printCalc, envelopeIncluded: e.target.checked })}
                    className="rounded border-zinc-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <label htmlFor="env" className="text-sm text-zinc-700 dark:text-zinc-300">Include Envelopes (+$0.50/ea)</label>
                </div>
                <div className="flex items-center gap-2 mt-4">
                  <input
                    type="checkbox" id="foil"
                    checked={printCalc.foilEmboss}
                    onChange={e => setPrintCalc({ ...printCalc, foilEmboss: e.target.checked })}
                    className="rounded border-zinc-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <label htmlFor="foil" className="text-sm text-zinc-700 dark:text-zinc-300">Foil / Emboss (+$0.80/ea)</label>
                </div>
              </div>

              <div className="bg-zinc-50 dark:bg-zinc-800/50 p-4 rounded-xl border border-zinc-200 dark:border-zinc-700 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-zinc-500 dark:text-zinc-400">Design Cost (Tracked):</span>
                  <span className="font-medium text-zinc-900 dark:text-zinc-100">${designCost.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-zinc-500 dark:text-zinc-400">Printing Cost:</span>
                  <span className="font-medium text-zinc-900 dark:text-zinc-100">${finalPrintingCost.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-lg font-bold pt-2 border-t border-zinc-200 dark:border-zinc-700 mt-2">
                  <span className="text-zinc-900 dark:text-zinc-100">Suggested Price (w/ Margin):</span>
                  <span className="text-emerald-600 dark:text-emerald-400">${finalCustomerPrice.toFixed(2)}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <div className="bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm text-center">
            <h3 className="text-lg font-semibold mb-6 text-zinc-900 dark:text-zinc-100">Time Tracker</h3>
            
            <div className="text-5xl font-mono font-light tracking-tight text-zinc-900 dark:text-zinc-100 mb-8">
              {isTracking ? formatTime(elapsedSeconds) : formatTime(totalTrackedSeconds)}
            </div>

            <div className="flex justify-center gap-4">
              {!isTracking ? (
                <button
                  onClick={handleStartTimer}
                  className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3 rounded-xl font-medium transition-colors w-full justify-center"
                >
                  <Play className="h-5 w-5" />
                  Start Timer
                </button>
              ) : (
                <button
                  onClick={handleStopTimer}
                  className="flex items-center gap-2 bg-rose-600 hover:bg-rose-700 text-white px-6 py-3 rounded-xl font-medium transition-colors w-full justify-center"
                >
                  <Square className="h-5 w-5" />
                  Stop Timer
                </button>
              )}
            </div>
            
            <div className="mt-6 text-sm text-zinc-500 dark:text-zinc-400">
              Total Tracked: {formatTime(totalTrackedSeconds)}
            </div>
          </div>

          <div className="bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm">
            <h3 className="text-lg font-semibold mb-4 text-zinc-900 dark:text-zinc-100">Time Entries</h3>
            <div className="space-y-3 max-h-60 overflow-y-auto">
              {timeEntries.map(entry => (
                <div key={entry.id} className="flex justify-between items-center p-3 bg-zinc-50 dark:bg-zinc-800/50 rounded-lg border border-zinc-200 dark:border-zinc-700">
                  <div className="text-sm text-zinc-600 dark:text-zinc-400">
                    {new Date(entry.startTime).toLocaleDateString()}
                  </div>
                  <div className="font-mono text-sm font-medium text-zinc-900 dark:text-zinc-100">
                    {formatTime(entry.durationSeconds)}
                  </div>
                </div>
              ))}
              {timeEntries.length === 0 && (
                <div className="text-sm text-zinc-500 dark:text-zinc-400 text-center py-4">
                  No time tracked yet.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
