from fastapi import APIRouter, Depends, HTTPException
from auth import db, get_current_user
from models import UserInDB
from typing import Optional, List
from pydantic import BaseModel
from datetime import datetime, timezone
import uuid

router = APIRouter(prefix="/gamification", tags=["gamification"])

# ─── Badge Definitions ───
BADGE_DEFINITIONS = [
    {"id": "first_workout", "name": "First Step", "description": "Complete your first workout", "icon": "footsteps", "category": "milestone"},
    {"id": "streak_7", "name": "Week Warrior", "description": "7-day workout streak", "icon": "flame", "category": "streak"},
    {"id": "streak_30", "name": "Monthly Machine", "description": "30-day workout streak", "icon": "trophy", "category": "streak"},
    {"id": "streak_100", "name": "Unstoppable", "description": "100-day workout streak", "icon": "star", "category": "streak"},
    {"id": "workouts_10", "name": "Getting Started", "description": "Complete 10 workouts", "icon": "barbell", "category": "milestone"},
    {"id": "workouts_50", "name": "Dedicated", "description": "Complete 50 workouts", "icon": "medal", "category": "milestone"},
    {"id": "workouts_100", "name": "Centurion", "description": "Complete 100 workouts", "icon": "ribbon", "category": "milestone"},
    {"id": "calories_1000", "name": "Calorie Crusher", "description": "Burn 1,000 total calories", "icon": "flame", "category": "calorie"},
    {"id": "calories_10000", "name": "Inferno", "description": "Burn 10,000 total calories", "icon": "bonfire", "category": "calorie"},
    {"id": "coins_100", "name": "Coin Collector", "description": "Earn 100 FitCoins", "icon": "cash", "category": "coins"},
    {"id": "coins_500", "name": "Rich Lifter", "description": "Earn 500 FitCoins", "icon": "diamond", "category": "coins"},
    {"id": "pr_set", "name": "New PR!", "description": "Set a personal record", "icon": "trending-up", "category": "strength"},
    {"id": "all_body", "name": "Full Body", "description": "Train upper, core, and lower in one week", "icon": "body", "category": "variety"},
    {"id": "early_bird", "name": "Early Bird", "description": "Work out before 7 AM", "icon": "sunny", "category": "special"},
    {"id": "night_owl", "name": "Night Owl", "description": "Work out after 9 PM", "icon": "moon", "category": "special"},
]


@router.get("/badges/definitions")
async def get_badge_definitions():
    """Return all possible badges."""
    return {"badges": BADGE_DEFINITIONS}


@router.get("/badges/mine")
async def get_my_badges(current_user: UserInDB = Depends(get_current_user)):
    """Return badges earned by the current user."""
    badges_cursor = db.user_badges.find({"username": current_user.username}, {"_id": 0})
    badges = await badges_cursor.to_list(length=100)
    earned_ids = [b["badge_id"] for b in badges]
    result = []
    for bd in BADGE_DEFINITIONS:
        earned_entry = next((b for b in badges if b["badge_id"] == bd["id"]), None)
        result.append({
            **bd,
            "earned": bd["id"] in earned_ids,
            "earned_at": earned_entry["earned_at"] if earned_entry else None,
        })
    return {"badges": result}


async def award_badge(username: str, badge_id: str):
    """Award a badge if not already earned. Returns True if newly awarded."""
    existing = await db.user_badges.find_one({"username": username, "badge_id": badge_id})
    if existing:
        return False
    await db.user_badges.insert_one({
        "username": username,
        "badge_id": badge_id,
        "earned_at": datetime.now(timezone.utc).isoformat(),
    })
    return True


async def check_and_award_badges(username: str):
    """Check all badge conditions for a user and award any earned."""
    user = await db.users.find_one({"username": username})
    if not user:
        return []

    newly_earned = []

    # Count total workouts
    workout_count = await db.workout_history.count_documents({"username": username})
    total_calories = 0
    total_coins = user.get("fit_coins", 0)
    streak = user.get("streak", 0)

    # Sum calories from workout history
    cal_cursor = db.workout_history.find({"username": username}, {"calories_burned": 1, "_id": 0})
    async for doc in cal_cursor:
        total_calories += doc.get("calories_burned", 0)

    # Milestone badges
    if workout_count >= 1 and await award_badge(username, "first_workout"):
        newly_earned.append("first_workout")
    if workout_count >= 10 and await award_badge(username, "workouts_10"):
        newly_earned.append("workouts_10")
    if workout_count >= 50 and await award_badge(username, "workouts_50"):
        newly_earned.append("workouts_50")
    if workout_count >= 100 and await award_badge(username, "workouts_100"):
        newly_earned.append("workouts_100")

    # Streak badges
    if streak >= 7 and await award_badge(username, "streak_7"):
        newly_earned.append("streak_7")
    if streak >= 30 and await award_badge(username, "streak_30"):
        newly_earned.append("streak_30")
    if streak >= 100 and await award_badge(username, "streak_100"):
        newly_earned.append("streak_100")

    # Calorie badges
    if total_calories >= 1000 and await award_badge(username, "calories_1000"):
        newly_earned.append("calories_1000")
    if total_calories >= 10000 and await award_badge(username, "calories_10000"):
        newly_earned.append("calories_10000")

    # Coin badges
    if total_coins >= 100 and await award_badge(username, "coins_100"):
        newly_earned.append("coins_100")
    if total_coins >= 500 and await award_badge(username, "coins_500"):
        newly_earned.append("coins_500")

    return newly_earned


# ─── Leaderboard ───

@router.get("/leaderboard")
async def get_leaderboard(
    metric: str = "fit_coins",
    limit: int = 20,
    current_user: UserInDB = Depends(get_current_user),
):
    """Get leaderboard. Metrics: fit_coins, streak, workouts."""
    valid_metrics = {"fit_coins": "fit_coins", "streak": "streak"}

    if metric == "workouts":
        # Aggregate workout counts
        pipeline = [
            {"$group": {"_id": "$username", "count": {"$sum": 1}}},
            {"$sort": {"count": -1}},
            {"$limit": limit},
        ]
        results = await db.workout_history.aggregate(pipeline).to_list(length=limit)
        entries = []
        for i, r in enumerate(results):
            entries.append({
                "rank": i + 1,
                "username": r["_id"],
                "value": r["count"],
                "is_me": r["_id"] == current_user.username,
            })
        return {"metric": metric, "entries": entries}

    sort_field = valid_metrics.get(metric, "fit_coins")
    users_cursor = db.users.find(
        {},
        {"_id": 0, "username": 1, sort_field: 1}
    ).sort(sort_field, -1).limit(limit)
    users = await users_cursor.to_list(length=limit)

    entries = []
    for i, u in enumerate(users):
        entries.append({
            "rank": i + 1,
            "username": u["username"],
            "value": u.get(sort_field, 0),
            "is_me": u["username"] == current_user.username,
        })

    # If current user not in top N, append their position
    me_in_list = any(e["is_me"] for e in entries)
    if not me_in_list:
        my_rank_pipeline = [
            {"$match": {sort_field: {"$gt": user.get(sort_field, 0)}}},
            {"$count": "higher"},
        ]
        rank_result = await db.users.aggregate(my_rank_pipeline).to_list(1)
        my_rank = (rank_result[0]["higher"] + 1) if rank_result else limit + 1
        entries.append({
            "rank": my_rank,
            "username": current_user.username,
            "value": getattr(current_user, sort_field, 0) if hasattr(current_user, sort_field) else 0,
            "is_me": True,
        })

    return {"metric": metric, "entries": entries}


# ─── Equipment Profile ───

class EquipmentProfile(BaseModel):
    equipment: List[str]  # e.g. ["barbell", "dumbbells", "pull_up_bar", "bench"]


EQUIPMENT_OPTIONS = [
    {"id": "barbell", "name": "Barbell", "icon": "barbell"},
    {"id": "dumbbells", "name": "Dumbbells", "icon": "fitness"},
    {"id": "kettlebell", "name": "Kettlebell", "icon": "bowling-ball"},
    {"id": "pull_up_bar", "name": "Pull-up Bar", "icon": "arrow-up"},
    {"id": "bench", "name": "Bench", "icon": "bed"},
    {"id": "cables", "name": "Cable Machine", "icon": "git-pull-request"},
    {"id": "resistance_bands", "name": "Resistance Bands", "icon": "link"},
    {"id": "bodyweight", "name": "Bodyweight Only", "icon": "body"},
    {"id": "treadmill", "name": "Treadmill", "icon": "walk"},
    {"id": "bike", "name": "Stationary Bike", "icon": "bicycle"},
    {"id": "rowing", "name": "Rowing Machine", "icon": "boat"},
    {"id": "smith_machine", "name": "Smith Machine", "icon": "construct"},
]


@router.get("/equipment/options")
async def get_equipment_options():
    return {"options": EQUIPMENT_OPTIONS}


@router.get("/equipment/mine")
async def get_my_equipment(current_user: UserInDB = Depends(get_current_user)):
    doc = await db.user_equipment.find_one({"username": current_user.username}, {"_id": 0})
    return {"equipment": doc.get("equipment", []) if doc else []}


@router.post("/equipment")
async def save_equipment(profile: EquipmentProfile, current_user: UserInDB = Depends(get_current_user)):
    await db.user_equipment.update_one(
        {"username": current_user.username},
        {"$set": {"username": current_user.username, "equipment": profile.equipment}},
        upsert=True,
    )
    return {"equipment": profile.equipment}


# ─── Progressive Overload Tracking ───

class SetLog(BaseModel):
    exercise_name: str
    set_number: int
    weight: float
    reps: int
    unit: str = "kg"


class OverloadSuggestionRequest(BaseModel):
    exercise_name: str


@router.post("/overload/log")
async def log_set(log: SetLog, current_user: UserInDB = Depends(get_current_user)):
    """Log a set for progressive overload tracking."""
    entry = {
        "id": str(uuid.uuid4()),
        "username": current_user.username,
        "exercise_name": log.exercise_name,
        "set_number": log.set_number,
        "weight": log.weight,
        "reps": log.reps,
        "unit": log.unit,
        "logged_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.overload_logs.insert_one(entry)

    # Check for PR
    best = await db.overload_logs.find_one(
        {"username": current_user.username, "exercise_name": log.exercise_name},
        sort=[("weight", -1)],
    )
    is_pr = best and best.get("weight", 0) <= log.weight and best.get("reps", 0) <= log.reps
    if is_pr:
        await award_badge(current_user.username, "pr_set")

    return {"logged": True, "is_pr": is_pr}


@router.get("/overload/suggest")
async def suggest_overload(
    exercise_name: str,
    current_user: UserInDB = Depends(get_current_user),
):
    """Suggest next session's weight/reps based on last performance."""
    last_sets = await db.overload_logs.find(
        {"username": current_user.username, "exercise_name": exercise_name},
    ).sort("logged_at", -1).limit(5).to_list(5)

    if not last_sets:
        return {"suggestion": None, "message": "No history yet — log your first set!"}

    last = last_sets[0]
    last_weight = last["weight"]
    last_reps = last["reps"]

    # Progressive overload logic:
    # If user hit 12+ reps → suggest increasing weight by 2.5kg/5lb
    # If user hit 8-11 reps → suggest adding 1-2 reps
    # If user hit <8 reps → suggest same weight, try for more reps
    if last_reps >= 12:
        increment = 2.5 if last.get("unit", "kg") == "kg" else 5
        return {
            "suggestion": {
                "weight": last_weight + increment,
                "reps": 8,
                "unit": last.get("unit", "kg"),
            },
            "message": f"Great job hitting {last_reps} reps! Time to go heavier.",
            "last_performance": {"weight": last_weight, "reps": last_reps},
        }
    elif last_reps >= 8:
        return {
            "suggestion": {
                "weight": last_weight,
                "reps": min(last_reps + 1, 12),
                "unit": last.get("unit", "kg"),
            },
            "message": f"Push for {min(last_reps + 1, 12)} reps this time!",
            "last_performance": {"weight": last_weight, "reps": last_reps},
        }
    else:
        return {
            "suggestion": {
                "weight": last_weight,
                "reps": last_reps,
                "unit": last.get("unit", "kg"),
            },
            "message": f"Focus on form — match {last_reps} reps then build up.",
            "last_performance": {"weight": last_weight, "reps": last_reps},
        }


@router.get("/overload/history")
async def overload_history(
    exercise_name: str,
    limit: int = 20,
    current_user: UserInDB = Depends(get_current_user),
):
    """Get recent set history for an exercise."""
    logs = await db.overload_logs.find(
        {"username": current_user.username, "exercise_name": exercise_name},
        {"_id": 0},
    ).sort("logged_at", -1).limit(limit).to_list(limit)
    return {"exercise_name": exercise_name, "history": logs}
