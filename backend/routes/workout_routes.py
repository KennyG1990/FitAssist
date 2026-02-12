from fastapi import APIRouter, Depends, HTTPException
from models import UserResponse, UserInDB, PostInDB
from auth import db, get_current_user
from datetime import datetime, timedelta

router = APIRouter(prefix="/workouts", tags=["workouts"])

@router.post("/complete", response_model=UserResponse)
async def complete_workout(current_user: UserInDB = Depends(get_current_user)):
    now = datetime.utcnow()
    
    # Calculate coins (e.g., 10 coins per workout)
    coins_earned = 10
    
    # Update Streak Logic
    last_workout = current_user.last_workout_date
    new_streak = current_user.streak_days
    
    if last_workout:
        # Check days difference
        diff = (now.date() - last_workout.date()).days
        if diff == 1:
            new_streak += 1
        elif diff == 0:
            pass # Same day
        else:
            new_streak = 1
    else:
        new_streak = 1 # First workout
        
    # Bonus for 7 day streak
    if new_streak > 0 and new_streak % 7 == 0 and current_user.streak_days != new_streak:
        coins_earned += 50
        
    # Update User
    await db.users.update_one(
        {"username": current_user.username},
        {
            "$inc": {"fit_coins": coins_earned},
            "$set": {
                "streak_days": new_streak, 
                "last_workout_date": now
            }
        }
    )
    
    # Auto-post to feed
    new_post = PostInDB(
        user_id=current_user.id,
        username=current_user.username,
        user_avatar=current_user.avatar,
        content=f"Just crushed a workout! 💪 Earned {coins_earned} FitCoins! Streak: {new_streak} days 🔥",
        type="workout_complete"
    )
    await db.posts.insert_one(new_post.dict())
    
    # Return updated user
    updated_user_doc = await db.users.find_one({"username": current_user.username})
    return UserInDB(**updated_user_doc)
