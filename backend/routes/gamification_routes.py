from fastapi import APIRouter, Depends, HTTPException
from auth import db, get_current_user
from models import UserInDB
from typing import Optional, List
from pydantic import BaseModel
from datetime import datetime, timezone
import uuid

router = APIRouter(prefix="/gamification", tags=["gamification"])

# ─── Procedural Milestone System ───

TIER_NAMES = ["Bronze", "Silver", "Gold", "Diamond", "Legendary", "Mythic"]
TIER_ICONS_SUFFIX = ["", "", "", "", "", ""]

MILESTONE_CATEGORIES = {
    "workouts": {
        "label": "Workout Warrior",
        "icon": "barbell",
        "thresholds": [1, 5, 10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10000],
        "unit": "workouts",
        "descriptions": [
            "Complete {n} workout", "Complete {n} workouts", "Complete {n} workouts",
            "Complete {n} workouts", "Complete {n} workouts", "Complete {n} workouts",
        ],
    },
    "streak": {
        "label": "Streak Master",
        "icon": "flame",
        "thresholds": [3, 7, 14, 30, 60, 100, 200, 365, 500, 1000],
        "unit": "days",
        "descriptions": [
            "{n}-day streak", "{n}-day streak", "{n}-day streak",
            "{n}-day streak", "{n}-day streak", "{n}-day streak",
        ],
    },
    "coins": {
        "label": "Coin Tycoon",
        "icon": "cash",
        "thresholds": [100, 500, 1000, 5000, 10000, 50000, 100000, 500000],
        "unit": "coins",
        "descriptions": [
            "Earn {n} FitCoins", "Earn {n:,} FitCoins", "Earn {n:,} FitCoins",
        ],
    },
    "calories": {
        "label": "Calorie Inferno",
        "icon": "bonfire",
        "thresholds": [1000, 5000, 10000, 50000, 100000, 500000, 1000000],
        "unit": "cal",
        "descriptions": [
            "Burn {n:,} calories", "Burn {n:,} calories", "Burn {n:,} calories",
        ],
    },
    "social": {
        "label": "Community Star",
        "icon": "people",
        "thresholds": [1, 5, 10, 25, 50, 100, 250, 500],
        "unit": "posts",
        "descriptions": [
            "Share {n} post", "Share {n} posts", "Share {n} posts",
        ],
    },
}

WORKOUT_TYPES_FOR_MILESTONES = ["hiit", "cardio", "strength", "power", "mobility"]
MUSCLE_GROUPS_FOR_MILESTONES = ["chest", "back", "shoulders", "legs", "core", "biceps", "triceps", "glutes"]
TYPE_MUSCLE_THRESHOLDS = [5, 10, 25, 50, 100, 250, 500]

MONTHLY_THRESHOLDS = [5, 10, 15, 20, 25, 30]


def get_tier(threshold_index: int) -> str:
    if threshold_index < len(TIER_NAMES):
        return TIER_NAMES[threshold_index]
    return f"Mythic {threshold_index - len(TIER_NAMES) + 2}"


def generate_milestone_id(category: str, threshold: int) -> str:
    return f"{category}_{threshold}"


def compute_milestones_for_category(category: str, current_value: int, cfg: dict):
    """Compute earned and next milestone for a category."""
    earned = []
    next_milestone = None
    for i, t in enumerate(cfg["thresholds"]):
        tier = get_tier(i)
        mid = generate_milestone_id(category, t)
        badge = {
            "id": mid,
            "category": category,
            "label": cfg["label"],
            "tier": tier,
            "tier_index": i,
            "threshold": t,
            "icon": cfg["icon"],
            "description": f"{cfg['label']} {tier}: {t:,} {cfg['unit']}",
        }
        if current_value >= t:
            earned.append({**badge, "earned": True})
        else:
            if next_milestone is None:
                next_milestone = {
                    **badge,
                    "earned": False,
                    "current": current_value,
                    "progress": round(current_value / t, 4) if t > 0 else 1,
                }
            break

    # If all thresholds beaten, generate the next one procedurally
    if next_milestone is None and earned:
        last_t = cfg["thresholds"][-1]
        next_t = last_t * 2
        i = len(cfg["thresholds"])
        tier = get_tier(i)
        mid = generate_milestone_id(category, next_t)
        next_milestone = {
            "id": mid,
            "category": category,
            "label": cfg["label"],
            "tier": tier,
            "tier_index": i,
            "threshold": next_t,
            "icon": cfg["icon"],
            "description": f"{cfg['label']} {tier}: {next_t:,} {cfg['unit']}",
            "earned": False,
            "current": current_value,
            "progress": round(current_value / next_t, 4),
        }

    return earned, next_milestone


@router.get("/milestones/progress")
async def get_milestones_progress(current_user: UserInDB = Depends(get_current_user)):
    """Get all milestone categories with earned badges and next targets."""
    user = await db.users.find_one({"username": current_user.username})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    workout_count = await db.workout_history.count_documents({"username": current_user.username})
    total_coins = user.get("fit_coins", 0)
    streak = user.get("streak", 0)

    total_calories = 0
    cal_cursor = db.workout_history.find({"username": current_user.username}, {"calories_burned": 1, "_id": 0})
    async for doc in cal_cursor:
        total_calories += doc.get("calories_burned", 0)

    post_count = await db.posts.count_documents({"username": current_user.username})

    stats = {
        "workouts": workout_count,
        "streak": streak,
        "coins": total_coins,
        "calories": int(total_calories),
        "social": post_count,
    }

    all_earned = []
    next_targets = []

    # Core categories
    for cat_key, cfg in MILESTONE_CATEGORIES.items():
        earned, nxt = compute_milestones_for_category(cat_key, stats.get(cat_key, 0), cfg)
        all_earned.extend(earned)
        if nxt:
            next_targets.append(nxt)

    # Per-workout-type milestones
    for wt in WORKOUT_TYPES_FOR_MILESTONES:
        wt_count = await db.workout_history.count_documents({"username": current_user.username, "workout_type": wt})
        cfg = {
            "label": f"{wt.capitalize()} Pro",
            "icon": "fitness",
            "thresholds": TYPE_MUSCLE_THRESHOLDS,
            "unit": f"{wt} workouts",
        }
        earned, nxt = compute_milestones_for_category(f"type_{wt}", wt_count, cfg)
        all_earned.extend(earned)
        if nxt:
            next_targets.append(nxt)

    # Per-muscle milestones
    for mg in MUSCLE_GROUPS_FOR_MILESTONES:
        mg_count = await db.workout_history.count_documents({
            "username": current_user.username,
            "muscle_groups": mg,
        })
        cfg = {
            "label": f"{mg.capitalize()} Master",
            "icon": "body",
            "thresholds": TYPE_MUSCLE_THRESHOLDS,
            "unit": f"{mg} workouts",
        }
        earned, nxt = compute_milestones_for_category(f"muscle_{mg}", mg_count, cfg)
        all_earned.extend(earned)
        if nxt:
            next_targets.append(nxt)

    # Monthly badges
    now = datetime.now(timezone.utc)
    month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0).isoformat()
    monthly_count = await db.workout_history.count_documents({
        "username": current_user.username,
        "completed_at": {"$gte": month_start},
    })
    month_name = now.strftime("%B %Y")
    monthly_earned = []
    monthly_next = None
    for i, t in enumerate(MONTHLY_THRESHOLDS):
        tier = get_tier(i)
        mid = f"monthly_{now.year}_{now.month}_{t}"
        badge = {
            "id": mid,
            "category": "monthly",
            "label": f"{month_name} Warrior",
            "tier": tier,
            "tier_index": i,
            "threshold": t,
            "icon": "calendar",
            "description": f"{t} workouts in {month_name}",
        }
        if monthly_count >= t:
            monthly_earned.append({**badge, "earned": True})
        elif monthly_next is None:
            monthly_next = {**badge, "earned": False, "current": monthly_count, "progress": round(monthly_count / t, 4)}

    all_earned.extend(monthly_earned)
    if monthly_next:
        next_targets.append(monthly_next)

    # Sort next_targets by progress (closest to completing first)
    next_targets.sort(key=lambda x: x["progress"], reverse=True)

    total_earned = len(all_earned)

    return {
        "stats": stats,
        "total_earned": total_earned,
        "earned": all_earned,
        "next_targets": next_targets[:8],
        "monthly": {"month": month_name, "count": monthly_count, "earned": monthly_earned, "next": monthly_next},
    }


# ─── Streak Goals ───

class StreakGoalUpdate(BaseModel):
    target: int


STREAK_GOAL_SUGGESTIONS = [1, 3, 7, 10, 15, 30, 60, 100, 200, 365, 500, 1000]


@router.get("/streak-goal")
async def get_streak_goal(current_user: UserInDB = Depends(get_current_user)):
    doc = await db.streak_goals.find_one({"username": current_user.username}, {"_id": 0})
    user = await db.users.find_one({"username": current_user.username})
    current_streak = user.get("streak", 0) if user else 0

    if doc:
        target = doc["target"]
        achieved = current_streak >= target
        return {
            "target": target,
            "current_streak": current_streak,
            "progress": round(min(current_streak / target, 1.0), 4) if target > 0 else 1,
            "achieved": achieved,
            "suggestions": STREAK_GOAL_SUGGESTIONS,
            "next_suggestion": next((s for s in STREAK_GOAL_SUGGESTIONS if s > target), target * 2) if achieved else None,
        }

    # Auto-suggest based on current streak
    auto_target = next((s for s in STREAK_GOAL_SUGGESTIONS if s > current_streak), current_streak + 100)
    return {
        "target": None,
        "current_streak": current_streak,
        "progress": 0,
        "achieved": False,
        "suggestions": STREAK_GOAL_SUGGESTIONS,
        "next_suggestion": auto_target,
    }


@router.put("/streak-goal")
async def set_streak_goal(goal: StreakGoalUpdate, current_user: UserInDB = Depends(get_current_user)):
    if goal.target < 1:
        raise HTTPException(status_code=400, detail="Target must be at least 1")
    await db.streak_goals.update_one(
        {"username": current_user.username},
        {"$set": {"username": current_user.username, "target": goal.target, "updated_at": datetime.now(timezone.utc).isoformat()}},
        upsert=True,
    )
    return {"target": goal.target, "status": "set"}


# ─── Legacy badge compatibility ───

BADGE_DEFINITIONS = [
    {"id": "first_workout", "name": "First Step", "description": "Complete your first workout", "icon": "footsteps", "category": "milestone"},
    {"id": "pr_set", "name": "New PR!", "description": "Set a personal record", "icon": "trending-up", "category": "strength"},
    {"id": "early_bird", "name": "Early Bird", "description": "Work out before 7 AM", "icon": "sunny", "category": "special"},
    {"id": "night_owl", "name": "Night Owl", "description": "Work out after 9 PM", "icon": "moon", "category": "special"},
]


@router.get("/badges/definitions")
async def get_badge_definitions():
    return {"badges": BADGE_DEFINITIONS}


@router.get("/badges/mine")
async def get_my_badges(current_user: UserInDB = Depends(get_current_user)):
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
    user = await db.users.find_one({"username": username})
    if not user:
        return []

    newly_earned = []
    workout_count = await db.workout_history.count_documents({"username": username})

    if workout_count >= 1 and await award_badge(username, "first_workout"):
        newly_earned.append("first_workout")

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
        my_user = await db.users.find_one({"username": current_user.username})
        my_val = my_user.get(sort_field, 0) if my_user else 0
        my_rank_pipeline = [
            {"$match": {sort_field: {"$gt": my_val}}},
            {"$count": "higher"},
        ]
        rank_result = await db.users.aggregate(my_rank_pipeline).to_list(1)
        my_rank = (rank_result[0]["higher"] + 1) if rank_result else limit + 1
        entries.append({
            "rank": my_rank,
            "username": current_user.username,
            "value": my_val,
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
