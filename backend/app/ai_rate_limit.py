"""In-process rate limit for OpenAI-backed routes (Phase 11: 10 calls / profile / hour)."""

from __future__ import annotations

import threading
import time
from collections import defaultdict
from uuid import UUID

from fastapi import HTTPException, status

_WINDOW_S = 3600.0
_LIMIT = 10
_lock = threading.Lock()
_calls: dict[tuple[str, str], list[float]] = defaultdict(list)


def enforce_ai_calls_per_profile_hour(profile_id: UUID, bucket: str) -> None:
    """Raise 429 when this profile has exhausted the hourly AI call budget."""

    key = (str(profile_id), bucket)
    now = time.monotonic()
    with _lock:
        ts = _calls[key]
        ts[:] = [t for t in ts if now - t < _WINDOW_S]
        if len(ts) >= _LIMIT:
            raise HTTPException(
                status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Too many AI requests for this profile in the last hour. Try again later.",
            )
        ts.append(now)
