from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from datetime import timedelta
from models import UserCreate, UserResponse, UserInDB, Token
from auth import db, get_password_hash, verify_password, create_access_token, get_current_user, ACCESS_TOKEN_EXPIRE_MINUTES
import uuid
from datetime import datetime

router = APIRouter(prefix="/auth", tags=["authentication"])

@router.post("/signup", response_model=UserResponse)
async def signup(user: UserCreate):
    # Check if user exists
    user_exists = await db.users.find_one({"email": user.email})
    if user_exists:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )
    
    username_exists = await db.users.find_one({"username": user.username})
    if username_exists:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username already taken"
        )
    
    hashed_password = get_password_hash(user.password)
    user_obj = UserInDB(
        **user.dict(),
        hashed_password=hashed_password,
        fit_coins=50, # Welcome bonus
        streak_days=0
    )
    
    new_user = await db.users.insert_one(user_obj.dict())
    created_user = await db.users.find_one({"_id": new_user.inserted_id})
    return UserInDB(**created_user)

@router.post("/token", response_model=Token)
async def login_for_access_token(form_data: OAuth2PasswordRequestForm = Depends()):
    # We allow login with username OR email for flexibility, but OAuth2 standard uses 'username' field
    user = await db.users.find_one({"username": form_data.username})
    if not user:
         # Try email
         user = await db.users.find_one({"email": form_data.username})
    
    if not user or not verify_password(form_data.password, user["hashed_password"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
        
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user["username"]}, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer"}

@router.get("/me", response_model=UserResponse)
async def read_users_me(current_user: UserInDB = Depends(get_current_user)):
    # Calculate friends count dynamically or store it. For MVP, we use the list length
    friends_count = len(current_user.friends)
    # Convert to UserResponse
    response = UserResponse(
        **current_user.dict(),
        friends_count=friends_count
    )
    return response

@router.post("/upgrade", response_model=UserResponse)
async def upgrade_to_premium(current_user: UserInDB = Depends(get_current_user)):
    """
    Mock endpoint to upgrade user to premium.
    In production, this would verify a purchase receipt from App Store/Stripe.
    """
    if current_user.is_premium:
        # Re-fetch to ensure we have latest structure
        updated_user = await db.users.find_one({"username": current_user.username})
        friends_count = len(updated_user.get("friends", []))
        return UserResponse(**updated_user, friends_count=friends_count)
        
    await db.users.update_one(
        {"username": current_user.username},
        {"$set": {"is_premium": True, "premium_until": datetime(2099, 12, 31)}} # Lifetime for MVP
    )
    
    updated_user = await db.users.find_one({"username": current_user.username})
    friends_count = len(updated_user.get("friends", []))
    
    return UserResponse(
        **updated_user,
        friends_count=friends_count
    )
