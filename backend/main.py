import asyncio
import os
from typing import List

import aiosqlite
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import httpx

app = FastAPI()

# Allow frontend (Vite dev server) to call the backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DB_PATH = os.getenv("CHAT_DB_PATH", "chat_history.db")
# Use /api/chat — the structured multi-turn conversation endpoint
OLLAMA_CHAT_URL = os.getenv("OLLAMA_URL", "http://localhost:11434/api/chat")
MODEL = os.getenv("OLLAMA_MODEL", "llama3:latest")


class ChatMessage(BaseModel):
    role: str   # "user" or "assistant"
    content: str


class ChatRequest(BaseModel):
    message: str


async def init_db():
    async with aiosqlite.connect(DB_PATH) as db:
        await db.execute(
            """
            CREATE TABLE IF NOT EXISTS messages (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                role TEXT NOT NULL,
                content TEXT NOT NULL,
                timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
            )
            """
        )
        await db.commit()


@app.on_event("startup")
async def startup_event():
    await init_db()


async def store_message(role: str, content: str):
    async with aiosqlite.connect(DB_PATH) as db:
        await db.execute(
            "INSERT INTO messages (role, content) VALUES (?, ?)", (role, content)
        )
        await db.commit()


async def get_history(limit: int = 20) -> List[ChatMessage]:
    async with aiosqlite.connect(DB_PATH) as db:
        cursor = await db.execute(
            "SELECT role, content FROM messages ORDER BY id DESC LIMIT ?", (limit,)
        )
        rows = await cursor.fetchall()
        return [ChatMessage(role=row[0], content=row[1]) for row in reversed(rows)]


async def query_ollama(messages: list) -> str:
    """
    Send structured messages to Ollama /api/chat and return the reply text.
    Retries once on transient errors.
    """
    payload = {
        "model": MODEL,
        "messages": messages,
        "stream": False,
    }

    last_error = "Unknown error"
    for attempt in range(2):
        try:
            async with httpx.AsyncClient() as client:
                resp = await client.post(OLLAMA_CHAT_URL, json=payload, timeout=120)

            if resp.status_code == 404:
                raise HTTPException(
                    status_code=502,
                    detail=f"Model '{MODEL}' not found. Run: ollama pull {MODEL}",
                )
            if not resp.is_success:
                raise HTTPException(
                    status_code=502,
                    detail=f"Ollama returned HTTP {resp.status_code}: {resp.text[:300]}",
                )

            data = resp.json()
            print("[Backend] Ollama raw response keys:", list(data.keys()))

            # /api/chat returns: {"message": {"role": "assistant", "content": "..."}}
            msg = data.get("message")
            if isinstance(msg, dict):
                content = msg.get("content", "")
                if content and content.strip():
                    return content.strip()

            # Fallback: /api/generate style response
            content = data.get("response", "")
            if content and content.strip():
                return content.strip()

            print("[Backend] Empty content in response. Full data:", data)
            return "I received an empty response from the AI. Please try sending your message again."

        except HTTPException:
            raise

        except httpx.ConnectError as exc:
            last_error = "Cannot connect to Ollama. Make sure 'ollama serve' is running in a terminal."
            print(f"[Backend] ConnectError (attempt {attempt + 1}): {exc}")

        except httpx.TimeoutException:
            last_error = "Ollama is taking too long. The model may still be loading — please wait a moment and try again."
            print(f"[Backend] Timeout (attempt {attempt + 1})")

        except httpx.HTTPError as exc:
            last_error = f"HTTP error with Ollama: {exc}"
            print(f"[Backend] HTTPError (attempt {attempt + 1}): {exc}")

        except Exception as exc:
            last_error = f"Unexpected error: {exc}"
            print(f"[Backend] Unexpected error (attempt {attempt + 1}): {exc}")

        if attempt == 0:
            await asyncio.sleep(1)

    raise HTTPException(status_code=502, detail=last_error)


@app.post("/api/chat")
async def chat_endpoint(req: ChatRequest):
    user_msg = req.message.strip()
    if not user_msg:
        return {"response": "Please enter a message."}

    # Store user message BEFORE querying (so it's part of history)
    await store_message("user", user_msg)

    # Build structured message list from history (Ollama /api/chat format)
    history = await get_history(limit=20)
    messages = [
        {"role": msg.role, "content": msg.content}
        for msg in history
        # Only include real roles Ollama understands; skip stored error messages
        if msg.role in ("user", "assistant") and not msg.content.startswith("⚠️")
    ]

    # Query Ollama
    try:
        assistant_reply = await query_ollama(messages)
    except HTTPException as exc:
        assistant_reply = f"⚠️ {exc.detail}"

    await store_message("assistant", assistant_reply)
    return {"response": assistant_reply}


@app.get("/api/history")
async def get_chat_history(limit: int = 100):
    history = await get_history(limit)
    return {"messages": [msg.model_dump() for msg in history]}


@app.get("/api/health")
async def health_check():
    try:
        async with httpx.AsyncClient() as client:
            resp = await client.get("http://localhost:11434/api/tags", timeout=5)
        models = [m["name"] for m in resp.json().get("models", [])]
        ollama_ok = True
        ollama_msg = f"Ollama running. Models: {models}"
    except Exception as exc:
        ollama_ok = False
        ollama_msg = f"Ollama NOT running: {exc}"

    return {"backend": "ok", "ollama": ollama_ok, "ollama_message": ollama_msg, "model": MODEL}
