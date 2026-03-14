import { useState, useEffect } from 'react';
import { collection, query, onSnapshot, addDoc, orderBy } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../contexts/AuthContext';
import { Plus, Search, FileText, Download, Sparkles } from 'lucide-react';
import { GoogleGenAI } from '@google/genai';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export function Quotes() {
  const { user } = useAuth();
  const [quotes, setQuotes] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [generatedQuote, setGeneratedQuote] = useState('');

  useEffect(() => {
    if (!user) return;
    
    const unsubQuotes = onSnapshot(query(collection(db, 'quotes'), orderBy('createdAt', 'desc')), (snapshot) => {
      setQuotes(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    const unsubProjects = onSnapshot(query(collection(db, 'projects')), (snapshot) => {
      setProjects(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    const unsubClients = onSnapshot(query(collection(db, 'clients')), (snapshot) => {
      setClients(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    return () => {
      unsubQuotes();
      unsubProjects();
      unsubClients();
    };
  }, [user]);

  const handleGenerateQuote = async () => {
    if (!selectedProjectId || !user) return;
    
    const project = projects.find(p => p.id === selectedProjectId);
    const client = clients.find(c => c.id === project?.clientId);
    
    if (!project || !client) return;

    setIsGenerating(true);
    
    try {
      const prompt = `
        Generate a professional quotation for a design project.
        
        Client Name: ${client.name}
        Project Name: ${project.name}
        Project Type: ${project.type}
        Description: ${project.description}
        Estimated Hours: ${project.estimatedHours}
        Suggested Price Range: ${project.suggestedPriceRange}
        
        Format the output as a clean, professional text document that can be directly sent to the client. Include a greeting, project breakdown, estimated costs, terms (e.g., 50% upfront), and a professional sign-off.
      `;

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
      });

      const quoteText = response.text || '';
      setGeneratedQuote(quoteText);

      // Save to Firestore
      await addDoc(collection(db, 'quotes'), {
        projectId: project.id,
        clientId: client.id,
        totalDesignCost: project.estimatedHours * 50, // Assuming $50/hr for now
        totalCost: project.estimatedHours * 50,
        status: 'Draft',
        createdAt: new Date().toISOString(),
        createdBy: user.uid
      });

    } catch (error) {
      console.error("AI Quote Generation failed:", error);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
            Quotations
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Generate and manage client quotes.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm">
            <div className="flex items-center gap-2 mb-6 text-indigo-600 dark:text-indigo-400">
              <Sparkles className="h-5 w-5" />
              <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">AI Quote Generator</h3>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Select Project</label>
                <select
                  value={selectedProjectId}
                  onChange={e => setSelectedProjectId(e.target.value)}
                  className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-zinc-900 dark:text-zinc-100"
                >
                  <option value="">Choose a project...</option>
                  {projects.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
              
              <button
                onClick={handleGenerateQuote}
                disabled={isGenerating || !selectedProjectId}
                className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl text-sm font-medium transition-colors disabled:opacity-50"
              >
                {isGenerating ? <span className="animate-spin">â</span> : <Sparkles className="h-4 w-4" />}
                Generate Quote
              </button>
            </div>
          </div>

          <div className="bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm">
            <h3 className="text-lg font-semibold mb-4 text-zinc-900 dark:text-zinc-100">Recent Quotes</h3>
            <div className="space-y-3">
              {quotes.slice(0, 5).map(quote => {
                const project = projects.find(p => p.id === quote.projectId);
                return (
                  <div key={quote.id} className="p-3 bg-zinc-50 dark:bg-zinc-800/50 rounded-lg border border-zinc-200 dark:border-zinc-700">
                    <div className="font-medium text-zinc-900 dark:text-zinc-100">{project?.name || 'Unknown Project'}</div>
                    <div className="flex justify-between items-center mt-2">
                      <span className="text-sm text-zinc-500 dark:text-zinc-400">${quote.totalCost}</span>
                      <span className="text-xs px-2 py-1 bg-indigo-100 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-400 rounded-full">
                        {quote.status}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="lg:col-span-2">
          <div className="bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm min-h-[600px] flex flex-col">
            <div className="flex items-center justify-between mb-6 pb-6 border-b border-zinc-200 dark:border-zinc-800">
              <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">Quote Preview</h3>
              {generatedQuote && (
                <button className="flex items-center gap-2 text-sm font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 transition-colors">
                  <Download className="h-4 w-4" />
                  Export PDF
                </button>
              )}
            </div>
            
            <div className="flex-1 bg-zinc-50 dark:bg-zinc-800/50 rounded-xl p-6 border border-zinc-200 dark:border-zinc-700 overflow-y-auto">
              {generatedQuote ? (
                <pre className="whitespace-pre-wrap font-sans text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
                  {generatedQuote}
                </pre>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-zinc-400 dark:text-zinc-500">
                  <FileText className="h-12 w-12 mb-4 opacity-20" />
                  <p>Select a project and generate a quote to see the preview here.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
