import React, { useState, useEffect } from 'react';
import { collection, query, onSnapshot, addDoc, orderBy } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../contexts/AuthContext';
import { Plus, Search, Clock, AlertCircle, FileText, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { GoogleGenAI } from '@google/genai';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export function Projects() {
  const { user } = useAuth();
  const [projects, setProjects] = useState<any[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [isEstimating, setIsEstimating] = useState(false);
  
  const [newProject, setNewProject] = useState({
    clientId: '',
    name: '',
    type: 'Logo',
    description: '',
    deadline: '',
    priority: 'Medium',
    difficulty: 'Medium',
    estimatedHours: 0,
    suggestedPriceRange: '',
    complexityMultiplier: 0,
    revisionLimit: 3,
    revisionsUsed: 0,
    urgentFeeMultiplier: 0,
  });

  useEffect(() => {
    if (!user) return;
    
    const qProjects = query(collection(db, 'projects'), orderBy('createdAt', 'desc'));
    const unsubProjects = onSnapshot(qProjects, (snapshot) => {
      setProjects(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    const qClients = query(collection(db, 'clients'), orderBy('createdAt', 'desc'));
    const unsubClients = onSnapshot(qClients, (snapshot) => {
      setClients(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    return () => {
      unsubProjects();
      unsubClients();
    };
  }, [user]);

  const handleEstimate = async () => {
    if (!newProject.description || !newProject.type) return;
    setIsEstimating(true);
    
    try {
      const prompt = `
        Analyze the following design project request and provide an estimation.
        Project Type: ${newProject.type}
        Description: ${newProject.description}
        
        Return a JSON object with the following keys:
        - estimatedHours (number): Estimated hours to complete.
        - difficulty (string): One of "Easy", "Medium", "Complex", "Premium".
        - suggestedPriceRange (string): e.g., "$150 - $250".
        - complexityMultiplier (number): 0 for Easy, 0.2 for Medium, 0.4 for Complex, 0.7 for Premium.
      `;

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
        }
      });

      const result = JSON.parse(response.text || '{}');
      setNewProject(prev => ({
        ...prev,
        estimatedHours: result.estimatedHours || prev.estimatedHours,
        difficulty: result.difficulty || prev.difficulty,
        suggestedPriceRange: result.suggestedPriceRange || prev.suggestedPriceRange,
        complexityMultiplier: result.complexityMultiplier || prev.complexityMultiplier,
      }));
    } catch (error) {
      console.error("AI Estimation failed:", error);
    } finally {
      setIsEstimating(false);
    }
  };

  const handleAddProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newProject.clientId || !newProject.name) return;

    try {
      await addDoc(collection(db, 'projects'), {
        ...newProject,
        status: 'Pending',
        createdAt: new Date().toISOString(),
        createdBy: user.uid
      });
      setIsAdding(false);
      setNewProject({
        clientId: '', name: '', type: 'Logo', description: '', deadline: '',
        priority: 'Medium', difficulty: 'Medium', estimatedHours: 0,
        suggestedPriceRange: '', complexityMultiplier: 0, revisionLimit: 3,
        revisionsUsed: 0, urgentFeeMultiplier: 0,
      });
    } catch (error) {
      console.error("Error adding project:", error);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
            Projects
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Manage your design projects and track progress.
          </p>
        </div>
        <button
          onClick={() => setIsAdding(true)}
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl text-sm font-medium transition-colors"
        >
          <Plus className="h-4 w-4" />
          New Project
        </button>
      </div>

      {isAdding && (
        <div className="bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm">
          <div className="flex items-center gap-2 mb-6 text-indigo-600 dark:text-indigo-400">
            <Sparkles className="h-5 w-5" />
            <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">Smart Project Creator</h3>
          </div>
          
          <form onSubmit={handleAddProject} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Project Name</label>
                  <input
                    type="text" required
                    value={newProject.name}
                    onChange={e => setNewProject({ ...newProject, name: e.target.value })}
                    className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-zinc-900 dark:text-zinc-100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Client</label>
                  <select
                    required
                    value={newProject.clientId}
                    onChange={e => setNewProject({ ...newProject, clientId: e.target.value })}
                    className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-zinc-900 dark:text-zinc-100"
                  >
                    <option value="">Select Client</option>
                    {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Project Type</label>
                  <select
                    value={newProject.type}
                    onChange={e => setNewProject({ ...newProject, type: e.target.value })}
                    className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-zinc-900 dark:text-zinc-100"
                  >
                    {["Wedding Card", "Logo", "Banner", "Social Media Post", "Flyer", "Poster", "Other"].map(t => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Deadline</label>
                  <input
                    type="datetime-local" required
                    value={newProject.deadline}
                    onChange={e => setNewProject({ ...newProject, deadline: e.target.value })}
                    className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-zinc-900 dark:text-zinc-100"
                  />
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Project Description</label>
                  <textarea
                    rows={4} required
                    value={newProject.description}
                    onChange={e => setNewProject({ ...newProject, description: e.target.value })}
                    className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-zinc-900 dark:text-zinc-100 resize-none"
                    placeholder="Describe the project requirements..."
                  />
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleEstimate}
                    disabled={isEstimating || !newProject.description}
                    className="flex items-center gap-2 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-400 px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
                  >
                    {isEstimating ? <span className="animate-spin">â</span> : <Sparkles className="h-4 w-4" />}
                    AI Estimate
                  </button>
                </div>

                {newProject.estimatedHours > 0 && (
                  <div className="bg-zinc-50 dark:bg-zinc-800/50 p-4 rounded-xl border border-zinc-200 dark:border-zinc-700 space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-zinc-500 dark:text-zinc-400">Estimated Time:</span>
                      <span className="font-medium text-zinc-900 dark:text-zinc-100">{newProject.estimatedHours} hours</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-zinc-500 dark:text-zinc-400">Difficulty:</span>
                      <span className="font-medium text-zinc-900 dark:text-zinc-100">{newProject.difficulty}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-zinc-500 dark:text-zinc-400">Suggested Price:</span>
                      <span className="font-medium text-emerald-600 dark:text-emerald-400">{newProject.suggestedPriceRange}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-zinc-200 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setIsAdding(false)}
                className="px-4 py-2 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors"
              >
                Create Project
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {projects.map((project) => {
          const client = clients.find(c => c.id === project.clientId);
          return (
            <Link 
              key={project.id} 
              to={`/projects/${project.id}`}
              className="bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm hover:shadow-md transition-shadow group"
            >
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="font-semibold text-zinc-900 dark:text-zinc-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                    {project.name}
                  </h3>
                  <p className="text-sm text-zinc-500 dark:text-zinc-400">{client?.name || 'Unknown Client'}</p>
                </div>
                <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                  project.status === 'Completed' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400' :
                  project.status === 'In Progress' ? 'bg-blue-100 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400' :
                  'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300'
                }`}>
                  {project.status}
                </span>
              </div>
              
              <div className="space-y-3 mb-6">
                <div className="flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-400">
                  <FileText className="h-4 w-4" />
                  {project.type}
                </div>
                <div className="flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-400">
                  <Clock className="h-4 w-4" />
                  {project.estimatedHours}h estimated
                </div>
                {project.deadline && (
                  <div className="flex items-center gap-2 text-sm text-amber-600 dark:text-amber-400">
                    <AlertCircle className="h-4 w-4" />
                    Due {new Date(project.deadline).toLocaleDateString()}
                  </div>
                )}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
