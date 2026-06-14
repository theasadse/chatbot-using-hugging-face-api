import os
from typing import List, Dict, Optional
from fastapi import FastAPI, HTTPException, Header
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, StreamingResponse
from pydantic import BaseModel
from huggingface_hub import InferenceClient
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

app = FastAPI(title="Hugging Face AI Chatbot")

# CORS middleware to allow local testing if needed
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
                for chunk in response_stream:
                    content = chunk.choices[0].delta.content
                    if content:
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

# Serve frontend static files
# Make sure the static directory exists
os.makedirs("static", exist_ok=True)

# Mount static directory for JS/CSS assets
app.mount("/static", StaticFiles(directory="static"), name="static")

@app.get("/")
async def read_index():
    return FileResponse("static/index.html")
