from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Optional
from models import UserResponse, UserInDB, PostInDB
from auth import db, get_current_user
from datetime import datetime, timedelta
from routes.gamification_routes import check_and_award_badges
import math

router = APIRouter(prefix="/workouts", tags=["workouts"])


class WorkoutCompleteRequest(BaseModel):
    duration_minutes: int = 30
    workout_type: str = "strength"  # hiit, cardio, power, strength, mobility, interval
    intensity: str = "intermediate"  # beginner, intermediate, advanced
    num_exercises: int = 5
    muscle_groups_count: int = 3
    # Optional user profile data for more accurate calorie estimation
    body_weight_kg: Optional[float] = None
    age: Optional[int] = None
    gender: Optional[str] = None  # "male", "female", "other"
    # Optional weight volume data from user's in-workout customization
    total_weight_volume: Optional[float] = None  # sum of (weight * reps) across all exercises


# MET values from the Compendium of Physical Activities (Ainsworth et al.)
# MET = Metabolic Equivalent of Task — 1 MET ~= 1 kcal/kg/hr at rest
MET_VALUES = {
    "hiit":     {"beginner": 8.0, "intermediate": 10.0, "advanced": 12.0},
    "cardio":   {"beginner": 5.0, "intermediate": 7.0,  "advanced": 9.5},
    "interval": {"beginner": 6.0, "intermediate": 8.0,  "advanced": 10.5},
    "power":    {"beginner": 5.5, "intermediate": 8.0,  "advanced": 10.0},
    "strength": {"beginner": 3.5, "intermediate": 5.0,  "advanced": 6.0},
    "mobility": {"beginner": 2.3, "intermediate": 3.0,  "advanced": 3.5},
}

# EPOC (Excess Post-exercise Oxygen Consumption) bonus as a % of workout calories.
# High-intensity work keeps metabolism elevated after exercise.
EPOC_BONUS = {
    "hiit":     {"beginner": 0.06, "intermediate": 0.10, "advanced": 0.15},
    "cardio":   {"beginner": 0.02, "intermediate": 0.04, "advanced": 0.07},
    "interval": {"beginner": 0.05, "intermediate": 0.08, "advanced": 0.12},
    "power":    {"beginner": 0.04, "intermediate": 0.07, "advanced": 0.10},
    "strength": {"beginner": 0.03, "intermediate": 0.06, "advanced": 0.09},
    "mobility": {"beginner": 0.0,  "intermediate": 0.0,  "advanced": 0.01},
}


def estimate_calories(
    duration_minutes: int,
    workout_type: str,
    intensity: str,
    num_exercises: int,
    muscle_groups_count: int,
    body_weight_kg: Optional[float] = None,
    age: Optional[int] = None,
    gender: Optional[str] = None,
    total_weight_volume: Optional[float] = None,
) -> int:
    """
    Estimate calories burned using MET-based formula.
    
    Core formula: Calories = MET x body_weight_kg x duration_hours
    Adjustments for: age, gender, muscle diversity, exercise density, EPOC, weight volume.
    """
    weight = body_weight_kg if body_weight_kg and body_weight_kg > 0 else 70.0
    duration_hours = duration_minutes / 60.0

    wtype = workout_type.lower()
    ilevel = intensity.lower()

    met = MET_VALUES.get(wtype, MET_VALUES["strength"]).get(ilevel, 5.0)

    # Core calorie estimate
    calories = met * weight * duration_hours

    # Age adjustment — metabolism declines ~2% per decade past 30
    if age and age > 30:
        decades_past_30 = (age - 30) / 10.0
        calories *= max(0.80, 1.0 - 0.02 * decades_past_30)

    # Gender adjustment — women have ~5-10% lower caloric expenditure on average
    if gender and gender.lower() == "female":
        calories *= 0.92

    # Muscle group diversity bonus: compound workouts burn more
    if muscle_groups_count > 2:
        calories *= 1.0 + (muscle_groups_count - 2) * 0.03

    # Exercise density bonus: more exercises = harder session
    if num_exercises > 4:
        calories *= 1.0 + (num_exercises - 4) * 0.02

    # EPOC — afterburn effect
    epoc = EPOC_BONUS.get(wtype, EPOC_BONUS["strength"]).get(ilevel, 0.03)
    calories *= (1.0 + epoc)

    # Weight volume bonus: heavier sessions burn more calories
    # Every 1000 kg·reps of total volume adds ~5% up to +20%
    if total_weight_volume and total_weight_volume > 0:
        volume_bonus = min(0.20, (total_weight_volume / 1000.0) * 0.05)
        calories *= (1.0 + volume_bonus)

    return max(10, round(calories))


def calories_to_coins(calories: int) -> int:
    """
    Convert calories to FitCoins.
    
    Formula: 1 coin per 15 calories, minimum 5 coins.
    This means:
      - 15 min mobility workout (~42 cal) ≈ 5 coins (min)
      - 30 min strength workout (~210 cal) ≈ 14 coins
      - 30 min HIIT workout (~360 cal) ≈ 24 coins
      - 45 min cardio advanced (~585 cal) ≈ 39 coins
    """
    coins = math.ceil(calories / 15)
    return max(5, coins)


@router.post("/complete")
async def complete_workout(
    workout_data: WorkoutCompleteRequest = WorkoutCompleteRequest(),
    current_user: UserInDB = Depends(get_current_user),
):
    now = datetime.utcnow()
    
    # Estimate calories burned (using user profile data if available)
    calories_burned = estimate_calories(
        duration_minutes=workout_data.duration_minutes,
        workout_type=workout_data.workout_type,
        intensity=workout_data.intensity,
        num_exercises=workout_data.num_exercises,
        muscle_groups_count=workout_data.muscle_groups_count,
        body_weight_kg=workout_data.body_weight_kg,
        age=workout_data.age,
        gender=workout_data.gender,
        total_weight_volume=workout_data.total_weight_volume,
    )
    
    # Convert calories to coins
    coins_earned = calories_to_coins(calories_burned)
    
    # Update Streak Logic
    last_workout = current_user.last_workout_date
    new_streak = current_user.streak_days
    
    if last_workout:
        diff = (now.date() - last_workout.date()).days
        if diff == 1:
            new_streak += 1
        elif diff == 0:
            pass  # Same day - don't increment
        else:
            new_streak = 1  # Streak broken
    else:
        new_streak = 1  # First workout
        
    # Bonus for 7 day streak milestones
    streak_bonus = 0
    if new_streak > 0 and new_streak % 7 == 0 and current_user.streak_days != new_streak:
        streak_bonus = 50
        coins_earned += streak_bonus
        
    total_coins = coins_earned
    
    # Update User
    await db.users.update_one(
        {"username": current_user.username},
        {
            "$inc": {"fit_coins": total_coins},
            "$set": {
                "streak_days": new_streak, 
                "last_workout_date": now
            }
        }
    )
    
    # Auto-post to feed with calorie info
    workout_emoji = {
        "hiit": "🔥", "cardio": "🏃", "power": "💥",
        "strength": "🏋️", "mobility": "🧘", "interval": "⚡",
    }.get(workout_data.workout_type.lower(), "💪")
    
    post_content = (
        f"Just crushed a {workout_data.duration_minutes}min "
        f"{workout_data.workout_type.upper()} workout! {workout_emoji} "
        f"Burned ~{calories_burned} cal | Earned {total_coins} FitCoins! "
        f"Streak: {new_streak} days 🔥"
    )
    
    new_post = PostInDB(
        user_id=current_user.id,
        username=current_user.username,
        user_avatar=current_user.avatar,
        content=post_content,
        type="workout_complete",
    )
    await db.posts.insert_one(new_post.dict())

    # Save to workout_history for badge tracking
    await db.workout_history.insert_one({
        "username": current_user.username,
        "workout_type": workout_data.workout_type,
        "duration_minutes": workout_data.duration_minutes,
        "intensity": workout_data.intensity,
        "calories_burned": calories_burned,
        "coins_earned": total_coins,
        "completed_at": now.isoformat(),
    })

    # Check and award badges
    new_badges = await check_and_award_badges(current_user.username)

    # Return detailed response
    updated_user_doc = await db.users.find_one({"username": current_user.username})
    user_response = UserInDB(**updated_user_doc)
    
    return {
        "user": {
            "id": user_response.id,
            "username": user_response.username,
            "email": user_response.email,
            "is_active": user_response.is_active,
            "created_at": user_response.created_at.isoformat(),
            "avatar": user_response.avatar,
            "bio": user_response.bio,
            "fit_coins": user_response.fit_coins,
            "streak_days": user_response.streak_days,
            "is_premium": user_response.is_premium,
        },
        "workout_summary": {
            "calories_burned": calories_burned,
            "coins_earned": total_coins,
            "streak_bonus": streak_bonus,
            "new_streak": new_streak,
            "workout_type": workout_data.workout_type,
            "duration_minutes": workout_data.duration_minutes,
            "new_badges": new_badges,
        },
    }
