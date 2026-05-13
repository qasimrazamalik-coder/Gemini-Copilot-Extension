/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { GoogleGenAI } from "@google/genai";
import { 
  Sparkles, 
  FileText, 
  MessageSquare, 
  ListChecks, 
  Copy, 
  Check, 
  ExternalLink,
  RotateCcw,
  AlertCircle,
  Loader2,
  ChevronRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Types for page content
interface PageInfo {
  content: string;
  title: string;
  url: string;
}

export default function App() {
  const [pageInfo, setPageInfo] = useState<PageInfo | null>(null);
  const [summary, setSummary] = useState<string>('');
  const [takeaways, setTakeaways] = useState<string[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatHistory, setChatHistory] = useState<{ role: 'user' | 'assistant', content: string }[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'summary' | 'chat' | 'takeaways'>('summary');
  const [isCopied, setIsCopied] = useState(false);

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

  useEffect(() => {
    // Attempt to get page content if in extension context
    if (typeof chrome !== 'undefined' && chrome.tabs) {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        const activeTabId = tabs[0]?.id;
        if (activeTabId) {
          chrome.scripting.executeScript({
            target: { tabId: activeTabId },
            files: ['content.js']
          }, () => {
            chrome.tabs.sendMessage(activeTabId, { action: "getPageContent" }, (response) => {
              if (chrome.runtime.lastError) {
                setError("Could not read page. Try refreshing the page or checking permissions.");
                return;
              }
              if (response) {
                setPageInfo(response);
              }
            });
          });
        }
      });
    } else {
      // Mock data for development/preview
      setPageInfo({
        title: "Mock Webpage",
        url: "https://example.com",
        content: "This is a mock webpage content used for previewing the extension UI. In a real Chrome environment, this content would be extracted from the active tab."
      });
    }
  }, []);

  const handleAIAction = async (prompt: string, type: 'summary' | 'chat' | 'takeaways') => {
    if (!pageInfo) return;
    setIsLoading(true);
    setError(null);

    try {
      const model = "gemini-3-flash-preview";
      const fullPrompt = `Context from page "${pageInfo.title}" (${pageInfo.url}):\n\n${pageInfo.content}\n\nTask: ${prompt}`;

      const response = await ai.models.generateContent({
        model,
        contents: fullPrompt,
      });

      const result = response.text || "No response generated.";

      if (type === 'summary') setSummary(result);
      if (type === 'takeaways') {
        const lines = result.split('\n').filter(l => l.trim().startsWith('-') || l.trim().startsWith('*') || /^\d+\./.test(l.trim()));
        setTakeaways(lines.length > 0 ? lines : [result]);
      }
      if (type === 'chat') {
        setChatHistory(prev => [...prev, { role: 'assistant', content: result }]);
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || "An error occurred with the AI service.");
    } finally {
      setIsLoading(false);
    }
  };

  const generateSummary = () => handleAIAction("Summarize this page in a concise paragraph that captures the main point and important details.", 'summary');
  const generateTakeaways = () => handleAIAction("Extract the top 5 key takeaways or action items from this page as a bulleted list.", 'takeaways');

  const handleSendMessage = async () => {
    if (!chatInput.trim() || isLoading) return;
    const userMessage = chatInput.trim();
    setChatInput('');
    setChatHistory(prev => [...prev, { role: 'user', content: userMessage }]);
    await handleAIAction(`Question about the page: ${userMessage}`, 'chat');
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  return (
    <div className="flex flex-col h-[600px] w-[400px] bg-white text-slate-900 overflow-hidden font-sans">
      {/* Header */}
      <header className="px-5 py-4 border-bottom border-slate-100 flex items-center justify-between bg-slate-50/50">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-slate-800 leading-none">Gemini Copilot</h1>
            <p className="text-[10px] text-slate-500 mt-1 uppercase tracking-wider font-semibold">Universal AI Assistant</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {pageInfo && (
            <div className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-slate-100 text-slate-500 text-[10px]">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
              Connected
            </div>
          )}
        </div>
      </header>

      {/* Tabs */}
      <nav className="flex px-4 pt-1 border-bottom border-slate-100 gap-6">
        {(['summary', 'takeaways', 'chat'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`pb-3 pt-2 text-xs font-medium transition-all relative ${
              activeTab === tab ? 'text-indigo-600' : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            <span className="flex items-center gap-1.5 capitalize">
              {tab === 'summary' && <FileText className="w-3.5 h-3.5" />}
              {tab === 'takeaways' && <ListChecks className="w-3.5 h-3.5" />}
              {tab === 'chat' && <MessageSquare className="w-3.5 h-3.5" />}
              {tab}
            </span>
            {activeTab === tab && (
              <motion.div 
                layoutId="activeTab"
                className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-600 rounded-full"
              />
            )}
          </button>
        ))}
      </nav>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto p-5 scroll-smooth">
        <AnimatePresence mode="wait">
          {activeTab === 'summary' && (
            <motion.div
              key="summary"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-4"
            >
              {!summary && !isLoading && (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <div className="w-16 h-16 rounded-2xl bg-indigo-50 flex items-center justify-center mb-4">
                    <FileText className="w-8 h-8 text-indigo-200" />
                  </div>
                  <h3 className="text-sm font-semibold text-slate-800">No Summary Yet</h3>
                  <p className="text-xs text-slate-500 mt-2 max-w-[200px]">
                    Hit the button below to generate a smart summary of this page.
                  </p>
                  <button
                    onClick={generateSummary}
                    className="mt-6 px-4 py-2 bg-indigo-600 text-white rounded-lg text-xs font-semibold hover:bg-indigo-700 transition-colors shadow-sm flex items-center gap-2 disabled:opacity-50"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Generate Summary
                  </button>
                </div>
              )}

              {isLoading && activeTab === 'summary' && (
                <div className="space-y-3">
                  <div className="h-4 bg-slate-100 rounded-full animate-pulse w-3/4" />
                  <div className="h-4 bg-slate-100 rounded-full animate-pulse w-full" />
                  <div className="h-4 bg-slate-100 rounded-full animate-pulse w-5/6" />
                </div>
              )}

              {summary && (
                <div className="group relative">
                  <div className="text-sm text-slate-700 leading-relaxed bg-indigo-50/30 p-4 rounded-xl border border-indigo-100/50">
                    {summary}
                  </div>
                  <div className="mt-3 flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button 
                      onClick={() => copyToClipboard(summary)}
                      className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 transition-colors"
                      title="Copy"
                    >
                      {isCopied ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                    <button 
                      onClick={generateSummary}
                      className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 transition-colors"
                      title="Regenerate"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'takeaways' && (
            <motion.div
              key="takeaways"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-4"
            >
              {takeaways.length === 0 && !isLoading && (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <div className="w-16 h-16 rounded-2xl bg-indigo-50 flex items-center justify-center mb-4">
                    <ListChecks className="w-8 h-8 text-indigo-200" />
                  </div>
                  <h3 className="text-sm font-semibold text-slate-800">Ready to Extract</h3>
                  <p className="text-xs text-slate-500 mt-2 max-w-[200px]">
                    Identify key points and action items from this content instantly.
                  </p>
                  <button
                    onClick={generateTakeaways}
                    className="mt-6 px-4 py-2 bg-indigo-600 text-white rounded-lg text-xs font-semibold hover:bg-indigo-700 transition-colors shadow-sm flex items-center gap-2"
                  >
                    <ListChecks className="w-3.5 h-3.5" />
                    Extract Takeaways
                  </button>
                </div>
              )}

              {isLoading && activeTab === 'takeaways' && (
                <div className="space-y-4">
                  {[1, 2, 3].map(i => (
                    <div key={i} className="flex gap-3">
                      <div className="w-5 h-5 rounded-md bg-slate-100 animate-pulse shrink-0" />
                      <div className="h-4 bg-slate-100 rounded-full animate-pulse flex-1" />
                    </div>
                  ))}
                </div>
              )}

              {takeaways.length > 0 && (
                <div className="space-y-3">
                  {takeaways.map((item, idx) => (
                    <motion.div 
                      key={idx}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.05 }}
                      className="flex gap-3 items-start p-3 rounded-lg border border-slate-100 hover:border-indigo-100 hover:bg-indigo-50/20 transition-all"
                    >
                      <div className="mt-0.5 p-1 rounded-md bg-indigo-100 text-indigo-600 shrink-0">
                        <Check className="w-3 h-3" />
                      </div>
                      <span className="text-sm text-slate-700 leading-tight">{item.replace(/^[-*]\s*/, '').replace(/^\d+\.\s*/, '')}</span>
                    </motion.div>
                  ))}
                  <div className="flex justify-end pt-2">
                    <button 
                      onClick={generateTakeaways}
                      className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 hover:text-indigo-600 uppercase tracking-wider transition-colors"
                    >
                      <RotateCcw className="w-2.5 h-2.5" />
                      Fresh Analysis
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'chat' && (
            <motion.div
              key="chat"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="flex flex-col h-full"
            >
              <div className="flex-1 space-y-4 min-h-[300px]">
                {chatHistory.length === 0 && (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <div className="w-16 h-16 rounded-2xl bg-indigo-50 flex items-center justify-center mb-4">
                      <MessageSquare className="w-8 h-8 text-indigo-200" />
                    </div>
                    <h3 className="text-sm font-semibold text-slate-800">Ask Anything</h3>
                    <p className="text-xs text-slate-500 mt-2 max-w-[200px]">
                      Ask about specific details, context, or ask the AI to explain concepts from the page.
                    </p>
                  </div>
                )}
                {chatHistory.map((msg, i) => (
                  <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[85%] px-3 py-2 rounded-2xl text-sm ${
                      msg.role === 'user' 
                        ? 'bg-indigo-600 text-white rounded-tr-none' 
                        : 'bg-slate-100 text-slate-700 rounded-tl-none'
                    }`}>
                      {msg.content}
                    </div>
                  </div>
                ))}
                {isLoading && activeTab === 'chat' && (
                  <div className="flex justify-start">
                    <div className="bg-slate-100 px-4 py-3 rounded-2xl rounded-tl-none">
                      <Loader2 className="w-4 h-4 text-slate-400 animate-spin" />
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer / Input Area */}
      <footer className="p-4 border-top border-slate-100 bg-white">
        {activeTab === 'chat' ? (
          <div className="relative flex items-center">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
              placeholder="Ask a question about this page..."
              className="w-full pl-4 pr-12 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-sm transition-all"
            />
            <button
              onClick={handleSendMessage}
              disabled={isLoading || !chatInput.trim()}
              className="absolute right-2 p-1.5 rounded-lg bg-indigo-600 text-white disabled:opacity-50 disabled:bg-slate-300 transition-all hover:bg-indigo-700"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-between text-[11px]">
            <div className="flex items-center gap-2 text-slate-400">
              <span className="font-medium truncate max-w-[200px]">{pageInfo?.title || 'Unknown Page'}</span>
            </div>
            <a 
              href={pageInfo?.url} 
              target="_blank" 
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-indigo-600 font-bold hover:underline"
            >
              View Page <ExternalLink className="w-2.5 h-2.5" />
            </a>
          </div>
        )}
      </footer>

      {/* Error Message */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="absolute bottom-4 left-4 right-4 bg-red-50 border border-red-100 p-3 rounded-xl flex items-start gap-3 shadow-lg z-50"
          >
            <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />
            <div>
              <p className="text-xs font-bold text-red-800">Action Required</p>
              <p className="text-[10px] text-red-600 mt-0.5">{error}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
