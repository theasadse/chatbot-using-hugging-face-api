"use client";

import React, { useRef, useEffect } from "react";
import {
  Menu,
  Sliders,
  Sparkles,
  User,
  Code,
  HelpCircle,
  ArrowUp,
  Bot,
} from "lucide-react";
import { Message } from "@/types";
import { parseMarkdown } from "@/utils/markdown";

interface ChatAreaProps {
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  currentModel: string;
  messages: Message[];
  isGenerating: boolean;
  userInput: string;
  setUserInput: (val: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onSuggestionClick: (prompt: string) => void;
  onOpenSettings: () => void;
}

export default function ChatArea({
  sidebarOpen,
  setSidebarOpen,
  currentModel,
  messages,
  isGenerating,
  userInput,
  setUserInput,
  onSubmit,
  onSuggestionClick,
  onOpenSettings,
}: ChatAreaProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-resize textarea as content changes
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [userInput]);

  // Auto-scroll viewport to the bottom when messages or generating state change
  const scrollToBottom = () => {
    if (viewportRef.current) {
      viewportRef.current.scrollTop = viewportRef.current.scrollHeight;
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isGenerating]);

  // Handle Enter key for form submission (Shift+Enter for newline)
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (userInput.trim() && !isGenerating) {
        // Trigger synthetic submit
        const form = textareaRef.current?.form;
        if (form) {
          form.requestSubmit();
        }
      }
    }
  };

  // Capture copy-code-btn clicks inside dangeroulsySetInnerHTML
  const handleViewportClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    const copyBtn = target.closest(".copy-code-btn") as HTMLButtonElement | null;
    if (copyBtn) {
      const code = copyBtn.getAttribute("data-code");
      if (code) {
        navigator.clipboard.writeText(decodeURIComponent(code));
        const prevText = copyBtn.innerHTML;
        copyBtn.innerHTML = "Copied!";
        copyBtn.classList.add("copied");
        setTimeout(() => {
          copyBtn.innerHTML = prevText;
          copyBtn.classList.remove("copied");
        }, 2000);
      }
    }
  };

  return (
    <main className="chat-container">
      {/* Header */}
      <header className="chat-header">
        <div className="header-info">
          <button
            className="menu-toggle-btn"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            aria-label="Toggle sidebar menu"
          >
            <Menu size={20} />
          </button>
          <div className="active-model-indicator">
            <span className="pulse-dot"></span>
            <span className="model-badge-text" id="header-model-badge">
              {currentModel}
            </span>
          </div>
        </div>
        <div className="header-actions">
          <button
            className="icon-btn"
            onClick={onOpenSettings}
            title="Model & Token Settings"
          >
            <Sliders size={18} />
          </button>
        </div>
      </header>

      {/* Messages Viewport */}
      <div
        className="messages-viewport"
        ref={viewportRef}
        onClick={handleViewportClick}
      >
        {messages.length === 0 ? (
          <div className="welcome-container" id="welcome-container">
            <div className="welcome-icon">
              <Sparkles size={32} />
            </div>
            <h1>How can I assist you today?</h1>
            <p className="subtitle">
              Experience the power of DeepSeek reasoning models and other Hugging Space models via Serverless Inference API.
            </p>

            <div className="welcome-suggestions">
              <div
                className="suggestion-card"
                onClick={() =>
                  onSuggestionClick(
                    "Who are you? Write a brief summary of your model origin."
                  )
                }
              >
                <User size={24} />
                <h4>Who are you?</h4>
                <p>Ask the model to introduce itself</p>
              </div>
              <div
                className="suggestion-card"
                onClick={() =>
                  onSuggestionClick(
                    "Write a Python script to fetch and display cryptocurrency prices using a public API."
                  )
                }
              >
                <Code size={24} />
                <h4>Write Python Script</h4>
                <p>Generate clean, modular code with comments</p>
              </div>
              <div
                className="suggestion-card"
                onClick={() =>
                  onSuggestionClick(
                    "Explain quantum computing in simple terms suitable for a 10-year-old."
                  )
                }
              >
                <HelpCircle size={24} />
                <h4>Explain Quantum Physics</h4>
                <p>Break down complex topics into analogies</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="chat-messages">
            {messages.map((msg, index) => {
              const isUser = msg.role === "user";
              return (
                <div
                  key={index}
                  className={`message-wrapper ${isUser ? "user" : "assistant"}`}
                >
                  <div className="message-avatar">
                    {isUser ? <User size={18} /> : <Bot size={18} />}
                  </div>
                  <div className="message-content-wrapper">
                    <div className="message-sender">
                      {isUser ? "You" : "DeepSeek Pro"}
                    </div>
                    <div
                      className="message-bubble"
                      dangerouslySetInnerHTML={{
                        __html: isUser
                          ? `<p style="white-space: pre-wrap;">${msg.content}</p>`
                          : parseMarkdown(msg.content),
                      }}
                    />
                  </div>
                </div>
              );
            })}

            {isGenerating && (
              <div className="message-wrapper assistant typing-indicator-wrapper">
                <div className="message-avatar">
                  <Bot size={18} />
                </div>
                <div className="message-content-wrapper">
                  <div className="message-sender">DeepSeek Pro</div>
                  <div className="message-bubble">
                    <div className="typing-indicator">
                      <span className="typing-dot"></span>
                      <span className="typing-dot"></span>
                      <span className="typing-dot"></span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Input area */}
      <footer className="chat-input-area">
        <form className="input-form" onSubmit={onSubmit}>
          <div className="input-wrapper">
            <textarea
              ref={textareaRef}
              value={userInput}
              onChange={(e) => setUserInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask me anything... (Press Shift+Enter for new line)"
              rows={1}
            />
            <button
              type="submit"
              className="send-btn"
              disabled={!userInput.trim() || isGenerating}
            >
              <ArrowUp size={18} />
            </button>
          </div>
        </form>
        <div className="input-footer-info">
          <span>
            Queries routed securely via FastAPI proxy. Make sure you set your HF Token in Settings.
          </span>
        </div>
      </footer>
    </main>
  );
}
