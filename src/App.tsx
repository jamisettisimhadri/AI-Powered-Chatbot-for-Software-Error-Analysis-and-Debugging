import React, { useState } from 'react';
import { Header } from './components/Header';
import { ContextInput } from './components/ContextInput';
import { ChatInterface } from './components/ChatInterface';
import { sendMessage } from './services/gemini';
import { motion } from 'motion/react';

interface Message {
  role: 'user' | 'model';
  text: string;
}

export default function App() {
  const [code, setCode] = useState('');
  const [errorLog, setErrorLog] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const handleSendMessage = async (text: string) => {
    if (!text.trim()) return;

    // Show only the user's typed question in the chat bubble
    const userMessage: Message = { role: 'user', text };
    setMessages((prev) => [...prev, userMessage]);
    setIsLoading(true);

    try {
      // Build a rich prompt that includes source code + error log context if provided
      let fullPrompt = text;

      if (code.trim() || errorLog.trim()) {
        const parts: string[] = [];
        parts.push(`User question: ${text}`);

        if (code.trim()) {
          parts.push(`\n--- SOURCE CODE ---\n\`\`\`\n${code.trim()}\n\`\`\``);
        }
        if (errorLog.trim()) {
          parts.push(`\n--- ERROR LOG / STACK TRACE ---\n\`\`\`\n${errorLog.trim()}\n\`\`\``);
        }

        parts.push('\nPlease analyze the source code and error log above and provide a clear explanation and fix.');
        fullPrompt = parts.join('\n');
      }

      const response = await sendMessage(fullPrompt);
      const botMessage: Message = { role: 'model', text: response };
      setMessages((prev) => [...prev, botMessage]);
    } catch (error) {
      console.error('Error sending message:', error);
      const errorMessage: Message = {
        role: 'model',
        text: 'Sorry, I encountered an error. Please try again.'
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen font-sans selection:bg-indigo-500/30">
      <Header />

      <main className="max-w-7xl mx-auto p-4 h-[calc(100vh-64px)] grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Pane: Context Input */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
          className="lg:col-span-5 h-full flex flex-col gap-4"
        >
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-lg font-semibold text-zinc-800 dark:text-zinc-100 tracking-tight">Debug Context</h2>
            <span className="text-xs font-mono text-zinc-500 dark:text-zinc-500 bg-zinc-200 dark:bg-zinc-900 px-2 py-1 rounded border border-zinc-300 dark:border-zinc-800">
              Paste Code & Logs
            </span>
          </div>
          <ContextInput
            code={code}
            setCode={setCode}
            errorLog={errorLog}
            setErrorLog={setErrorLog}
          />
        </motion.div>

        {/* Right Pane: Chat Interface */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="lg:col-span-7 h-full flex flex-col"
        >
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-lg font-semibold text-zinc-800 dark:text-zinc-100 tracking-tight">Analysis & Chat</h2>
            <span className="text-xs font-mono text-emerald-600 dark:text-emerald-500/80 bg-emerald-100 dark:bg-emerald-950/30 px-2 py-1 rounded border border-emerald-200 dark:border-emerald-900/50 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              AI Active
            </span>
          </div>
          <ChatInterface
            messages={messages}
            onSendMessage={handleSendMessage}
            isLoading={isLoading}
          />
        </motion.div>
      </main>
    </div>
  );
}
