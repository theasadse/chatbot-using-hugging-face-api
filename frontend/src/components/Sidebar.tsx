"use client";

import React from "react";
import { Bot, Plus, Settings, MessageSquare, Trash2 } from "lucide-react";
import { ChatSession } from "@/types";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  sessions: { [id: string]: ChatSession };
  currentSessionId: string | null;
  onSelectSession: (id: string) => void;
  onNewChat: () => void;
  onDeleteSession: (id: string, e: React.MouseEvent) => void;
  onOpenSettings: () => void;
}

export default function Sidebar({
  isOpen,
  onClose,
  sessions,
  currentSessionId,
  onSelectSession,
  onNewChat,
  onDeleteSession,
  onOpenSettings,
}: SidebarProps) {
  // Sort session IDs by creation timestamp desc (newer first)
  const sortedSessionIds = Object.keys(sessions).sort((a, b) => b.localeCompare(a));

  return (
    <aside className={`sidebar ${isOpen ? "open" : ""}`} id="sidebar">
      <div className="sidebar-header">
        <div className="logo-area">
          <div className="logo-icon">
            <Bot className="icon-pulse" />
          </div>
          <span className="logo-text">
            DeepSeek <span className="gradient-text">Pro</span>
          </span>
        </div>
        <button className="new-chat-btn" onClick={onNewChat}>
          <Plus size={18} />
          <span>New Chat</span>
        </button>
      </div>

      <div className="chat-history">
        {sortedSessionIds.map((id) => {
          const session = sessions[id];
          const isActive = id === currentSessionId;
          return (
            <div
              key={id}
              className={`history-item ${isActive ? "active" : ""}`}
              onClick={() => {
                onSelectSession(id);
                onClose(); // Close mobile sidebar
              }}
            >
              <div className="history-item-content">
                <MessageSquare size={16} />
                <span className="history-title">
                  {session.title || "New Conversation"}
                </span>
              </div>
              <button
                className="delete-chat-btn"
                title="Delete Conversation"
                onClick={(e) => onDeleteSession(id, e)}
              >
                <Trash2 size={14} />
              </button>
            </div>
          );
        })}
      </div>

      <div className="sidebar-footer">
        <button className="sidebar-action-btn" onClick={onOpenSettings}>
          <Settings size={18} />
          <span>Settings</span>
        </button>
      </div>
    </aside>
  );
}
