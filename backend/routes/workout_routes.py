from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Optional
from models import UserResponse, UserInDB, PostInDB
from auth import db, get_current_user
from datetime import datetime, timedelta
import math

router = APIRouter(prefix="/workouts", tags=["workouts"])


class WorkoutCompleteRequest(BaseModel):
    duration_minutes: int = 30  # Workout duration in minutes
    workout_type: str = "strength"  # hiit, cardio, power, strength, mobility, interval
    intensity: str = "intermediate"  # beginner, intermediate, advanced
    num_exercises: int = 5  # Number of exercises completed
    muscle_groups_count: int = 3  # Number of muscle groups targeted


def estimate_calories(
    duration_minutes: int,
    workout_type: str,
    intensity: str,
    num_exercises: int,
    muscle_groups_count: int,
) -> int:
    """
    Estimate calories burned based on workout parameters.
    
    Base calories per minute by workout type (for a ~150lb person):
      - HIIT:     ~12 cal/min
      - Cardio:   ~10 cal/min
      - Interval: ~11 cal/min
      - Power:    ~9 cal/min
      - Strength: ~7 cal/min
      - Mobility: ~4 cal/min
    
    Multipliers:
      - Intensity: beginner=0.7, intermediate=1.0, advanced=1.3
      - Muscle group bonus: +5% per group beyond 2
      - Exercise density bonus: +3% per exercise beyond 4
    """
    base_rates = {
        "hiit": 12,
        "cardio": 10,
        "interval": 11,
        "power": 9,
        "strength": 7,
        "mobility": 4,
    }
    
    intensity_multipliers = {
        "beginner": 0.7,
        "intermediate": 1.0,
        "advanced": 1.3,
    }
    
    # Get base rate (default to strength if unknown type)
    base_rate = base_rates.get(workout_type.lower(), 7)
    
    # Get intensity multiplier
    intensity_mult = intensity_multipliers.get(intensity.lower(), 1.0)
    
    # Muscle group diversity bonus: more groups = more calorie burn
    muscle_bonus = 1.0 + max(0, (muscle_groups_count - 2)) * 0.05
    
    # Exercise density bonus: more exercises = harder workout
    exercise_bonus = 1.0 + max(0, (num_exercises - 4)) * 0.03
    
    # Calculate total
    calories = base_rate * duration_minutes * intensity_mult * muscle_bonus * exercise_bonus
    
    # Add small random-ish variation based on time to feel more "real" (±5%)
    # Using a deterministic approach based on current minute
    minute_seed = datetime.utcnow().minute
    variation = 0.95 + (minute_seed % 10) * 0.01  # 0.95 to 1.04
    
    calories = calories * variation
    
    return max(10, round(calories))  # Minimum 10 calories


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
    
    # Estimate calories burned
    calories_burned = estimate_calories(
        duration_minutes=workout_data.duration_minutes,
        workout_type=workout_data.workout_type,
        intensity=workout_data.intensity,
        num_exercises=workout_data.num_exercises,
        muscle_groups_count=workout_data.muscle_groups_count,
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
        },
    }
