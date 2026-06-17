"use client";

import React, { useState, useEffect } from "react";
import Sidebar from "@/components/Sidebar";
import ChatArea from "@/components/ChatArea";
import SettingsDrawer from "@/components/SettingsDrawer";
import { Message, ChatSession, AppSettings } from "@/types";

export default function Home() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [sessions, setSessions] = useState<{ [id: string]: ChatSession }>({});
  const [isGenerating, setIsGenerating] = useState(false);
  const [userInput, setUserInput] = useState("");

  const [settings, setSettings] = useState<AppSettings>({
    hfToken: "",
    model: "deepseek-ai/DeepSeek-R1-Distill-Qwen-1.5B",
    customModel: "",
    temperature: 0.7,
  });

  // Load configuration and chat sessions from LocalStorage on mount
  useEffect(() => {
    // 1. Load settings
    const savedSettings = localStorage.getItem("hf_chatbot_settings");
    if (savedSettings) {
      try {
        setSettings(JSON.parse(savedSettings));
      } catch (e) {
        console.error("Error parsing settings", e);
      }
    }

    // 2. Load sessions
    const savedSessions = localStorage.getItem("hf_chatbot_sessions");
    let loadedSessions: { [id: string]: ChatSession } = {};
    if (savedSessions) {
      try {
        loadedSessions = JSON.parse(savedSessions);
        setSessions(loadedSessions);
      } catch (e) {
        console.error("Error parsing sessions", e);
      }
    }

    const sessionIds = Object.keys(loadedSessions);
    if (sessionIds.length > 0) {
      // Sort in descending order to load the most recent session
      const sorted = sessionIds.sort((a, b) => b.localeCompare(a));
      setCurrentSessionId(sorted[0]);
    } else {
      // Start a clean session
      const newId = Date.now().toString();
      const newSession = {
        title: "New Conversation",
        messages: [],
      };
      const updated = {
        [newId]: newSession,
      };
      setSessions(updated);
      setCurrentSessionId(newId);
      localStorage.setItem("hf_chatbot_sessions", JSON.stringify(updated));
    }
  }, []);

  const startNewSession = () => {
    const newId = Date.now().toString();
    const newSession = {
      title: "New Conversation",
      messages: [],
    };
    const updated = {
      ...sessions,
      [newId]: newSession,
    };
    setSessions(updated);
    setCurrentSessionId(newId);
    localStorage.setItem("hf_chatbot_sessions", JSON.stringify(updated));
  };

  const selectSession = (id: string) => {
    setCurrentSessionId(id);
  };

  const deleteSession = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = { ...sessions };
    delete updated[id];
    setSessions(updated);
    localStorage.setItem("hf_chatbot_sessions", JSON.stringify(updated));

    if (currentSessionId === id) {
      const remaining = Object.keys(updated);
      if (remaining.length > 0) {
        const sorted = remaining.sort((a, b) => b.localeCompare(a));
        setCurrentSessionId(sorted[0]);
      } else {
        // Fallback to start a new blank session if none left
        const newId = Date.now().toString();
        const newSession = {
          title: "New Conversation",
          messages: [],
        };
        const resetSessions = { [newId]: newSession };
        setSessions(resetSessions);
        setCurrentSessionId(newId);
        localStorage.setItem("hf_chatbot_sessions", JSON.stringify(resetSessions));
      }
    }
  };

  const saveSettings = (newSettings: AppSettings) => {
    setSettings(newSettings);
    localStorage.setItem("hf_chatbot_settings", JSON.stringify(newSettings));
    setSettingsOpen(false);
  };

  const handleSuggestionClick = (prompt: string) => {
    setUserInput("");
    submitMessage(prompt);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userInput.trim() || isGenerating) return;
    submitMessage(userInput.trim());
  };

  const submitMessage = async (text: string) => {
    if (!currentSessionId || isGenerating) return;

    setIsGenerating(true);
    setUserInput("");

    // 1. Get current messages and compute next messages list
    const session = sessions[currentSessionId];
    if (!session) {
      setIsGenerating(false);
      return;
    }

    const userMsg: Message = { role: "user", content: text };
    const updatedMessages = [...session.messages, userMsg];

    // Compute title based on first query
    let updatedTitle = session.title;
    if (session.messages.length === 0) {
      updatedTitle = text.length > 28 ? text.substring(0, 25) + "..." : text;
    }

    const updatedSessions = {
      ...sessions,
      [currentSessionId]: {
        title: updatedTitle,
        messages: updatedMessages,
      },
    };

    setSessions(updatedSessions);
    localStorage.setItem("hf_chatbot_sessions", JSON.stringify(updatedSessions));

    // 2. Perform Streaming API Call
    try {
      const headers: HeadersInit = {
        "Content-Type": "application/json",
      };
      if (settings.hfToken) {
        headers["Authorization"] = `Bearer ${settings.hfToken}`;
      }

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: headers,
        body: JSON.stringify({
          messages: updatedMessages,
          model: settings.model,
          temperature: settings.temperature,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        const errorMsg = errorData.detail || "An unexpected error occurred.";

        setSessions((prev) => {
          const currentSession = prev[currentSessionId];
          if (!currentSession) return prev;
          const updated = {
            ...prev,
            [currentSessionId]: {
              ...currentSession,
              messages: [
                ...currentSession.messages,
                {
                  role: "assistant",
                  content: `⚠️ **Error querying API:**\n\n${errorMsg}`,
                },
              ] as Message[],
            },
          };
          localStorage.setItem("hf_chatbot_sessions", JSON.stringify(updated));
          return updated;
        });
      } else {
        const reader = response.body?.getReader();
        if (!reader) {
          throw new Error("Unable to read streaming body.");
        }

        const decoder = new TextDecoder("utf-8");
        let assistantContent = "";
        let done = false;
        let buffer = "";
        let isErrorEvent = false;

        // Initialize empty assistant bubble functionally to start stream
        setSessions((prev) => {
          const currentSession = prev[currentSessionId];
          if (!currentSession) return prev;
          return {
            ...prev,
            [currentSessionId]: {
              ...currentSession,
              messages: [
                ...currentSession.messages,
                { role: "assistant", content: "" },
              ] as Message[],
            },
          };
        });

        while (!done) {
          const { value, done: doneReading } = await reader.read();
          done = doneReading;

          if (value) {
            buffer += decoder.decode(value, { stream: !done });
            const lines = buffer.split("\n");
            buffer = lines.pop() || "";

            for (let line of lines) {
              line = line.trim();
              if (!line) continue;

              if (line.startsWith("event: error")) {
                isErrorEvent = true;
              } else if (line.startsWith("data: ")) {
                const dataStr = line.slice(6);
                let dataContent = dataStr;
                try {
                  const parsed = JSON.parse(dataStr);
                  if (
                    parsed &&
                    typeof parsed === "object" &&
                    "content" in parsed
                  ) {
                    dataContent = parsed.content;
                  }
                } catch {
                  // Fallback to raw string
                }

                if (isErrorEvent) {
                  assistantContent = `⚠️ **Error querying API:**\n\n${dataContent}`;
                } else {
                  assistantContent += dataContent;
                }

                // Update active assistant message state functionally
                setSessions((prev) => {
                  const currentSession = prev[currentSessionId];
                  if (!currentSession || currentSession.messages.length === 0)
                    return prev;
                  const updatedMsgList = [...currentSession.messages];
                  updatedMsgList[updatedMsgList.length - 1] = {
                    role: "assistant",
                    content: assistantContent,
                  };
                  return {
                    ...prev,
                    [currentSessionId]: {
                      ...currentSession,
                      messages: updatedMsgList,
                    },
                  };
                });
              }
            }
          }
        }

        // Save final content to disk
        setSessions((prev) => {
          const currentSession = prev[currentSessionId];
          if (!currentSession || currentSession.messages.length === 0)
            return prev;
          const updatedMsgList = [...currentSession.messages];
          updatedMsgList[updatedMsgList.length - 1] = {
            role: "assistant",
            content: assistantContent,
          };
          const finalSessions = {
            ...prev,
            [currentSessionId]: {
              ...currentSession,
              messages: updatedMsgList,
            },
          };
          localStorage.setItem("hf_chatbot_sessions", JSON.stringify(finalSessions));
          return finalSessions;
        });
      }
    } catch (err) {
      console.error(err);
      setSessions((prev) => {
        const currentSession = prev[currentSessionId];
        if (!currentSession) return prev;
        const updated = {
          ...prev,
          [currentSessionId]: {
            ...currentSession,
            messages: [
              ...currentSession.messages,
              {
                role: "assistant",
                content:
                  "⚠️ **Connection Error:** Could not connect to the backend server. Make sure FastAPI server is running.",
              },
            ] as Message[],
          },
        };
        localStorage.setItem("hf_chatbot_sessions", JSON.stringify(updated));
        return updated;
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const activeSession = currentSessionId ? sessions[currentSessionId] : null;
  const activeMessages = activeSession ? activeSession.messages : [];

  return (
    <div className="app-container">
      <div className="glow-bg-1"></div>
      <div className="glow-bg-2"></div>

      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        sessions={sessions}
        currentSessionId={currentSessionId}
        onSelectSession={selectSession}
        onNewChat={startNewSession}
        onDeleteSession={deleteSession}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <ChatArea
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        currentModel={settings.model}
        messages={activeMessages}
        isGenerating={isGenerating}
        userInput={userInput}
        setUserInput={setUserInput}
        onSubmit={handleSubmit}
        onSuggestionClick={handleSuggestionClick}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <SettingsDrawer
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        onSave={saveSettings}
      />
    </div>
  );
}
