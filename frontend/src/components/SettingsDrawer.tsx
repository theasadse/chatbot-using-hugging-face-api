"use client";

import React, { useState, useEffect } from "react";
import { X, Eye, EyeOff } from "lucide-react";
import { AppSettings } from "@/types";

interface SettingsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AppSettings;
  onSave: (settings: AppSettings) => void;
}

export default function SettingsDrawer({
  isOpen,
  onClose,
  settings,
  onSave,
}: SettingsDrawerProps) {
  const [hfToken, setHfToken] = useState(settings.hfToken);
  const [model, setModel] = useState(settings.model);
  const [customModel, setCustomModel] = useState(settings.customModel);
  const [temperature, setTemperature] = useState(settings.temperature);
  const [showToken, setShowToken] = useState(false);
  const [isCustomModel, setIsCustomModel] = useState(false);

  // Sync internal state with props when settings change or drawer opens
  useEffect(() => {
    setHfToken(settings.hfToken);
    setTemperature(settings.temperature);
    
    const standardModels = [
      "deepseek-ai/DeepSeek-V4-Pro",
      "deepseek-ai/DeepSeek-R1",
      "deepseek-ai/DeepSeek-R1-Distill-Qwen-1.5B",
      "meta-llama/Llama-3.3-70B-Instruct",
      "Qwen/Qwen2.5-Coder-32B-Instruct",
    ];

    if (standardModels.includes(settings.model)) {
      setModel(settings.model);
      setIsCustomModel(false);
      setCustomModel("");
    } else {
      setModel("custom");
      setIsCustomModel(true);
      setCustomModel(settings.model);
    }
  }, [settings, isOpen]);

  const handleModelChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    setModel(value);
    if (value === "custom") {
      setIsCustomModel(true);
    } else {
      setIsCustomModel(false);
    }
  };

  const handleSave = () => {
    const finalModel = model === "custom" ? customModel.trim() : model;
    onSave({
      hfToken: hfToken.trim(),
      model: finalModel || "deepseek-ai/DeepSeek-R1-Distill-Qwen-1.5B",
      customModel: model === "custom" ? customModel.trim() : "",
      temperature,
    });
  };

  return (
    <>
      <div
        className={`settings-backdrop ${isOpen ? "open" : ""}`}
        onClick={onClose}
      />
      <div className={`settings-drawer ${isOpen ? "open" : ""}`}>
        <div className="settings-header">
          <h3>System Settings</h3>
          <button className="close-btn" onClick={onClose} aria-label="Close settings">
            <X size={20} />
          </button>
        </div>

        <div className="settings-body">
          <div className="settings-group">
            <label htmlFor="hf-token-input">Hugging Face API Token</label>
            <div className="password-input-wrapper">
              <input
                id="hf-token-input"
                type={showToken ? "text" : "password"}
                value={hfToken}
                onChange={(e) => setHfToken(e.target.value)}
                placeholder="hf_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
              />
              <button
                type="button"
                className="toggle-password"
                onClick={() => setShowToken(!showToken)}
                aria-label={showToken ? "Hide token" : "Show token"}
              >
                {showToken ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            <p className="help-text">
              Tokens are kept in browser local storage and never stored on the server.
            </p>
          </div>

          <div className="settings-group">
            <label htmlFor="model-select">Select Chat Model</label>
            <select id="model-select" value={model} onChange={handleModelChange}>
              <option value="deepseek-ai/DeepSeek-V4-Pro">
                deepseek-ai/DeepSeek-V4-Pro (Target)
              </option>
              <option value="deepseek-ai/DeepSeek-R1">
                deepseek-ai/DeepSeek-R1 (Reasoning)
              </option>
              <option value="deepseek-ai/DeepSeek-R1-Distill-Qwen-1.5B">
                deepseek-ai/DeepSeek-R1-Distill-Qwen-1.5B (Fast)
              </option>
              <option value="meta-llama/Llama-3.3-70B-Instruct">
                meta-llama/Llama-3.3-70B-Instruct (Balanced)
              </option>
              <option value="Qwen/Qwen2.5-Coder-32B-Instruct">
                Qwen/Qwen2.5-Coder-32B-Instruct (Coding)
              </option>
              <option value="custom">-- Custom Hugging Face Model --</option>
            </select>
          </div>

          {isCustomModel && (
            <div className="settings-group" id="custom-model-group">
              <label htmlFor="custom-model-input">Custom Model Repo ID</label>
              <input
                id="custom-model-input"
                type="text"
                value={customModel}
                onChange={(e) => setCustomModel(e.target.value)}
                placeholder="e.g. deepseek-ai/DeepSeek-R1-Distill-Qwen-32B"
              />
            </div>
          )}

          <div className="settings-group-row">
            <div className="settings-group">
              <label htmlFor="temp-slider">
                Temperature: <span id="temp-val">{temperature.toFixed(1)}</span>
              </label>
              <input
                id="temp-slider"
                type="range"
                min="0"
                max="1.5"
                step="0.1"
                value={temperature}
                onChange={(e) => setTemperature(parseFloat(e.target.value))}
              />
            </div>
          </div>

          <button className="save-settings-btn" onClick={handleSave}>
            Save Configurations
          </button>
        </div>
      </div>
    </>
  );
}
