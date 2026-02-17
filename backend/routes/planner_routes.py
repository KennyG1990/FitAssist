from fastapi import APIRouter, Depends, HTTPException
from auth import db, get_current_user
from models import UserInDB
from pydantic import BaseModel
from typing import Optional
from datetime import datetime, timezone
from bson import ObjectId

router = APIRouter(prefix="/planner", tags=["planner"])


class PlannedWorkout(BaseModel):
    date: str  # ISO date string YYYY-MM-DD
    workout_type: str
    muscle_groups: list[str]
    duration: int = 30
    notes: Optional[str] = None


class UpdatePlannedWorkout(BaseModel):
    workout_type: Optional[str] = None
    muscle_groups: Optional[list[str]] = None
    duration: Optional[int] = None
    notes: Optional[str] = None
    completed: Optional[bool] = None


@router.get("/workouts")
async def get_planned_workouts(
    month: Optional[int] = None,
    year: Optional[int] = None,
    current_user: UserInDB = Depends(get_current_user),
):
    """Get planned workouts for a given month/year."""
    query = {"username": current_user.username}
    if month and year:
        start = f"{year}-{str(month).zfill(2)}-01"
        end_month = month + 1 if month < 12 else 1
        end_year = year if month < 12 else year + 1
        end = f"{end_year}-{str(end_month).zfill(2)}-01"
        query["date"] = {"$gte": start, "$lt": end}

    cursor = db.planned_workouts.find(query).sort("date", 1)
    raw = await cursor.to_list(length=100)
    workouts = []
    for w in raw:
        w["id"] = str(w.pop("_id"))
        workouts.append(w)
    return {"workouts": workouts}


@router.post("/workouts")
async def create_planned_workout(
    workout: PlannedWorkout,
    current_user: UserInDB = Depends(get_current_user),
):
    """Create a planned workout for a specific date."""
    doc = {
        "username": current_user.username,
        "date": workout.date,
        "workout_type": workout.workout_type,
        "muscle_groups": workout.muscle_groups,
        "duration": workout.duration,
        "notes": workout.notes,
        "completed": False,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    result = await db.planned_workouts.insert_one(doc)
    doc.pop("_id", None)
    doc["id"] = str(result.inserted_id)
    return doc


@router.put("/workouts/{workout_id}")
async def update_planned_workout(
    workout_id: str,
    update: UpdatePlannedWorkout,
    current_user: UserInDB = Depends(get_current_user),
):
    """Update a planned workout."""
    update_data = {k: v for k, v in update.dict().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="No fields to update")

    result = await db.planned_workouts.update_one(
        {"_id": ObjectId(workout_id), "username": current_user.username},
        {"$set": update_data},
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Workout not found")
    return {"status": "updated"}


@router.delete("/workouts/{workout_id}")
async def delete_planned_workout(
    workout_id: str,
    current_user: UserInDB = Depends(get_current_user),
):
    """Delete a planned workout."""
    result = await db.planned_workouts.delete_one(
        {"_id": ObjectId(workout_id), "username": current_user.username}
    )
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Workout not found")
    return {"status": "deleted"}
