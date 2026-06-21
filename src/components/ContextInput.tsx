import React from 'react';
import { Code2, Bug, Trash2 } from 'lucide-react';

interface ContextInputProps {
  code: string;
  setCode: (code: string) => void;
  errorLog: string;
  setErrorLog: (log: string) => void;
}

export function ContextInput({ code, setCode, errorLog, setErrorLog }: ContextInputProps) {
  return (
    <div className="flex flex-col h-full gap-4">
      {/* Code Input Section */}
      <div className="flex-1 flex flex-col bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-hidden shadow-sm transition-colors duration-200">
        <div className="flex items-center justify-between px-4 py-3 bg-zinc-50 dark:bg-zinc-950 border-b border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <Code2 className="w-4 h-4 text-indigo-500 dark:text-indigo-400" />
            <h2 className="text-sm font-medium text-zinc-700 dark:text-zinc-200">Source Code</h2>
          </div>
          <button 
            onClick={() => setCode('')}
            className="text-zinc-400 dark:text-zinc-500 hover:text-red-500 dark:hover:text-red-400 transition-colors p-1 rounded hover:bg-zinc-100 dark:hover:bg-zinc-900"
            title="Clear Code"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
        <textarea
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="// Paste your problematic code here..."
          className="flex-1 w-full bg-white dark:bg-zinc-900 text-zinc-800 dark:text-zinc-300 p-4 font-mono text-sm resize-none focus:outline-none focus:ring-1 focus:ring-indigo-500/50 placeholder-zinc-400 dark:placeholder-zinc-600 transition-colors duration-200"
          spellCheck={false}
        />
      </div>

      {/* Error Log Input Section */}
      <div className="flex-1 flex flex-col bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-hidden shadow-sm transition-colors duration-200">
        <div className="flex items-center justify-between px-4 py-3 bg-zinc-50 dark:bg-zinc-950 border-b border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <Bug className="w-4 h-4 text-red-500 dark:text-red-400" />
            <h2 className="text-sm font-medium text-zinc-700 dark:text-zinc-200">Error Logs / Stack Trace</h2>
          </div>
          <button 
            onClick={() => setErrorLog('')}
            className="text-zinc-400 dark:text-zinc-500 hover:text-red-500 dark:hover:text-red-400 transition-colors p-1 rounded hover:bg-zinc-100 dark:hover:bg-zinc-900"
            title="Clear Logs"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
        <textarea
          value={errorLog}
          onChange={(e) => setErrorLog(e.target.value)}
          placeholder="Error: Uncaught ReferenceError: x is not defined..."
          className="flex-1 w-full bg-white dark:bg-zinc-900 text-red-600 dark:text-red-300 p-4 font-mono text-sm resize-none focus:outline-none focus:ring-1 focus:ring-red-500/50 placeholder-zinc-400 dark:placeholder-zinc-600 transition-colors duration-200"
          spellCheck={false}
        />
      </div>
    </div>
  );
}
