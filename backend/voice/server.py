"""Protected Small WebRTC signaling API for KRYPTON voice sessions.

This service intentionally uses a server-side bearer secret for private testing.
Do not embed that secret in an APK. Public/mobile use requires a real user-auth
system that issues short-lived session tokens.
"""
import asyncio
import hmac
import os
from contextlib import asynccontextmanager

from dotenv import load_dotenv
from fastapi import FastAPI, Header, HTTPException
from loguru import logger
from pipecat.transports.smallwebrtc.request_handler import (
    SmallWebRTCPatchRequest,
    SmallWebRTCRequest,
    SmallWebRTCRequestHandler,
)

from bot import run_bot

load_dotenv()

VOICE_ACCESS_TOKEN = os.getenv("KRYPTON_VOICE_ACCESS_TOKEN", "")
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
handler = SmallWebRTCRequestHandler()
active_tasks: dict[str, asyncio.Task] = {}


def require_voice_access(authorization: str | None) -> None:
    """Fail closed unless the request has the configured private bearer token."""
    if len(VOICE_ACCESS_TOKEN) < 32:
        raise HTTPException(
            status_code=503,
            detail="Voice access is not configured. Set a private token of at least 32 characters.",
        )

    scheme, _, supplied = (authorization or "").partition(" ")
    if scheme.lower() != "bearer" or not supplied:
        raise HTTPException(status_code=401, detail="A bearer token is required.")

    if not hmac.compare_digest(supplied, VOICE_ACCESS_TOKEN):
        raise HTTPException(status_code=401, detail="Invalid voice access token.")


def _task_finished(pc_id: str, task: asyncio.Task) -> None:
    # A cancelled older task must not remove a newer task for the same peer ID.
    if active_tasks.get(pc_id) is task:
        active_tasks.pop(pc_id, None)
    try:
        task.result()
    except asyncio.CancelledError:
        logger.info("KRYPTON voice session {} cancelled", pc_id)
    except Exception as exc:
        logger.error("KRYPTON voice session {} failed: {}", pc_id, exc)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    yield
    tasks = list(active_tasks.values())
    for task in tasks:
        task.cancel()
    if tasks:
        await asyncio.gather(*tasks, return_exceptions=True)
    await handler.close()


app = FastAPI(
    title="KRYPTON Voice Signaling",
    version="0.1.0",
    lifespan=lifespan,
)


@app.get("/health")
async def health():
    return {
        "ok": True,
        "service": "krypton-voice",
        "provider": "gemini-live",
        "voice_access_configured": len(VOICE_ACCESS_TOKEN) >= 32,
        "gemini_configured": bool(GEMINI_API_KEY),
    }


@app.post("/api/offer")
async def create_offer(
    request: SmallWebRTCRequest,
    authorization: str | None = Header(default=None),
):
    require_voice_access(authorization)
    if not GEMINI_API_KEY:
        raise HTTPException(status_code=503, detail="Gemini Live is not configured.")

    async def start_voice_pipeline(connection):
        pc_id = connection.pc_id

        previous = active_tasks.get(pc_id)
        if previous and not previous.done():
            previous.cancel()

        task = asyncio.create_task(run_bot(connection), name=f"krypton-voice-{pc_id}")
        active_tasks[pc_id] = task
        task.add_done_callback(lambda finished: _task_finished(pc_id, finished))

    try:
        answer = await handler.handle_web_request(
            request=request,
            webrtc_connection_callback=start_voice_pipeline,
        )
        if answer is None:
            raise HTTPException(status_code=502, detail="WebRTC did not produce an answer.")
        return answer
    except HTTPException:
        raise
    except Exception as exc:
        logger.exception("KRYPTON could not process a WebRTC offer")
        raise HTTPException(status_code=400, detail="Unable to establish the voice connection.") from exc


@app.patch("/api/offer")
async def patch_offer(
    request: SmallWebRTCPatchRequest,
    authorization: str | None = Header(default=None),
):
    require_voice_access(authorization)
    try:
        await handler.handle_patch_request(request)
        return {"status": "success"}
    except HTTPException:
        raise
    except Exception as exc:
        logger.exception("KRYPTON could not process ICE candidates")
        raise HTTPException(status_code=400, detail="Unable to update the WebRTC connection.") from exc
