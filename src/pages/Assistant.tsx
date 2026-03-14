import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Sparkles, Send, Palette, Type, LayoutTemplate, Lightbulb } from 'lucide-react';
import { GoogleGenAI } from '@google/genai';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export function Assistant() {
  const { user } = useAuth();
  const [prompt, setPrompt] = useState('');
  const [response, setResponse] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  const handleGenerate = async (e?: React.FormEvent, predefinedPrompt?: string) => {
    if (e) e.preventDefault();
    const finalPrompt = predefinedPrompt || prompt;
    if (!finalPrompt || !user) return;

    setIsGenerating(true);
    setResponse('');
    
    try {
      const systemPrompt = `You are an expert AI design assistant for professional graphic designers. 
      Your goal is to provide creative, practical, and modern design advice. 
      Format your response using markdown with clear headings, bullet points, and concise explanations.`;

      const result = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: finalPrompt,
        config: {
          systemInstruction: systemPrompt,
        }
      });

      setResponse(result.text || '');
    } catch (error) {
      console.error("AI Assistant failed:", error);
      setResponse("Sorry, I encountered an error while generating the response. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const quickPrompts = [
    { icon: Lightbulb, text: "Suggest 5 creative concepts for a modern tech startup logo.", label: "Logo Ideas" },
    { icon: Palette, text: "Give me 3 trendy color palettes for a luxury real estate brand.", label: "Color Palettes" },
    { icon: Type, text: "What are the best font pairings for an editorial magazine layout?", label: "Font Pairings" },
    { icon: LayoutTemplate, text: "Suggest a layout structure for a high-converting SaaS landing page.", label: "Layout Advice" },
  ];

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
            AI Design Assistant
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Your creative partner for ideas, colors, fonts, and layouts.
          </p>
        </div>
      </div>

      <div className="bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm flex flex-col min-h-[600px]">
        
        {/* Quick Prompts */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {quickPrompts.map((qp, idx) => {
            const Icon = qp.icon;
            return (
              <button
                key={idx}
                onClick={() => {
                  setPrompt(qp.text);
                  handleGenerate(undefined, qp.text);
                }}
                className="flex flex-col items-center justify-center gap-2 p-4 bg-zinc-50 dark:bg-zinc-800/50 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 border border-zinc-200 dark:border-zinc-700 rounded-xl transition-colors text-center group"
              >
                <Icon className="h-6 w-6 text-zinc-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors" />
                <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300 group-hover:text-indigo-700 dark:group-hover:text-indigo-400 transition-colors">
                  {qp.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Response Area */}
        <div className="flex-1 bg-zinc-50 dark:bg-zinc-800/50 rounded-xl p-6 border border-zinc-200 dark:border-zinc-700 overflow-y-auto mb-6">
          {isGenerating ? (
            <div className="h-full flex flex-col items-center justify-center text-zinc-400 dark:text-zinc-500 space-y-4">
              <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-indigo-500"></div>
              <p>Generating creative ideas...</p>
            </div>
          ) : response ? (
            <div className="prose prose-zinc dark:prose-invert max-w-none prose-sm sm:prose-base">
              {/* Simple markdown rendering for now */}
              {response.split('\n').map((line, i) => {
                if (line.startsWith('## ')) return <h2 key={i} className="text-xl font-bold mt-6 mb-4">{line.replace('## ', '')}</h2>;
                if (line.startsWith('# ')) return <h1 key={i} className="text-2xl font-bold mt-8 mb-4">{line.replace('# ', '')}</h1>;
                if (line.startsWith('- ')) return <li key={i} className="ml-4 mb-1">{line.replace('- ', '')}</li>;
                if (line.startsWith('**') && line.endsWith('**')) return <strong key={i} className="block mt-4 mb-2">{line.replace(/\*\*/g, '')}</strong>;
                if (line.trim() === '') return <br key={i} />;
                return <p key={i} className="mb-4">{line.replace(/\*\*/g, '')}</p>;
              })}
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-zinc-400 dark:text-zinc-500">
              <Sparkles className="h-12 w-12 mb-4 opacity-20" />
              <p>Ask me anything about design, colors, typography, or layouts.</p>
            </div>
          )}
        </div>

        {/* Input Area */}
        <form onSubmit={handleGenerate} className="relative">
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Ask the AI assistant..."
            className="w-full pl-4 pr-12 py-4 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 text-zinc-900 dark:text-zinc-100 shadow-sm"
          />
          <button
            type="submit"
            disabled={isGenerating || !prompt}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>

      </div>
    </div>
  );
}
