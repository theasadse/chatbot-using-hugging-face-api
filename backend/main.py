import os
from typing import List, Dict, Optional
from fastapi import FastAPI, HTTPException, Header
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from huggingface_hub import InferenceClient
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

app = FastAPI(title="Hugging Face AI Chatbot API")

# CORS middleware to allow local and frontend testing
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class ChatMessage(BaseModel):
    role: str
    content: str

class ChatRequest(BaseModel):
    messages: List[ChatMessage]
    model: str
    temperature: Optional[float] = 0.7
    max_tokens: Optional[int] = 1024

@app.get("/")
async def root():
    return {
        "status": "online",
        "service": "Hugging Face AI Chatbot Proxy API",
        "endpoints": {
            "chat": "/api/chat"
        }
    }

@app.post("/api/chat")
async def chat(request: ChatRequest, authorization: Optional[str] = Header(None)):
    # Extract Hugging Face Token: either from authorization header or environment variable
    if authorization and authorization.startswith("Bearer "):
        hf_token = authorization.split(" ")[1]
        source = "header"
    else:
        hf_token = os.getenv("HF_TOKEN")
        source = "env"
    
    print(f"DEBUG: hf_token loaded from [{source}]. Length: {len(hf_token) if hf_token else 0}, Prefix: {hf_token[:10] if hf_token else 'None'}...")
        
    if not hf_token:
        raise HTTPException(
            status_code=401, 
            detail="Hugging Face Token is missing. Please provide it in settings or set HF_TOKEN environment variable."
        )

    # Initialize Hugging Face Inference Client and stream response
    try:
        client = InferenceClient(token=hf_token)
        formatted_messages = [{"role": msg.role, "content": msg.content} for msg in request.messages]
        
        def event_generator():
            import json
            try:
                response_stream = client.chat_completion(
                    model=request.model,
                    messages=formatted_messages,
                    max_tokens=request.max_tokens,
                    temperature=request.temperature,
                    stream=True
                )
                has_reasoning = False
                started_content = False
                for chunk in response_stream:
                    if not chunk.choices:
                        continue
                    choice = chunk.choices[0]
                    delta = getattr(choice, "delta", None)
                    if not delta:
                        continue
                    
                    # Support reasoning_content if it is present
                    reasoning = getattr(delta, "reasoning_content", None) or getattr(delta, "reasoning", None)
                    if reasoning:
                        if not has_reasoning:
                            has_reasoning = True
                            yield f"data: {json.dumps({'content': '> **Thinking Process:**\n> '})}\n\n"
                        formatted_reasoning = reasoning.replace("\n", "\n> ")
                        yield f"data: {json.dumps({'content': formatted_reasoning})}\n\n"
                        continue
                    
                    content = getattr(delta, "content", None)
                    if content:
                        if has_reasoning and not started_content:
                            started_content = True
                            yield f"data: {json.dumps({'content': '\n\n'})}\n\n"
                        yield f"data: {json.dumps({'content': content})}\n\n"
            except Exception as e:
                error_msg = str(e)
                if "Authorization" in error_msg or "401" in error_msg:
                    friendly_error = "Invalid Hugging Face API Token."
                elif "Model" in error_msg and "not found" in error_msg:
                    friendly_error = f"Model '{request.model}' not found or not loaded on Serverless Inference."
                elif "auto-router" in error_msg:
                    friendly_error = f"Model '{request.model}' is not supported on Serverless Inference, or your API key is invalid. Please select a standard model in settings."
                else:
                    friendly_error = f"Error: {error_msg}"
                yield f"event: error\ndata: {json.dumps({'content': friendly_error})}\n\n"

        return StreamingResponse(event_generator(), media_type="text/event-stream")
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to start stream: {str(e)}")
