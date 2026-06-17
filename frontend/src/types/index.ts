export interface Message {
  role: "user" | "assistant";
  content: string;
}

export interface ChatSession {
  title: string;
  messages: Message[];
}

export interface AppSettings {
  hfToken: string;
  model: string;
  customModel: string;
  temperature: number;
}
