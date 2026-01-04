
import React, { useState, useEffect, useRef } from 'react';
import { PersonaType, Timeframe, Message, AppState } from './types';
import * as gemini from './services/geminiService';

const STORAGE_KEY = 'FUTURE_SELF_APP_DATA_V1';

const App: React.FC = () => {
  const [state, setState] = useState<AppState>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error("Failed to load state", e);
      }
    }
    return {
      step: 'intro',
      timeframe: null,
      persona: null,
      messages: [],
    };
  });

  const [isLoading, setIsLoading] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Persistence logic
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [state.messages, isLoading]);

  const handleSetTimeframe = (tf: Timeframe) => {
    setState(prev => ({ ...prev, timeframe: tf, step: 'persona' }));
  };

  const handleSetPersona = async (p: PersonaType) => {
    setIsLoading(true);
    try {
      const firstQuestion = await gemini.startChat(p, state.timeframe!);
      setState(prev => ({
        ...prev,
        persona: p,
        step: 'chat',
        messages: [{ role: 'model', text: firstQuestion, timestamp: Date.now() }]
      }));
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputValue.trim() || isLoading) return;

    const userText = inputValue.trim();
    setInputValue('');
    
    const newMessage: Message = { role: 'user', text: userText, timestamp: Date.now() };
    const updatedMessages = [...state.messages, newMessage];
    
    setState(prev => ({ ...prev, messages: updatedMessages }));
    setIsLoading(true);

    try {
      const response = await gemini.sendMessage(
        updatedMessages,
        state.persona!,
        state.timeframe!,
        userText
      );
      
      setState(prev => ({
        ...prev,
        messages: [...updatedMessages, { role: 'model', text: response, timestamp: Date.now() }]
      }));
    } catch (error) {
      console.error(error);
      setState(prev => ({
        ...prev,
        messages: [...prev.messages, { role: 'model', text: "عذراً، حدث انقطاع في الاتصال الزمني. حاول مجدداً.", timestamp: Date.now() }]
      }));
    } finally {
      setIsLoading(false);
    }
  };

  const resetApp = () => {
    if (confirm("هل تريد حقاً إعادة البدء ومسح المحادثة الحالية؟")) {
      localStorage.removeItem(STORAGE_KEY);
      setState({
        step: 'intro',
        timeframe: null,
        persona: null,
        messages: [],
      });
    }
  };

  const formatTime = (ts: number) => {
    return new Date(ts).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="h-screen w-full flex flex-col bg-[#0b141a] overflow-hidden">
      <div className="whatsapp-bg"></div>
      
      {/* Header */}
      <header className="h-16 bg-[#202c33] flex items-center justify-between px-4 z-10 shadow-md border-b border-white/5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-600 rounded-full flex items-center justify-center text-white font-bold text-xl">
            {state.persona ? state.persona.charAt(0) : '?'}
          </div>
          <div>
            <h1 className="text-[#e9edef] font-medium leading-tight">
              {state.step === 'chat' ? 'نسختك المستقبلية' : 'النسخة القادمة منك'}
            </h1>
            <p className="text-[#8696a0] text-xs">
              {isLoading ? 'يكتب الآن...' : 'متصل حالياً'}
            </p>
          </div>
        </div>
        <div className="flex gap-4 items-center">
          <button onClick={resetApp} className="text-[#aebac1] hover:text-white transition-colors">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto chat-container flex flex-col p-4 space-y-4">
        
        {state.step === 'intro' && (
          <div className="flex-1 flex flex-col items-center justify-center text-center space-y-8 animate-fadeIn">
            <div className="w-28 h-28 bg-[#202c33] rounded-full flex items-center justify-center border border-white/10 shadow-xl">
              <svg className="w-14 h-14 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="space-y-4">
              <h2 className="text-4xl font-serif text-white">مرحباً بك في مستقبلك</h2>
              <p className="text-[#8696a0] max-w-sm mx-auto leading-relaxed">
                تحدث مع الشخص الذي ستصبح عليه. ليس مدرباً، ولا ناصحاً عادياً.. بل أنت بكل ما ستحمله من تجارب.
              </p>
            </div>
            <button 
              onClick={() => setState(prev => ({ ...prev, step: 'timeframe' }))}
              className="px-12 py-4 bg-[#00a884] hover:bg-[#06cf9c] text-[#111b21] font-bold rounded-full transition-all shadow-lg uppercase tracking-wider text-sm"
            >
              ابدأ الآن
            </button>
          </div>
        )}

        {state.step === 'timeframe' && (
          <div className="flex-1 flex flex-col items-center justify-center space-y-6 animate-fadeIn">
            <h2 className="text-xl text-[#e9edef] font-medium">اختر البعد الزمني:</h2>
            <div className="w-full max-w-xs space-y-3">
              {[
                { id: Timeframe.SIX_MONTHS, label: 'بعد 6 أشهر', desc: 'نهاية المرحلة الحالية' },
                { id: Timeframe.ONE_YEAR, label: 'بعد سنة واحدة', desc: 'تغيرات جذرية بدأت تظهر' },
                { id: Timeframe.FIVE_YEARS, label: 'بعد 5 سنوات', desc: 'شخصية مختلفة تماماً' }
              ].map(tf => (
                <button 
                  key={tf.id}
                  onClick={() => handleSetTimeframe(tf.id)}
                  className="w-full p-4 bg-[#202c33] hover:bg-[#2a3942] border border-white/5 rounded-xl text-right transition-all group"
                >
                  <div className="text-[#e9edef] font-bold">{tf.label}</div>
                  <div className="text-[#8696a0] text-sm">{tf.desc}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {state.step === 'persona' && (
          <div className="flex-1 flex flex-col items-center justify-center space-y-6 animate-fadeIn">
            <h2 className="text-xl text-[#e9edef] font-medium">كيف تريد لصوتك أن يكون؟</h2>
            <div className="w-full max-w-xs space-y-3">
              {[
                { id: PersonaType.WISE, label: 'نسخة حكيمة وهادئة', color: 'text-emerald-400' },
                { id: PersonaType.HARSH, label: 'نسخة صريحة وقاسية', color: 'text-red-400' },
                { id: PersonaType.FRIEND, label: 'نسخة صديق يفهمك', color: 'text-amber-400' }
              ].map(p => (
                <button 
                  key={p.id}
                  onClick={() => handleSetPersona(p.id)}
                  className="w-full p-5 bg-[#202c33] hover:bg-[#2a3942] border border-white/5 rounded-xl text-right transition-all"
                >
                  <div className={`text-lg font-bold ${p.color}`}>{p.label}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {state.step === 'chat' && (
          <div className="flex flex-col space-y-4">
            {state.messages.map((msg, idx) => (
              <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-start' : 'justify-end animate-slideInRight'}`}>
                <div className={`max-w-[85%] px-3 py-2 ${msg.role === 'user' ? 'bubble-user' : 'bubble-model'} shadow-sm`}>
                  <p className={`text-[15px] leading-relaxed ${msg.role === 'model' ? 'font-serif text-lg' : ''}`}>
                    {msg.text}
                  </p>
                  <div className="flex justify-end mt-1">
                    <span className="text-[10px] text-[#8696a0]">{formatTime(msg.timestamp)}</span>
                  </div>
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex justify-end">
                <div className="bubble-model px-4 py-3 shadow-sm flex items-center gap-1">
                   <div className="w-1.5 h-1.5 bg-[#8696a0] rounded-full animate-bounce"></div>
                   <div className="w-1.5 h-1.5 bg-[#8696a0] rounded-full animate-bounce [animation-delay:0.2s]"></div>
                   <div className="w-1.5 h-1.5 bg-[#8696a0] rounded-full animate-bounce [animation-delay:0.4s]"></div>
                </div>
              </div>
            )}
            <div ref={chatEndRef} className="h-4" />
          </div>
        )}
      </main>

      {/* Input Area */}
      {state.step === 'chat' && (
        <footer className="bg-[#202c33] p-3 flex items-center gap-2 z-10">
          <form onSubmit={handleSendMessage} className="flex-1 flex items-center gap-2">
            <div className="flex-1 bg-[#2a3942] rounded-full px-4 py-2.5 flex items-center">
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="أكتب رسالتك لنسختك القادمة..."
                className="bg-transparent flex-1 border-none focus:outline-none text-[#e9edef] text-[15px] placeholder:text-[#8696a0]"
                disabled={isLoading}
              />
            </div>
            <button
              type="submit"
              disabled={isLoading || !inputValue.trim()}
              className="w-12 h-12 bg-[#00a884] disabled:bg-[#202c33] disabled:text-[#8696a0] rounded-full flex items-center justify-center text-[#111b21] transition-all transform active:scale-95 shadow-md"
            >
              <svg className="w-6 h-6 transform rotate-180" viewBox="0 0 24 24" fill="currentColor">
                <path d="M1.101,21.757L23.8,12.028L1.101,2.3l0.011,7.912l13.623,1.816L1.112,13.845L1.101,21.757z" />
              </svg>
            </button>
          </form>
        </footer>
      )}
    </div>
  );
};

export default App;
