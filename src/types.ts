export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  image?: string; // Optional attached image base64
  generating?: boolean;
}

export type ChatModel = 'gemini-3.5-flash' | 'gemini-3.1-pro-preview';

export interface AIPersona {
  id: string;
  name: string;
  role: string;
  description: string;
  systemInstruction: string;
  avatarIcon: string; // e.g., 'cpu', 'code', 'sparkles', 'brain', 'message'
  themeColor: string; // indigo, green, purple, pink, rose, amber, cyan
  isCustom?: boolean;
}

export interface SavedChat {
  id: string;
  title: string;
  messages: Message[];
  model: ChatModel;
  updatedAt: Date;
}
