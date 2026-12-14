import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  Send,
  User,
  Bot,
  AlertCircle,
  Trash2,
  Lightbulb,
  CheckCircle2,
  RefreshCw,
  Sliders,
  Utensils,
  HeartPulse,
  Brain,
} from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { useAuth } from '../../hooks/useAuth';
import { loadStudentPreferences } from '../../services/preferencesService';
import {
  formatPreferenceDietLabel,
  type NormalizedPreferences,
} from '../../utils/recommendationEngine';

interface ChatMessage {
  id: string;
  role: 'assistant' | 'user';
  content: string;
  timestamp: string;
}

interface SuggestedCategory {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  prompts: string[];
}

const INITIAL_WELCOME_MESSAGE: ChatMessage = {
  id: 'msg-welcome',
  role: 'assistant',
  content:
    "Hi! I'm your MessFinder AI Assistant. Ask me anything about campus messes near D. Y. Patil Akurdi (diet, budget, distance, ratings, or comparisons), Indian meal & nutrition ideas, or general knowledge questions like AI and machine learning.",
  timestamp: 'Just now',
};

const SUGGESTED_CATEGORIES: SuggestedCategory[] = [
  {
    id: 'campus-mess',
    label: 'Campus Mess',
    icon: Utensils,
    prompts: [
      'Find the best vegetarian mess.',
      'Find messes near my college.',
      'Compare two messes.',
      'Find affordable meals.',
    ],
  },
  {
    id: 'food-nutrition',
    label: 'Food & Nutrition',
    icon: HeartPulse,
    prompts: [
      'Suggest a healthy daily meal plan.',
      'What should I eat for breakfast?',
      'Suggest affordable vegetarian food.',
    ],
  },
  {
    id: 'general-knowledge',
    label: 'General Knowledge',
    icon: Brain,
    prompts: [
      'Explain artificial intelligence.',
      'What is machine learning?',
      'Explain how recommendation systems work.',
    ],
  },
];

const QUICK_PROMPTS = [
  'Find a vegetarian mess under ₹3,000.',
  'Which mess is closest to my college?',
  'Suggest Maharashtrian food.',
  'What is artificial intelligence?',
];

function renderInlineFormatting(text: string): React.ReactNode {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="px-1 py-0.5 rounded bg-slate-100 text-slate-800 text-[12px] font-mono"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function renderFormattedText(text: string): React.ReactNode {
  const lines = text.split('\n');
  return (
    <div className="space-y-1.5">
      {lines.map((rawLine, idx) => {
        const trimmed = rawLine.trim();
        if (!trimmed) {
          return <div key={idx} className="h-1" />;
        }

        // Markdown headings (### / ##)
        if (/^#{1,3}\s+/.test(trimmed)) {
          const headingText = trimmed.replace(/^#{1,3}\s+/, '');
          return (
            <p key={idx} className="font-bold text-sm pt-1">
              {renderInlineFormatting(headingText)}
            </p>
          );
        }

        // Bullet list items (- or *)
        if (/^[-*•]\s+/.test(trimmed)) {
          const itemText = trimmed.replace(/^[-*•]\s+/, '');
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-current opacity-60 shrink-0" />
              <span className="flex-1">{renderInlineFormatting(itemText)}</span>
            </div>
          );
        }

        // Numbered list items
        const numMatch = trimmed.match(/^(\d+\.)\s+(.*)$/);
        if (numMatch) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="font-semibold shrink-0">{numMatch[1]}</span>
              <span className="flex-1">{renderInlineFormatting(numMatch[2])}</span>
            </div>
          );
        }

        return (
          <p key={idx} className="leading-relaxed">
            {renderInlineFormatting(rawLine)}
          </p>
        );
      })}
    </div>
  );
}

function mapFriendlyError(rawMessage: string, statusCode?: number, errorCode?: string): string {
  const lower = rawMessage.toLowerCase();

  if (
    statusCode === 404 ||
    errorCode === 'NOT_FOUND' ||
    lower.includes('requested function was not found') ||
    lower.includes('404')
  ) {
    return 'The AI Assistant backend (Supabase Edge Function "ai-assistant") is not deployed yet. Deploy supabase/functions/ai-assistant and set GEMINI_API_KEY_Mess in Supabase Edge Function secrets.';
  }

  if (statusCode === 503 || errorCode === 'MISSING_GEMINI_API_KEY') {
    return 'Gemini API key is missing in Supabase secrets. Please configure GEMINI_API_KEY_Mess on the backend.';
  }

  if (errorCode === 'INVALID_GEMINI_API_KEY' || lower.includes('api key not valid')) {
    return 'The configured Gemini API key (GEMINI_API_KEY_Mess) is invalid or rejected. Please verify the key in Supabase secrets.';
  }

  if (statusCode === 429 || errorCode === 'QUOTA_EXCEEDED' || errorCode === 'RATE_LIMITED') {
    return rawMessage || 'Rate or quota limit reached. Please wait a moment and try again.';
  }

  if (statusCode === 504 || errorCode === 'REQUEST_TIMEOUT') {
    return 'The AI request timed out. Please try sending your question again.';
  }

  if (statusCode === 401 || errorCode === 'UNAUTHORIZED') {
    return 'Please sign in again to continue using the AI Assistant.';
  }

  if (lower.includes('failed to fetch') || lower.includes('failed to send a request to the edge function')) {
    return 'Could not reach the AI Assistant Edge Function. Check your network connection and verify the "ai-assistant" Edge Function is deployed.';
  }

  return rawMessage || 'Unable to generate a response right now. Please try again.';
}

export const AIAssistantPage: React.FC = () => {
  const { user } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_WELCOME_MESSAGE]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<string>('campus-mess');

  const [studentPrefs, setStudentPrefs] = useState<NormalizedPreferences | null>(null);
  const [hasSavedPrefs, setHasSavedPrefs] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const messageSeqRef = useRef<number>(0);

  const nextMessageId = (prefix: 'user' | 'assistant') => {
    messageSeqRef.current += 1;
    return `${prefix}-${messageSeqRef.current}`;
  };

  useEffect(() => {
    let isMounted = true;
    loadStudentPreferences(user?.id).then((res) => {
      if (!isMounted) return;
      setStudentPrefs(res.preferences);
      setHasSavedPrefs(res.hasSavedPreferences);
    });
    return () => {
      isMounted = false;
    };
  }, [user?.id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  // Auto-resize textarea cleanly up to 120px
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  }, [inputText]);

  const sendPromptToGemini = async (promptText: string, appendUserBubble: boolean) => {
    if (isLoading) return;

    const trimmed = promptText.trim();
    if (!trimmed) {
      setErrorMessage('Please enter a question before sending.');
      return;
    }

    if (trimmed.length > 2000) {
      setErrorMessage('Your question is too long (maximum 2,000 characters).');
      return;
    }

    if (!isSupabaseConfigured) {
      setErrorMessage('Supabase connection is not configured. Check your .env settings.');
      return;
    }

    setErrorMessage(null);
    setLastFailedPrompt(null);

    // Keep last 10 turns (excluding welcome prompt) for coherent multi-turn conversation
    const historySnapshot = messages
      .filter((m) => m.id !== 'msg-welcome')
      .slice(-10)
      .map((m) => ({ role: m.role, content: m.content }));

    if (appendUserBubble) {
      const userMessage: ChatMessage = {
        id: nextMessageId('user'),
        role: 'user',
        content: trimmed,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, userMessage]);
      setInputText('');
    }

    setIsLoading(true);

    try {
      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('REQUEST_TIMEOUT_CLIENT')), 32_000)
      );

      const invokePromise = supabase.functions.invoke('ai-assistant', {
        body: {
          message: trimmed,
          history: historySnapshot,
        },
      });

      const { data, error } = await Promise.race([invokePromise, timeoutPromise]);

      if (error) {
        let detailedMsg = error.message || 'Unable to reach AI Assistant service.';
        let statusCode: number | undefined;
        let errorCode: string | undefined;

        const ctx = (error as { context?: Response })?.context;
        if (ctx) {
          statusCode = ctx.status;
          try {
            const rawText = await ctx.clone().text();
            if (rawText) {
              try {
                const parsed = JSON.parse(rawText) as { error?: string; message?: string; code?: string };
                if (parsed.error) detailedMsg = parsed.error;
                else if (parsed.message) detailedMsg = parsed.message;
                if (parsed.code) errorCode = parsed.code;
              } catch {
                detailedMsg = rawText;
              }
            }
          } catch {
            // Keep fallback error message if response body cannot be read
          }
        }

        setErrorMessage(mapFriendlyError(detailedMsg, statusCode, errorCode));
        setLastFailedPrompt(trimmed);
        return;
      }

      if (!data?.reply) {
        setErrorMessage(
          mapFriendlyError(
            data?.error || 'The AI service returned an empty response. Please retry.',
            undefined,
            data?.code
          )
        );
        setLastFailedPrompt(trimmed);
        return;
      }

      const assistantReply: ChatMessage = {
        id: nextMessageId('assistant'),
        role: 'assistant',
        content: data.reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, assistantReply]);
    } catch (err: unknown) {
      const rawMsg = err instanceof Error ? err.message : 'Network error connecting to AI Assistant.';
      if (rawMsg === 'REQUEST_TIMEOUT_CLIENT') {
        setErrorMessage('The request timed out while waiting for Gemini. Please try again.');
      } else {
        setErrorMessage(mapFriendlyError(rawMsg));
      }
      setLastFailedPrompt(trimmed);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    sendPromptToGemini(inputText, true);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (inputText.trim() && !isLoading) {
        sendPromptToGemini(inputText, true);
      }
    }
  };

  const handleRetry = () => {
    if (!lastFailedPrompt || isLoading) return;
    sendPromptToGemini(lastFailedPrompt, false);
  };

  const handleSelectSuggested = (prompt: string) => {
    if (isLoading) return;
    sendPromptToGemini(prompt, true);
  };

  const handleClearChat = () => {
    if (isLoading) return;
    setMessages([INITIAL_WELCOME_MESSAGE]);
    setInputText('');
    setErrorMessage(null);
    setLastFailedPrompt(null);
  };

  const selectedCategoryObj =
    SUGGESTED_CATEGORIES.find((c) => c.id === activeCategory) || SUGGESTED_CATEGORIES[0];

  return (
    <div className="w-full space-y-5 pb-8">
      <PageHeader
        title="MessFinder AI Assistant"
        description="Ask anything: campus mess recommendations grounded in Supabase, Indian nutrition & meal planning, or general knowledge."
        badge={
          <Badge variant="blue" size="sm" dot>
            Gemini 2.5 Flash
          </Badge>
        }
        actions={
          <Button
            size="sm"
            variant="outline"
            onClick={handleClearChat}
            disabled={isLoading || messages.length <= 1}
            leftIcon={<Trash2 className="h-3.5 w-3.5" />}
          >
            Clear Conversation
          </Button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-7 items-stretch">
        {/* Main Conversational Container */}
        <div className="lg:col-span-8 xl:col-span-9 rounded-3xl bg-white border border-slate-200/90 shadow-subtle flex flex-col min-h-[560px] h-[clamp(560px,calc(100svh-14.5rem),840px)] overflow-hidden">
          {/* Chat Header */}
          <div className="px-5 sm:px-7 py-4 bg-gradient-to-r from-[#DBEAFE]/50 via-white to-[#DBEAFE]/30 border-b border-slate-200/80 flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <div className="h-10 w-10 rounded-2xl bg-[#2563EB] text-white flex items-center justify-center shadow-sm shadow-blue-500/20 shrink-0">
                <Bot className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-bold text-[#0F172A] truncate">Campus Dining &amp; General AI</h2>
                  <span className="flex h-2 w-2 rounded-full bg-emerald-500 shrink-0" title="Ready" />
                </div>
                <p className="text-[11px] text-slate-500 truncate">
                  Real campus mess database + general conversational AI
                </p>
              </div>
            </div>

            <div className="hidden sm:flex items-center gap-1.5 text-xs text-[#2563EB] bg-blue-50 px-2.5 py-1 rounded-full border border-blue-200/70 shrink-0">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Multi-turn Context</span>
            </div>
          </div>

          {/* Message History */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 bg-[#F8FAFC]/60">
            {messages.map((msg) => {
              const isAssistant = msg.role === 'assistant';

              return (
                <div
                  key={msg.id}
                  className={`flex items-start gap-2.5 sm:gap-3 ${
                    isAssistant ? 'justify-start' : 'justify-end'
                  }`}
                >
                  {isAssistant && (
                    <div className="h-8 w-8 rounded-xl bg-[#2563EB] text-white flex items-center justify-center shrink-0 shadow-xs">
                      <Sparkles className="h-4 w-4" />
                    </div>
                  )}

                  <div
                    className={`max-w-[88%] sm:max-w-[78%] rounded-2xl px-4 sm:px-5 py-3.5 text-sm sm:text-[15px] leading-relaxed ${
                      isAssistant
                        ? 'bg-white text-[#0F172A] border border-slate-200/90 shadow-xs rounded-tl-sm'
                        : 'bg-[#2563EB] text-white shadow-sm rounded-tr-sm'
                    }`}
                  >
                    {renderFormattedText(msg.content)}
                    <span
                      className={`block text-[10px] mt-1.5 text-right ${
                        isAssistant ? 'text-slate-400' : 'text-blue-100'
                      }`}
                    >
                      {msg.timestamp}
                    </span>
                  </div>

                  {!isAssistant && (
                    <div className="h-8 w-8 rounded-xl bg-[#0F172A] text-white flex items-center justify-center shrink-0 shadow-xs">
                      <User className="h-4 w-4" />
                    </div>
                  )}
                </div>
              );
            })}

            {/* Typing Animation Indicator */}
            {isLoading && (
              <div className="flex items-start gap-2.5 sm:gap-3 justify-start">
                <div className="h-8 w-8 rounded-xl bg-[#2563EB] text-white flex items-center justify-center shrink-0">
                  <Sparkles className="h-4 w-4 animate-pulse" />
                </div>
                <div className="bg-white border border-slate-200/90 rounded-2xl rounded-tl-sm px-4 py-3 text-xs text-slate-600 flex items-center gap-3 shadow-xs">
                  <span className="inline-flex items-center gap-1" aria-label="AI is typing">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#2563EB] animate-bounce [animation-delay:-0.3s]" />
                    <span className="h-1.5 w-1.5 rounded-full bg-[#2563EB] animate-bounce [animation-delay:-0.15s]" />
                    <span className="h-1.5 w-1.5 rounded-full bg-[#2563EB] animate-bounce" />
                  </span>
                  <span>Thinking &amp; checking live campus data...</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Error Banner with Retry */}
          {errorMessage && (
            <div
              role="alert"
              className="mx-3 sm:mx-4 mb-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
              <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                {lastFailedPrompt && (
                  <button
                    type="button"
                    onClick={handleRetry}
                    disabled={isLoading}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-600 text-white font-semibold hover:bg-rose-700 transition-colors"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Retry
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setErrorMessage(null);
                    setLastFailedPrompt(null);
                  }}
                  className="text-xs font-semibold hover:underline text-rose-900 px-1"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          {/* Compact Suggested Strip */}
          <div className="px-3 sm:px-5 py-2 bg-slate-50 border-t border-slate-100 flex items-center gap-2 overflow-x-auto">
            <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-500 shrink-0">
              <Lightbulb className="h-3.5 w-3.5 text-amber-500" />
              <span>Try:</span>
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={isLoading}
                  onClick={() => handleSelectSuggested(prompt)}
                  className="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-[11px] text-slate-700 hover:text-[#2563EB] hover:border-blue-300 transition-colors whitespace-nowrap disabled:opacity-50"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>

          {/* Input Bar (Enter to Send, Shift+Enter for New Line) */}
          <form
            onSubmit={handleSendMessage}
            className="p-3 sm:p-4 bg-white border-t border-slate-200 flex items-end gap-2"
          >
            <textarea
              ref={textareaRef}
              rows={1}
              value={inputText}
              onChange={(e) => {
                setInputText(e.target.value);
                if (errorMessage) setErrorMessage(null);
              }}
              onKeyDown={handleKeyDown}
              placeholder="Ask a question... (Enter to send, Shift+Enter for a new line)"
              className="flex-1 resize-none px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/60 text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:bg-white transition-all leading-snug"
              disabled={isLoading}
            />

            <Button
              type="submit"
              size="md"
              className="bg-[#2563EB] hover:bg-blue-700 shrink-0 h-[42px]"
              disabled={!inputText.trim() || isLoading}
              isLoading={isLoading}
              rightIcon={<Send className="h-4 w-4" />}
            >
              Send
            </Button>
          </form>
        </div>

        {/* Right Contextual Sidebar */}
        <aside className="lg:col-span-4 xl:col-span-3 space-y-4">
          {/* Student Dining Profile Card */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-subtle space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-[#0F172A]">
                <Sliders className="h-4 w-4 text-[#2563EB]" />
                <span>{hasSavedPrefs ? 'Your Saved Profile' : 'Default Dining Profile'}</span>
              </div>
              <Link to="/preferences/intake" className="text-[#2563EB] font-semibold hover:underline">
                Edit
              </Link>
            </div>
            {studentPrefs && (
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div className="p-2.5 rounded-xl bg-[#F8FAFC] border border-slate-100">
                  <span className="text-[10px] uppercase text-slate-400 font-semibold block">Diet</span>
                  <span className="font-semibold text-[#0F172A]">
                    {formatPreferenceDietLabel(studentPrefs.diet)}
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-[#F8FAFC] border border-slate-100">
                  <span className="text-[10px] uppercase text-slate-400 font-semibold block">Max Budget</span>
                  <span className="font-semibold text-[#0F172A]">₹{studentPrefs.budgetMax}/mo</span>
                </div>
                <div className="p-2.5 rounded-xl bg-[#F8FAFC] border border-slate-100">
                  <span className="text-[10px] uppercase text-slate-400 font-semibold block">Distance</span>
                  <span className="font-semibold text-[#0F172A]">≤ {studentPrefs.maxDistanceKm} km</span>
                </div>
                <div className="p-2.5 rounded-xl bg-[#F8FAFC] border border-slate-100">
                  <span className="text-[10px] uppercase text-slate-400 font-semibold block">Spice</span>
                  <span className="font-semibold text-[#0F172A] capitalize">
                    {studentPrefs.spiceTolerance}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Categorized Suggested Questions */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-subtle space-y-3 text-xs">
            <div className="flex items-center gap-2 font-bold text-[#0F172A]">
              <Lightbulb className="h-4 w-4 text-amber-500" />
              <span>Suggested Questions</span>
            </div>

            {/* Category Tabs */}
            <div className="flex flex-wrap gap-1.5 p-1.5 bg-slate-100 rounded-xl">
              {SUGGESTED_CATEGORIES.map((cat) => {
                const Icon = cat.icon;
                const active = cat.id === activeCategory;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setActiveCategory(cat.id)}
                    className={`flex-1 min-w-[90px] inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-all ${
                      active
                        ? 'bg-white text-[#2563EB] shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span>{cat.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Category Prompt List */}
            <div className="space-y-2">
              {selectedCategoryObj.prompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={isLoading}
                  onClick={() => handleSelectSuggested(prompt)}
                  className="w-full text-left px-3 py-2 rounded-xl bg-[#F8FAFC] hover:bg-blue-50 text-slate-700 hover:text-[#2563EB] border border-slate-200/80 hover:border-blue-200 transition-colors leading-snug disabled:opacity-50"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>

          {/* Grounding Notice */}
          <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-100 flex items-start gap-2.5 text-xs text-blue-900">
            <CheckCircle2 className="h-4 w-4 text-[#2563EB] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold">Honest &amp; Database-Grounded</p>
              <p className="text-[11px] text-blue-800 leading-relaxed">
                Campus mess details come directly from Supabase (never fabricated), while general nutrition, meal, and study questions are answered freely by Gemini 2.5 Flash.
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
