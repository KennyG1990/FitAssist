from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional
from datetime import datetime
import uuid

# User Models
class UserBase(BaseModel):
    username: str
    email: EmailStr

class UserCreate(UserBase):
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserInDB(UserBase):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    hashed_password: str
    is_active: bool = True
    created_at: datetime = Field(default_factory=datetime.utcnow)
    
    # Social & Gamification Fields
    avatar: Optional[str] = None
    bio: Optional[str] = None
    fit_coins: int = 0
    streak_days: int = 0
    last_workout_date: Optional[datetime] = None
    
    # Relations (stored as lists of IDs for simplicity in MVP)
    friends: List[str] = []
    badges: List[str] = []
    
    # Premium Status
    is_premium: bool = False
    premium_until: Optional[datetime] = None

class UserResponse(UserBase):
    id: str
    is_active: bool
    created_at: datetime
    avatar: Optional[str] = None
    bio: Optional[str] = None
    fit_coins: int
    streak_days: int
    friends_count: int = 0
    is_premium: bool = False
    
    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    username: Optional[str] = None


class PostBase(BaseModel):
    content: str
    image_url: Optional[str] = None
    workout_data: Optional[dict] = None

class PostCreate(PostBase):
    pass

class PostInDB(PostBase):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    username: str
    user_avatar: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    likes: List[str] = []
    comments: List[dict] = []
    type: str = "text" # text, workout_complete, milestone

class PostResponse(PostInDB):
    is_liked_by_me: bool = False
    likes_count: int = 0
