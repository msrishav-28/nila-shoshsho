import base64
import io
import os
import re
import wave

import httpx
from sarvamai import SarvamAI
from app.deadline import provider_timeout

_SENTENCE_END_RE = re.compile(r"[.!?।॥:;,]$")
_SYMBOL_ONLY_RE = re.compile(r"^[-_=*~.,|#\s]+$")


def clean_speech_text(text):
    """Strip Markdown syntax and decorative symbols for natural TTS output."""
    if not isinstance(text, str) or not text.strip():
        return ""

    normalized = text.replace("\r\n", "\n").replace("\r", "\n")
    normalized = re.sub(r"```[^\n]*\n?", "", normalized)
    normalized = re.sub(r"`([^`]*)`", r"\1", normalized)
    normalized = re.sub(r"!\[([^\]]*)\]\([^)]*\)", r"\1", normalized)
    normalized = re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", normalized)
    normalized = re.sub(r"https?://\S+", "", normalized, flags=re.IGNORECASE)

    cleaned_lines = []
    for raw_line in normalized.split("\n"):
        line = raw_line.strip()
        if not line or _SYMBOL_ONLY_RE.match(line):
            continue

        line = re.sub(r"^#{1,6}\s+", "", line)
        line = re.sub(r"^>\s*", "", line)
        line = re.sub(r"^[-*+•◦▪▸‣→➜➤➢]+\s+", "", line)
        line = re.sub(r"^(\d+)[.)]\s+", r"\1. ", line)
        line = re.sub(
            r"\s*(?:<->|<-->|-->|->|==>|<--|=?>|<-|→|⇒|←|➜|•|◦|▪)\s*",
            ", ",
            line,
        )
        line = re.sub(r"\*\*|__|~~|[*~`|#^]", "", line)
        line = line.replace("_", " ")
        line = re.sub(r"\s*(?:-{2,}|—+|–+)\s*", ", ", line)
        line = re.sub(r"…|\.{2,}", ".", line)
        line = re.sub(r",{2,}", ",", line)
        line = re.sub(r"([!?]){2,}", r"\1", line)
        line = re.sub(r"\s+[.,;:-]+\s+", " ", line)
        line = re.sub(r"([.,!?।॥])\s*[.,;:-]+", r"\1", line)
        line = re.sub(r"\s+", " ", line).lstrip(" ,;-").strip()

        if not line or _SYMBOL_ONLY_RE.match(line):
            continue
        if not _SENTENCE_END_RE.search(line):
            line = f"{line}."
        cleaned_lines.append(line)

    result = " ".join(cleaned_lines)
    result = re.sub(r"\s+", " ", result)
    result = re.sub(r"\s+([.,!?।॥])", r"\1", result)
    return result.strip()


class SpeechUnavailable(Exception):
    def __init__(self, message, status):
        super().__init__(message)
        self.status = status


def synthesize(text, language):
    key = os.environ.get("SARVAM_API_KEY", "").strip()
    if not key:
        raise SpeechUnavailable("Voice speak is not configured", 503)
    try:
        timeout = provider_timeout(30)
        with httpx.Client(timeout=timeout, follow_redirects=False) as transport:
            client = SarvamAI(
                api_subscription_key=key, httpx_client=transport, timeout=timeout
            )
            reply = client.text_to_speech.convert(
                text=text,
                language_code=language,
                model="bulbul:v3",
                speaker="shubh",
                output_audio_codec="wav",
                request_options={"max_retries": 0},
            )
        audio = base64.b64decode(reply.audios[0], validate=True)
        with wave.open(io.BytesIO(audio), "rb") as wav:
            frames = wav.getnframes()
            size = frames * wav.getnchannels() * wav.getsampwidth()
            if frames == 0 or size > len(audio) or len(wav.readframes(frames)) != size:
                raise ValueError("Incomplete waveform")
        return audio
    except Exception as err:
        status = getattr(err, "status_code", None)
        if status in (401, 402, 403, 429):
            raise SpeechUnavailable("Voice provider refused the request", 503) from None
        raise SpeechUnavailable(
            "Voice provider did not return playable audio", 502
        ) from None
