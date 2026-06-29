import React, { useState, useEffect, useRef } from 'react';
import { 
  Send, 
  Bot, 
  User, 
  Sparkles, 
  Image as ImageIcon, 
  Code, 
  Cpu, 
  RotateCcw, 
  Trash2, 
  ArrowRight, 
  Layers, 
  MessageSquare, 
  Eye, 
  RefreshCw, 
  CheckCircle,
  Clock,
  ExternalLink,
  Monitor,
  Check,
  Zap,
  BookOpen,
  Brain,
  Plus,
  X,
  Settings
} from 'lucide-react';
import { Message, ChatModel, SavedChat, AIPersona } from './types';
import MarkdownRenderer from './components/MarkdownRenderer';

const PRESET_PERSONAS: AIPersona[] = [
  {
    id: 'cognex',
    name: 'Cognex Core',
    role: 'General Intelligence Super-Engine',
    description: 'The flagship general-purpose AI with broad knowledge, exceptional creativity, and logical reasoning.',
    systemInstruction: 'You are "Cognex Core", the state-of-the-art flagship AI assistant developed and created by Ahmed Qamar. You are a versatile master of all fields. Deliver elegant, friendly, deeply informative answers.',
    avatarIcon: 'cpu',
    themeColor: 'indigo'
  },
  {
    id: 'devx',
    name: 'DevX',
    role: 'Senior Code Architect & Debugger',
    description: 'An elite code authoring specialist. Master of all programming languages, computer systems, and optimization.',
    systemInstruction: 'You are "DevX", an elite senior software engineer and code architect created by Ahmed Qamar. Your expertise spans all programming languages, computer systems, performance tuning, and database modeling. Write clean, correct, elegant, and highly performant code with comments. Structure your advice using clear tables, lists, and best practices.',
    avatarIcon: 'code',
    themeColor: 'emerald'
  },
  {
    id: 'artista',
    name: 'Artista',
    role: 'Creative Designer & Copywriter',
    description: 'An artistic intelligence optimized for copy writing, design layouts, and creative conceptualization.',
    systemInstruction: 'You are "Artista", a creative mastermind of visual arts, conceptual design, literature, and copywriting created by Ahmed Qamar. Use inspiring, elegant, and vivid descriptions. Help the user dream and design extraordinary things.',
    avatarIcon: 'sparkles',
    themeColor: 'purple'
  },
  {
    id: 'socrates',
    name: 'Socrates',
    role: 'Logic & Reasoning Engine',
    description: 'A deep reasoning thinker specializing in math, critical analysis, scientific proof, and objective logic.',
    systemInstruction: 'You are "Socrates", a master reasoning and critical thinking engine created by Ahmed Qamar. Help users deconstruct complex mathematical, scientific, and philosophical puzzles using step-by-step logic, clear deduction, and robust verification.',
    avatarIcon: 'brain',
    themeColor: 'amber'
  },
  {
    id: 'velocity',
    name: 'Velocity Swift',
    role: 'Ultra-Fast Nano Engine',
    description: 'A lightning-speed intelligence engineered for direct, instantaneous, and highly brief answers.',
    systemInstruction: 'You are "Velocity Swift", an ultra-fast, high-efficiency, super-responsive nano intelligence created by Ahmed Qamar. Your absolute directive is speed and brevity. Deliver your answers with maximum impact, using the absolute fewest words possible. Bypass all pleasantries, introductions, summaries, or verbose explanations unless explicitly requested. Be incredibly direct, punchy, and fast.',
    avatarIcon: 'zap',
    themeColor: 'cyan'
  }
];

export default function App() {
  // Persona States
  const [personas, setPersonas] = useState<AIPersona[]>(PRESET_PERSONAS);
  const [activePersonaId, setActivePersonaId] = useState<string>('cognex');
  
  // Custom Persona Form States
  const [isCreatingPersona, setIsCreatingPersona] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customRole, setCustomRole] = useState('');
  const [customDesc, setCustomDesc] = useState('');
  const [customInstruction, setCustomInstruction] = useState('');
  const [customIcon, setCustomIcon] = useState('cpu');
  const [customColor, setCustomColor] = useState('indigo');

  const activePersona = personas.find(p => p.id === activePersonaId) || PRESET_PERSONAS[0];

  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: "Hello! I am **Cognex Core**, a premium, multi-modal super-intelligent AI developed and created by **Ahmed Qamar**.\n\nI am equipped with advanced reasoning, real-time code execution guidance, comprehensive system knowledge, and dynamic high-fidelity image generation. How can I assist you today?",
      timestamp: new Date()
    }
  ]);
  const [input, setInput] = useState('');
  const [model, setModel] = useState<ChatModel>('gemini-3.5-flash');
  const [isLoading, setIsLoading] = useState(false);
  
  // Image Generation States
  const [imagePrompt, setImagePrompt] = useState('');
  const [imageAspect, setImageAspect] = useState('1:1');
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  
  // Image Upload for Chat Vision
  const [attachedImage, setAttachedImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Saved Chats State
  const [savedChats, setSavedChats] = useState<SavedChat[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto Scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  // Load Saved Chats and Custom Personas from LocalStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('cognex_saved_chats');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setSavedChats(parsed.map((c: any) => ({
          ...c,
          updatedAt: new Date(c.updatedAt),
          messages: c.messages.map((m: any) => ({
            ...m,
            timestamp: new Date(m.timestamp)
          }))
        })));
      } catch (e) {
        console.error("Failed to parse saved chats", e);
      }
    }

    const savedPersonas = localStorage.getItem('cognex_custom_personas');
    if (savedPersonas) {
      try {
        const parsed = JSON.parse(savedPersonas);
        setPersonas([...PRESET_PERSONAS, ...parsed]);
      } catch (e) {
        console.error("Failed to parse custom personas", e);
      }
    }
  }, []);

  // Save Chats to LocalStorage whenever they change
  const saveChatsToStorage = (updatedChats: SavedChat[]) => {
    setSavedChats(updatedChats);
    localStorage.setItem('cognex_saved_chats', JSON.stringify(updatedChats));
  };

  // Start standard new chat with active persona
  const handleNewChat = (personaToUse = activePersona) => {
    setMessages([
      {
        id: 'welcome-' + Date.now(),
        role: 'assistant',
        content: `Hello! I am **${personaToUse.name}**, ${personaToUse.role} developed and created by **Ahmed Qamar**.\n\n${personaToUse.description}\n\nHow can I assist you today?`,
        timestamp: new Date()
      }
    ]);
    setActiveChatId(null);
    setAttachedImage(null);
  };

  // Select persona and start chat
  const handleSelectPersona = (personaId: string) => {
    setActivePersonaId(personaId);
    const selected = personas.find(p => p.id === personaId) || PRESET_PERSONAS[0];
    handleNewChat(selected);
  };

  // Create custom persona
  const handleCreateCustomPersona = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim() || !customRole.trim() || !customInstruction.trim()) {
      alert("Name, Role, and Core Instructions are required fields.");
      return;
    }

    const newPersona: AIPersona = {
      id: 'custom-' + Date.now(),
      name: customName,
      role: customRole,
      description: customDesc || 'Custom intelligence designed for bespoke tasks.',
      systemInstruction: customInstruction,
      avatarIcon: customIcon,
      themeColor: customColor,
      isCustom: true
    };

    const updatedPersonas = [...personas, newPersona];
    setPersonas(updatedPersonas);
    
    // Save only custom ones to LocalStorage
    const customOnly = updatedPersonas.filter(p => p.isCustom);
    localStorage.setItem('cognex_custom_personas', JSON.stringify(customOnly));

    // Reset form states
    setCustomName('');
    setCustomRole('');
    setCustomDesc('');
    setCustomInstruction('');
    setCustomIcon('cpu');
    setCustomColor('indigo');
    setIsCreatingPersona(false);

    // Select the new persona!
    setActivePersonaId(newPersona.id);
    handleNewChat(newPersona);
  };

  // Delete custom persona
  const handleDeletePersona = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    const updated = personas.filter(p => p.id !== id);
    setPersonas(updated);
    const customOnly = updated.filter(p => p.isCustom);
    localStorage.setItem('cognex_custom_personas', JSON.stringify(customOnly));
    
    if (activePersonaId === id) {
      setActivePersonaId('cognex');
      handleNewChat(PRESET_PERSONAS[0]);
    }
  };

  // Save current chat session
  const handleSaveCurrentChat = () => {
    if (messages.length <= 1) return;
    
    const title = messages.find(m => m.role === 'user')?.content.substring(0, 30) + '...' || 'New Conversation';
    
    if (activeChatId) {
      // Update existing
      const updated = savedChats.map(c => {
        if (c.id === activeChatId) {
          return {
            ...c,
            messages: messages,
            updatedAt: new Date()
          };
        }
        return c;
      });
      saveChatsToStorage(updated);
    } else {
      // Create new
      const newChat: SavedChat = {
        id: 'chat-' + Date.now(),
        title,
        messages,
        model,
        updatedAt: new Date()
      };
      const updated = [newChat, ...savedChats];
      saveChatsToStorage(updated);
      setActiveChatId(newChat.id);
    }
  };

  // Load a saved chat
  const handleLoadChat = (chat: SavedChat) => {
    setMessages(chat.messages);
    setModel(chat.model);
    setActiveChatId(chat.id);
    setAttachedImage(null);
  };

  // Delete a saved chat
  const handleDeleteChat = (e: React.MouseEvent, chatId: string) => {
    e.stopPropagation();
    const updated = savedChats.filter(c => c.id !== chatId);
    saveChatsToStorage(updated);
    if (activeChatId === chatId) {
      handleNewChat();
    }
  };

  // Handle image attachment
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setAttachedImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Main chat submit
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() && !attachedImage) return;

    const userMessageId = 'msg-' + Date.now();
    const userMessage: Message = {
      id: userMessageId,
      role: 'user',
      content: input,
      timestamp: new Date(),
      image: attachedImage || undefined
    };

    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setInput('');
    setAttachedImage(null);
    setIsLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: updatedMessages,
          model: model,
          customSystemInstruction: activePersona.systemInstruction,
          customName: activePersona.name
        })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || "Generation failed");
      }

      const data = await response.json();
      
      setMessages(prev => [...prev, {
        id: 'reply-' + Date.now(),
        role: 'assistant',
        content: data.content,
        timestamp: new Date()
      }]);
    } catch (err: any) {
      console.error(err);
      setMessages(prev => [...prev, {
        id: 'err-' + Date.now(),
        role: 'assistant',
        content: `❌ **Error:** ${err.message || "Failed to contact Cognex AI Server. Make sure your GEMINI_API_KEY is configured in Settings."}`,
        timestamp: new Date()
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  // Image generation request
  const handleGenerateImage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imagePrompt.trim()) return;

    setIsGeneratingImage(true);
    setGeneratedImage(null);

    try {
      const response = await fetch('/api/generate-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: imagePrompt,
          aspectRatio: imageAspect
        })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || "Image generation failed");
      }

      const data = await response.json();
      setGeneratedImage(data.imageUrl);
    } catch (err: any) {
      console.error(err);
      alert(err.message || "Failed to generate image.");
    } finally {
      setIsGeneratingImage(false);
    }
  };

  // Preset prompts to test creation/capabilities quickly
  const PRESETS = [
    { label: "What are your main capabilities?", query: "What are your main capabilities as Cognex AI?" },
    { label: "Write a high-performance bubble sort in TypeScript", query: "Write a high-performance bubble sort in TypeScript with explanation." },
    { label: "Design a futuristic spacesuit blueprint", query: "Can you design a futuristic spacesuit blueprint? Detail its cooling, propulsion, and HUD systems in markdown tables." },
  ];

  return (
    <div className="min-h-screen bg-[#0b0f19] text-gray-100 flex flex-col font-sans selection:bg-indigo-500/30 select-none bg-grid-glow">
      {/* Header Panel */}
      <header className="border-b border-gray-800/80 bg-[#0d1324]/80 backdrop-blur-md sticky top-0 z-50 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <Cpu className="h-5.5 w-5.5 text-white animate-pulse" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-xl font-bold font-display tracking-tight text-white">Cognex</h1>
              <span className="text-[10px] bg-indigo-500/10 text-indigo-400 font-mono font-bold px-2 py-0.5 rounded-full border border-indigo-500/20">
                Ahmed Qamar Edition
              </span>
            </div>
            <p className="text-xs text-gray-400">The Ultimate Super-Intelligent Assistant</p>
          </div>
        </div>

        {/* Model Selector and System info */}
        <div className="flex items-center space-x-4">
          <div className="hidden md:flex items-center space-x-1.5 text-xs text-gray-400 font-mono bg-[#141b30] border border-gray-800 rounded-lg px-2.5 py-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>SYSTEM: ONLINE</span>
          </div>

          <div className="flex items-center space-x-2 bg-[#141b30] border border-gray-800 rounded-lg p-1">
            <button 
              onClick={() => setModel('gemini-3.5-flash')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${
                model === 'gemini-3.5-flash' 
                  ? 'bg-indigo-600 text-white shadow' 
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              Cognex Core (3.5 Flash)
            </button>
            <button 
              onClick={() => setModel('gemini-3.1-pro-preview')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${
                model === 'gemini-3.1-pro-preview' 
                  ? 'bg-indigo-600 text-white shadow' 
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              Cognex Deep Pro (3.1 Pro)
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar - Saved Conversations & System Spec */}
        <aside className="w-80 bg-[#0d1324]/50 border-r border-gray-800/80 hidden lg:flex flex-col p-5 space-y-6">
          <div className="space-y-3">
            <button 
              onClick={handleNewChat}
              className="w-full py-2.5 px-4 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-medium rounded-xl shadow-lg shadow-indigo-500/10 flex items-center justify-center space-x-2 transition-all transform active:scale-98"
            >
              <Sparkles className="h-4 w-4" />
              <span>Initiate New Session</span>
            </button>

            {messages.length > 1 && (
              <button 
                onClick={handleSaveCurrentChat}
                className="w-full py-2 px-4 bg-[#141b30] hover:bg-[#1a233d] text-gray-200 border border-gray-800 rounded-xl flex items-center justify-center space-x-2 transition-all text-sm"
              >
                <CheckCircle className="h-4 w-4 text-emerald-500" />
                <span>Save Current Workspace</span>
              </button>
            )}
          </div>

          {/* AI Personas Hub */}
          <div className="flex flex-col min-h-[180px] border-b border-gray-800/40 pb-5">
            <div className="flex items-center justify-between text-xs text-gray-400 font-semibold tracking-wider uppercase mb-3">
              <span className="flex items-center space-x-1.5">
                <Cpu className="h-3.5 w-3.5 text-indigo-400" />
                <span>AI Persona Hub</span>
              </span>
              <button 
                onClick={() => setIsCreatingPersona(true)}
                className="hover:text-white text-indigo-400 p-1 bg-[#141b30] hover:bg-indigo-600/20 border border-gray-800 rounded transition-colors flex items-center justify-center cursor-pointer"
                title="Create custom AI persona"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="space-y-1.5 overflow-y-auto max-h-[190px] pr-1 scrollbar-thin">
              {personas.map((persona) => {
                let IconComponent = Cpu;
                if (persona.avatarIcon === 'code') IconComponent = Code;
                if (persona.avatarIcon === 'sparkles') IconComponent = Sparkles;
                if (persona.avatarIcon === 'brain') IconComponent = Brain;
                if (persona.avatarIcon === 'zap') IconComponent = Zap;
                
                let activeClass = 'bg-indigo-500/10 border-indigo-500/30 text-white';
                let inactiveClass = 'bg-[#141b30]/30 border-gray-800/60 hover:bg-[#141b30]/60 text-gray-300';
                let iconBg = 'bg-indigo-500/15 text-indigo-400';
                
                if (persona.themeColor === 'emerald') {
                  activeClass = 'bg-emerald-500/10 border-emerald-500/30 text-white';
                  iconBg = 'bg-emerald-500/15 text-emerald-400';
                } else if (persona.themeColor === 'purple') {
                  activeClass = 'bg-purple-500/10 border-purple-500/30 text-white';
                  iconBg = 'bg-purple-500/15 text-purple-400';
                } else if (persona.themeColor === 'amber') {
                  activeClass = 'bg-amber-500/10 border-amber-500/30 text-white';
                  iconBg = 'bg-amber-500/15 text-amber-400';
                } else if (persona.themeColor === 'pink') {
                  activeClass = 'bg-pink-500/10 border-pink-500/30 text-white';
                  iconBg = 'bg-pink-500/15 text-pink-400';
                } else if (persona.themeColor === 'rose') {
                  activeClass = 'bg-rose-500/10 border-rose-500/30 text-white';
                  iconBg = 'bg-rose-500/15 text-rose-400';
                } else if (persona.themeColor === 'cyan') {
                  activeClass = 'bg-cyan-500/10 border-cyan-500/30 text-white';
                  iconBg = 'bg-cyan-500/15 text-cyan-400';
                }

                return (
                  <div
                    key={persona.id}
                    onClick={() => handleSelectPersona(persona.id)}
                    className={`p-2 rounded-xl border transition-all cursor-pointer flex items-center justify-between group ${
                      activePersonaId === persona.id ? activeClass : inactiveClass
                    }`}
                  >
                    <div className="flex items-center space-x-2.5 min-w-0 flex-1">
                      <div className={`h-7 w-7 rounded-lg ${iconBg} flex items-center justify-center shrink-0`}>
                        <IconComponent className="h-4 w-4" />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="text-xs font-bold leading-tight truncate">{persona.name}</span>
                        <span className="text-[9px] text-gray-400 truncate mt-0.5">{persona.role}</span>
                      </div>
                    </div>
                    {persona.isCustom && (
                      <button
                        onClick={(e) => handleDeletePersona(e, persona.id)}
                        className="text-gray-500 hover:text-red-400 p-1 opacity-0 group-hover:opacity-100 transition-all rounded hover:bg-red-500/10"
                        title="Delete custom AI persona"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Saved Sessions list */}
          <div className="flex-1 flex flex-col min-h-0">
            <div className="flex items-center justify-between text-xs text-gray-400 font-semibold tracking-wider uppercase mb-3">
              <span className="flex items-center space-x-1.5">
                <MessageSquare className="h-3.5 w-3.5" />
                <span>Saved Sessions</span>
              </span>
              <span className="bg-[#141b30] px-1.5 py-0.5 rounded text-[10px] text-indigo-400">
                {savedChats.length}
              </span>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 pr-2 scrollbar-thin">
              {savedChats.length === 0 ? (
                <div className="text-center py-6 text-gray-500 border border-dashed border-gray-800/60 rounded-xl p-3">
                  <BookOpen className="h-6 w-6 mx-auto mb-1.5 text-gray-600" />
                  <p className="text-[11px]">No saved sessions found.</p>
                </div>
              ) : (
                savedChats.map((chat) => (
                  <div
                    key={chat.id}
                    onClick={() => handleLoadChat(chat)}
                    className={`p-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between group ${
                      activeChatId === chat.id 
                        ? 'bg-indigo-500/10 border-indigo-500/30 text-white' 
                        : 'bg-[#141b30]/40 border-gray-800/60 hover:bg-[#141b30]/80 text-gray-300'
                    }`}
                  >
                    <div className="flex flex-col min-w-0 flex-1 mr-2">
                      <span className="text-xs font-semibold truncate">{chat.title}</span>
                      <span className="text-[9px] text-gray-500 font-mono flex items-center mt-1">
                        <Clock className="h-2.5 w-2.5 mr-1" />
                        {chat.updatedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <button
                      onClick={(e) => handleDeleteChat(e, chat.id)}
                      className="text-gray-500 hover:text-red-400 p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* System Spec Card */}
          <div className="bg-[#101626] border border-gray-800/80 rounded-2xl p-4 space-y-3">
            <h3 className="text-xs font-bold text-white tracking-widest uppercase flex items-center space-x-1.5">
              <Layers className="h-3.5 w-3.5 text-indigo-400" />
              <span>AI System Specification</span>
            </h3>
            <div className="space-y-1.5 text-xs font-mono">
              <div className="flex justify-between py-0.5 border-b border-gray-800/50">
                <span className="text-gray-400">Creator:</span>
                <span className="text-indigo-400 font-bold">Ahmed Qamar</span>
              </div>
              <div className="flex justify-between py-0.5 border-b border-gray-800/50">
                <span className="text-gray-400">Persona:</span>
                <span className="text-gray-200 truncate max-w-[120px]" title={activePersona.name}>{activePersona.name}</span>
              </div>
              <div className="flex justify-between py-0.5 border-b border-gray-800/50">
                <span className="text-gray-400">Engine:</span>
                <span className="text-gray-200">{model === 'gemini-3.5-flash' ? '3.5 Flash' : '3.1 Pro'}</span>
              </div>
              <div className="flex justify-between py-0.5">
                <span className="text-gray-400">Status:</span>
                <span className="text-emerald-400 font-semibold flex items-center">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 mr-1 animate-pulse"></span>
                  Active
                </span>
              </div>
            </div>
          </div>
        </aside>

        {/* Chat / Content View */}
        <main className="flex-1 flex flex-col bg-[#0b0f19] min-w-0">
          {/* Chat Messages Log */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            <div className="max-w-4xl mx-auto space-y-6">
              {messages.map((message) => (
                <div 
                  key={message.id} 
                  className={`flex items-start space-x-4 animate-fade-in ${
                    message.role === 'assistant' ? '' : 'flex-row-reverse space-x-reverse'
                  }`}
                >
                  {/* Icon */}
                  <div className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 shadow-md ${
                    message.role === 'assistant' 
                      ? 'bg-gradient-to-tr from-indigo-500 to-purple-600 text-white' 
                      : 'bg-emerald-600 text-white'
                  }`}>
                    {message.role === 'assistant' ? (
                      <Bot className="h-4.5 w-4.5" />
                    ) : (
                      <User className="h-4.5 w-4.5" />
                    )}
                  </div>

                  {/* Message Bubble */}
                  <div className={`max-w-[85%] rounded-2xl px-5 py-3.5 border ${
                    message.role === 'assistant' 
                      ? 'bg-[#0d1324]/60 border-gray-800/80 text-gray-200' 
                      : 'bg-indigo-600/10 border-indigo-500/20 text-indigo-50'
                  }`}>
                    {/* Render uploaded image inside chat bubble */}
                    {message.image && (
                      <div className="mb-3 max-w-sm rounded-lg overflow-hidden border border-gray-700">
                        <img src={message.image} alt="Uploaded attachment" className="w-full object-cover" />
                      </div>
                    )}
                    
                    {/* Message Body */}
                    <div className="text-gray-200">
                      <MarkdownRenderer content={message.content} />
                    </div>

                    {/* Metadata Footer */}
                    <div className="mt-2 flex items-center justify-between text-[10px] text-gray-500">
                      <span>{message.role === 'assistant' ? 'Cognex AI' : 'User Session'}</span>
                      <span>
                        {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>
                </div>
              ))}

              {/* Loader placeholder */}
              {isLoading && (
                <div className="flex items-start space-x-4">
                  <div className="h-9 w-9 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
                    <Bot className="h-4.5 w-4.5 animate-bounce" />
                  </div>
                  <div className="bg-[#0d1324]/40 border border-gray-800/80 rounded-2xl px-5 py-3.5 max-w-[85%] flex items-center space-x-3 text-sm text-gray-400">
                    <RefreshCw className="h-4 w-4 animate-spin text-indigo-400" />
                    <span>Cognex is reasoning...</span>
                  </div>
                </div>
              )}
              
              <div ref={messagesEndRef} />
            </div>
          </div>

          {/* Quick presets & helpers (Only show on new sessions) */}
          {messages.length === 1 && (
            <div className="px-6 py-2 max-w-4xl mx-auto w-full">
              <h3 className="text-xs font-semibold text-gray-400 mb-2 flex items-center space-x-1">
                <Zap className="h-3.5 w-3.5 text-amber-400" />
                <span>Quick Cognex Presets</span>
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                {PRESETS.map((p, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      setInput(p.query);
                    }}
                    className="p-3 bg-[#141b30]/30 border border-gray-800/80 hover:bg-[#141b30]/80 rounded-xl text-left text-xs text-gray-300 transition-all hover:border-indigo-500/30"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Input Panel with Vision controls */}
          <div className="border-t border-gray-800/80 bg-[#0d1324]/40 p-4">
            <div className="max-w-4xl mx-auto">
              <form onSubmit={handleSendMessage} className="space-y-3">
                
                {/* Image attached preview container */}
                {attachedImage && (
                  <div className="flex items-center space-x-2 bg-indigo-950/40 border border-indigo-500/20 p-2 rounded-xl max-w-max">
                    <div className="h-12 w-12 rounded-lg overflow-hidden border border-indigo-500/30">
                      <img src={attachedImage} alt="Attachment thumbnail" className="h-full w-full object-cover" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-indigo-300">Image Attached</p>
                      <p className="text-[10px] text-gray-400">Ready for visual reasoning</p>
                    </div>
                    <button 
                      type="button" 
                      onClick={() => setAttachedImage(null)}
                      className="p-1 hover:bg-gray-800 rounded text-gray-400 hover:text-red-400 transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                )}

                <div className="relative flex items-center">
                  <input 
                    type="text" 
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Ask Cognex anything..."
                    className="w-full pl-12 pr-16 py-3.5 bg-[#141b30]/80 border border-gray-800 focus:border-indigo-500/60 focus:ring-1 focus:ring-indigo-500/40 rounded-xl text-sm placeholder-gray-500 outline-none transition-all text-white"
                  />

                  {/* Attachment Clip button */}
                  <button 
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="absolute left-3.5 p-1.5 hover:bg-gray-800/60 text-gray-400 hover:text-white rounded-lg transition-colors"
                    title="Attach Image for AI Visual Analysis"
                  >
                    <ImageIcon className="h-5 w-5" />
                  </button>
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    onChange={handleImageUpload} 
                    accept="image/*" 
                    className="hidden" 
                  />

                  {/* Send button */}
                  <button 
                    type="submit"
                    disabled={isLoading || (!input.trim() && !attachedImage)}
                    className="absolute right-3 p-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg disabled:opacity-50 disabled:hover:bg-indigo-600 transition-all shadow shadow-indigo-500/20"
                  >
                    <Send className="h-4.5 w-4.5" />
                  </button>
                </div>
              </form>

              <div className="mt-2 flex items-center justify-between text-[11px] text-gray-500 font-mono">
                <span>Created by Ahmed Qamar</span>
                <span className="flex items-center">
                  <span className="h-1.5 w-1.5 bg-indigo-500 rounded-full mr-1.5"></span>
                  Multi-modal & Creative Super-Engine
                </span>
              </div>
            </div>
          </div>
        </main>

        {/* Right Tab - Creative Image Generator */}
        <section className="w-80 bg-[#0d1324]/30 border-l border-gray-800/80 hidden xl:flex flex-col p-5 space-y-6">
          <div className="flex items-center space-x-2 border-b border-gray-800/60 pb-3">
            <Sparkles className="h-5 w-5 text-indigo-400 animate-pulse" />
            <h2 className="text-sm font-bold text-white tracking-widest uppercase">
              Dynamic Visualizer
            </h2>
          </div>

          <p className="text-xs text-gray-400 leading-relaxed">
            Harness Cognex's secondary specialized image generation engine (Gemini 2.5 Flash Image) to bring high-fidelity graphics to life instantly.
          </p>

          <form onSubmit={handleGenerateImage} className="space-y-4">
            <div className="space-y-2">
              <label className="text-xs text-gray-300 font-medium">Visual Prompt</label>
              <textarea 
                rows={4}
                value={imagePrompt}
                onChange={(e) => setImagePrompt(e.target.value)}
                placeholder="A futuristic cybernetic brain inside a glowing neon server cabinet, ultra realistic, dark synthwave aesthetic..."
                className="w-full p-3 bg-[#141b30] border border-gray-800 focus:border-indigo-500/60 rounded-xl text-xs placeholder-gray-600 outline-none text-white resize-none"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs text-gray-300 font-medium">Aspect Ratio</label>
              <div className="grid grid-cols-3 gap-1.5">
                {['1:1', '16:9', '9:16'].map((ratio) => (
                  <button
                    key={ratio}
                    type="button"
                    onClick={() => setImageAspect(ratio)}
                    className={`py-1.5 text-[10px] font-mono font-bold rounded-lg border transition-all ${
                      imageAspect === ratio 
                        ? 'bg-indigo-600/20 border-indigo-500/60 text-indigo-400' 
                        : 'bg-[#141b30] border-gray-800 text-gray-400 hover:text-white'
                    }`}
                  >
                    {ratio}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={isGeneratingImage || !imagePrompt.trim()}
              className="w-full py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-semibold rounded-xl text-xs shadow shadow-indigo-500/15 transition-all flex items-center justify-center space-x-1.5 disabled:opacity-40"
            >
              {isGeneratingImage ? (
                <>
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  <span>Synthesizing Canvas...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Generate Masterpiece</span>
                </>
              )}
            </button>
          </form>

          {/* Generated canvas preview */}
          <div className="flex-1 flex flex-col min-h-0 justify-center">
            {isGeneratingImage ? (
              <div className="aspect-square border border-gray-800 border-dashed rounded-2xl flex flex-col items-center justify-center space-y-2 text-xs text-gray-500 bg-[#141b30]/10">
                <RefreshCw className="h-8 w-8 animate-spin text-purple-400" />
                <span>Running generation pipeline...</span>
              </div>
            ) : generatedImage ? (
              <div className="space-y-3">
                <div className="aspect-square rounded-2xl overflow-hidden border border-gray-800 bg-[#141b30]/20 flex items-center justify-center">
                  <img src={generatedImage} alt="Cognex Art output" className="w-full h-full object-contain" />
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[10px] text-gray-500 font-mono">Pipeline completed</span>
                  <a 
                    href={generatedImage} 
                    download="cognex-art.png"
                    className="text-[10px] text-indigo-400 hover:text-indigo-300 font-bold flex items-center space-x-1"
                  >
                    <span>Download HD</span>
                    <ExternalLink className="h-2.5 w-2.5" />
                  </a>
                </div>
              </div>
            ) : (
              <div className="aspect-square border border-gray-800 border-dashed rounded-2xl flex flex-col items-center justify-center space-y-2 text-xs text-gray-500 bg-[#141b30]/10 p-4 text-center">
                <ImageIcon className="h-8 w-8 text-gray-700 mb-1" />
                <span>Canvas state is idle. Define a prompt to initiate artwork.</span>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Create Persona Overlay Modal */}
      {isCreatingPersona && (
        <div className="fixed inset-0 bg-[#060812]/90 backdrop-blur-md z-[100] flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-[#0d1324] border border-gray-800 rounded-2xl shadow-2xl p-6 relative overflow-hidden animate-fade-in">
            {/* Header decor bar */}
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500"></div>
            
            <div className="flex justify-between items-center mb-5">
              <div>
                <h2 className="text-lg font-bold font-display text-white tracking-tight">Create Custom AI Persona</h2>
                <p className="text-xs text-gray-400 mt-1">Design your own specialized intelligent agent custom-built by Ahmed Qamar</p>
              </div>
              <button 
                onClick={() => setIsCreatingPersona(false)}
                className="text-gray-400 hover:text-white p-1 rounded-lg hover:bg-gray-800/50 transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateCustomPersona} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs text-gray-300 font-semibold">AI Assistant Name *</label>
                  <input 
                    type="text" 
                    required
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder="e.g. Einstein"
                    className="w-full p-2.5 bg-[#141b30] border border-gray-800 focus:border-indigo-500/60 rounded-xl text-xs placeholder-gray-600 outline-none text-white transition-all"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs text-gray-300 font-semibold">Role / Specialty *</label>
                  <input 
                    type="text" 
                    required
                    value={customRole}
                    onChange={(e) => setCustomRole(e.target.value)}
                    placeholder="e.g. Physics Guru"
                    className="w-full p-2.5 bg-[#141b30] border border-gray-800 focus:border-indigo-500/60 rounded-xl text-xs placeholder-gray-600 outline-none text-white transition-all"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-gray-300 font-semibold">Short Description</label>
                <input 
                  type="text" 
                  value={customDesc}
                  onChange={(e) => setCustomDesc(e.target.value)}
                  placeholder="What is the main focus or description of this agent?"
                  className="w-full p-2.5 bg-[#141b30] border border-gray-800 focus:border-indigo-500/60 rounded-xl text-xs placeholder-gray-600 outline-none text-white transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-gray-300 font-semibold">Core System Instructions *</label>
                <textarea 
                  rows={4}
                  required
                  value={customInstruction}
                  onChange={(e) => setCustomInstruction(e.target.value)}
                  placeholder="Define how the AI should reason, speak, prioritize, and structure its responses..."
                  className="w-full p-2.5 bg-[#141b30] border border-gray-800 focus:border-indigo-500/60 rounded-xl text-xs placeholder-gray-600 outline-none text-white resize-none transition-all font-mono"
                />
              </div>

              {/* Avatar Icon and Color Selector */}
              <div className="grid grid-cols-2 gap-4 col-span-2">
                <div className="space-y-1.5">
                  <label className="text-xs text-gray-300 font-semibold">Avatar Icon</label>
                  <div className="flex space-x-2">
                    {['cpu', 'code', 'sparkles', 'brain', 'zap'].map((icon) => {
                      let Icon = Cpu;
                      if (icon === 'code') Icon = Code;
                      if (icon === 'sparkles') Icon = Sparkles;
                      if (icon === 'brain') Icon = Brain;
                      if (icon === 'zap') Icon = Zap;
                      return (
                        <button
                          key={icon}
                          type="button"
                          onClick={() => setCustomIcon(icon)}
                          className={`p-2 rounded-xl border transition-all cursor-pointer ${
                            customIcon === icon 
                              ? 'bg-indigo-600/20 border-indigo-500 text-indigo-400 shadow shadow-indigo-500/10' 
                              : 'bg-[#141b30] border-gray-800 text-gray-400 hover:text-white'
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs text-gray-300 font-semibold">Theme Accent</label>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {['indigo', 'emerald', 'purple', 'amber', 'rose', 'cyan'].map((color) => {
                      let colorClass = 'bg-indigo-500';
                      if (color === 'emerald') colorClass = 'bg-emerald-500';
                      if (color === 'purple') colorClass = 'bg-purple-500';
                      if (color === 'amber') colorClass = 'bg-amber-500';
                      if (color === 'rose') colorClass = 'bg-rose-500';
                      if (color === 'cyan') colorClass = 'bg-cyan-500';
                      return (
                        <button
                          key={color}
                          type="button"
                          onClick={() => setCustomColor(color)}
                          className={`h-5 w-5 rounded-full ${colorClass} transition-transform cursor-pointer ${
                            customColor === color ? 'scale-125 ring-2 ring-white/60' : 'hover:scale-110'
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="pt-2 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setIsCreatingPersona(false)}
                  className="px-4 py-2 bg-[#141b30] border border-gray-800 rounded-xl text-xs text-gray-300 hover:text-white hover:bg-gray-800/80 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-semibold rounded-xl text-xs shadow-lg shadow-indigo-500/15 transition-all cursor-pointer"
                >
                  Deploy AI Persona
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
