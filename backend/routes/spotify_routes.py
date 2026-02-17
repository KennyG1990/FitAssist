from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import RedirectResponse
from auth import db, get_current_user
from models import UserInDB
import spotipy
from spotipy.oauth2 import SpotifyOAuth
import os
from typing import Optional
from pydantic import BaseModel

router = APIRouter(prefix="/spotify", tags=["spotify"])

SPOTIFY_CLIENT_ID = os.environ.get("SPOTIFY_CLIENT_ID", "")
SPOTIFY_CLIENT_SECRET = os.environ.get("SPOTIFY_CLIENT_SECRET", "")
SPOTIFY_REDIRECT_URI = os.environ.get("SPOTIFY_REDIRECT_URI", "")
SPOTIFY_SCOPES = "user-read-playback-state user-modify-playback-state user-read-currently-playing user-read-private streaming"

# Energy profiles per workout type — maps to Spotify audio features
ENERGY_PROFILES = {
    "hiit": {"target_energy": 0.9, "min_tempo": 140, "max_tempo": 180, "target_valence": 0.7, "genres": ["edm", "hip-hop", "electronic"]},
    "cardio": {"target_energy": 0.8, "min_tempo": 128, "max_tempo": 155, "target_valence": 0.75, "genres": ["pop", "dance", "electronic"]},
    "interval": {"target_energy": 0.85, "min_tempo": 130, "max_tempo": 165, "target_valence": 0.65, "genres": ["electronic", "hip-hop", "rock"]},
    "power": {"target_energy": 0.75, "min_tempo": 100, "max_tempo": 135, "target_valence": 0.5, "genres": ["rock", "metal", "hip-hop"]},
    "strength": {"target_energy": 0.7, "min_tempo": 95, "max_tempo": 130, "target_valence": 0.55, "genres": ["hip-hop", "rock", "electronic"]},
    "mobility": {"target_energy": 0.3, "min_tempo": 60, "max_tempo": 95, "target_valence": 0.6, "genres": ["chill", "ambient", "acoustic"]},
}


def get_sp_oauth(state: Optional[str] = None):
    return SpotifyOAuth(
        client_id=SPOTIFY_CLIENT_ID,
        client_secret=SPOTIFY_CLIENT_SECRET,
        redirect_uri=SPOTIFY_REDIRECT_URI,
        scope=SPOTIFY_SCOPES,
        show_dialog=True,
        state=state,
    )


@router.get("/login")
async def spotify_login(current_user: UserInDB = Depends(get_current_user)):
    """Get Spotify authorization URL. Frontend opens this in a browser."""
    sp_oauth = get_sp_oauth(state=current_user.username)
    auth_url = sp_oauth.get_authorize_url()
    return {"auth_url": auth_url}


@router.get("/callback")
async def spotify_callback(code: str, state: Optional[str] = None):
    """Handle Spotify OAuth callback — exchanges code for tokens, stores them."""
    sp_oauth = get_sp_oauth()
    try:
        token_info = sp_oauth.get_access_token(code, as_dict=True)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Token exchange failed: {str(e)}")

    # Store tokens associated with the user
    if state:
        await db.spotify_tokens.update_one(
            {"username": state},
            {"$set": {
                "username": state,
                "access_token": token_info["access_token"],
                "refresh_token": token_info["refresh_token"],
                "expires_at": token_info["expires_at"],
            }},
            upsert=True,
        )

    # Redirect to frontend with success
    frontend_url = SPOTIFY_REDIRECT_URI.rsplit("/api/", 1)[0]
    return RedirectResponse(url=f"{frontend_url}?spotify=connected")


async def get_spotify_client(username: str) -> spotipy.Spotify:
    """Get an authenticated Spotify client for a user, refreshing token if needed."""
    token_doc = await db.spotify_tokens.find_one({"username": username})
    if not token_doc:
        raise HTTPException(status_code=401, detail="Spotify not connected")

    sp_oauth = get_sp_oauth()
    token_info = {
        "access_token": token_doc["access_token"],
        "refresh_token": token_doc["refresh_token"],
        "expires_at": token_doc["expires_at"],
    }

    if sp_oauth.is_token_expired(token_info):
        token_info = sp_oauth.refresh_access_token(token_doc["refresh_token"])
        await db.spotify_tokens.update_one(
            {"username": username},
            {"$set": {
                "access_token": token_info["access_token"],
                "refresh_token": token_info.get("refresh_token", token_doc["refresh_token"]),
                "expires_at": token_info["expires_at"],
            }},
        )

    return spotipy.Spotify(auth=token_info["access_token"])


@router.get("/status")
async def spotify_status(current_user: UserInDB = Depends(get_current_user)):
    """Check if Spotify is connected and get profile info."""
    token_doc = await db.spotify_tokens.find_one({"username": current_user.username})
    if not token_doc:
        return {"connected": False}
    try:
        sp = await get_spotify_client(current_user.username)
        profile = sp.me()
        return {
            "connected": True,
            "display_name": profile.get("display_name"),
            "product": profile.get("product"),
            "is_premium": profile.get("product") == "premium",
            "image": profile.get("images", [{}])[0].get("url") if profile.get("images") else None,
        }
    except Exception:
        return {"connected": False}


@router.get("/playback")
async def get_playback(current_user: UserInDB = Depends(get_current_user)):
    """Get current playback state."""
    sp = await get_spotify_client(current_user.username)
    state = sp.current_playback()
    if not state:
        return {"is_playing": False}
    track = state.get("item", {})
    return {
        "is_playing": state.get("is_playing", False),
        "track_name": track.get("name"),
        "artist": ", ".join(a["name"] for a in track.get("artists", [])),
        "album_art": track.get("album", {}).get("images", [{}])[0].get("url"),
        "progress_ms": state.get("progress_ms"),
        "duration_ms": track.get("duration_ms"),
        "device": state.get("device", {}).get("name"),
    }


class PlayRequest(BaseModel):
    track_uri: Optional[str] = None
    context_uri: Optional[str] = None


@router.post("/play")
async def play(req: PlayRequest, current_user: UserInDB = Depends(get_current_user)):
    sp = await get_spotify_client(current_user.username)
    try:
        if req.track_uri:
            sp.start_playback(uris=[req.track_uri])
        elif req.context_uri:
            sp.start_playback(context_uri=req.context_uri)
        else:
            sp.start_playback()
        return {"status": "playing"}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/pause")
async def pause(current_user: UserInDB = Depends(get_current_user)):
    sp = await get_spotify_client(current_user.username)
    try:
        sp.pause_playback()
        return {"status": "paused"}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/next")
async def next_track(current_user: UserInDB = Depends(get_current_user)):
    sp = await get_spotify_client(current_user.username)
    sp.next_track()
    return {"status": "skipped"}


@router.post("/previous")
async def previous_track(current_user: UserInDB = Depends(get_current_user)):
    sp = await get_spotify_client(current_user.username)
    sp.previous_track()
    return {"status": "previous"}


@router.get("/recommendations")
async def get_recommendations(
    workout_type: str = "strength",
    limit: int = 20,
    current_user: UserInDB = Depends(get_current_user),
):
    """Get workout-energy-matched song recommendations via search."""
    sp = await get_spotify_client(current_user.username)
    profile = ENERGY_PROFILES.get(workout_type.lower(), ENERGY_PROFILES["strength"])

    # Spotify deprecated /v1/recommendations. Use search with workout-themed queries.
    SEARCH_QUERIES: dict = {
        "hiit": ["hiit workout", "high energy workout mix", "gym beast mode"],
        "cardio": ["cardio workout", "running music", "dance workout"],
        "interval": ["interval training music", "EDM workout", "high energy electronic"],
        "power": ["power lifting music", "heavy workout", "metal gym"],
        "strength": ["gym motivation", "hip hop workout", "lifting music"],
        "mobility": ["yoga music", "stretching chill", "relaxing ambient"],
    }
    queries = SEARCH_QUERIES.get(workout_type.lower(), SEARCH_QUERIES["strength"])

    try:
        tracks = []
        seen_ids = set()
        per_query = max(limit // len(queries), 5)

        for q in queries:
            results = sp.search(q=q, type="track", limit=per_query)
            for t in results.get("tracks", {}).get("items", []):
                if t["id"] not in seen_ids:
                    seen_ids.add(t["id"])
                    tracks.append({
                        "id": t["id"],
                        "name": t["name"],
                        "artist": ", ".join(a["name"] for a in t["artists"]),
                        "album_art": t["album"]["images"][0]["url"] if t["album"]["images"] else None,
                        "uri": t["uri"],
                        "duration_ms": t["duration_ms"],
                        "preview_url": t.get("preview_url"),
                    })
            if len(tracks) >= limit:
                break

        return {"tracks": tracks[:limit], "workout_type": workout_type, "energy": profile["target_energy"]}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/search")
async def search_tracks(
    q: str,
    limit: int = 15,
    current_user: UserInDB = Depends(get_current_user),
):
    sp = await get_spotify_client(current_user.username)
    results = sp.search(q, limit=limit, type="track")
    tracks = []
    for t in results["tracks"]["items"]:
        tracks.append({
            "id": t["id"],
            "name": t["name"],
            "artist": ", ".join(a["name"] for a in t["artists"]),
            "album_art": t["album"]["images"][0]["url"] if t["album"]["images"] else None,
            "uri": t["uri"],
            "duration_ms": t["duration_ms"],
        })
    return {"tracks": tracks}


@router.post("/disconnect")
async def disconnect_spotify(current_user: UserInDB = Depends(get_current_user)):
    await db.spotify_tokens.delete_one({"username": current_user.username})
    return {"status": "disconnected"}
