from fastapi import APIRouter, Depends, HTTPException, status, Query
from typing import List
from models import UserResponse, UserInDB, PostCreate, PostResponse, PostInDB
from auth import db, get_current_user
from bson import ObjectId

router = APIRouter(prefix="/social", tags=["social"])

@router.get("/search", response_model=List[UserResponse])
async def search_users(q: str = Query(..., min_length=3), current_user: UserInDB = Depends(get_current_user)):
    # Simple regex search for username
    users_cursor = db.users.find({
        "$and": [
            {"username": {"$regex": q, "$options": "i"}},
            {"username": {"$ne": current_user.username}}
        ]
    }).limit(20)
    
    users = await users_cursor.to_list(length=20)
    return [UserInDB(**user) for user in users]

@router.post("/friends/{username}", response_model=UserResponse)
async def add_friend(username: str, current_user: UserInDB = Depends(get_current_user)):
    target_user = await db.users.find_one({"username": username})
    if not target_user:
        raise HTTPException(status_code=404, detail="User not found")
    
    if username in current_user.friends:
        raise HTTPException(status_code=400, detail="Already friends")
    
    # Add to current user's friend list
    await db.users.update_one(
        {"username": current_user.username},
        {"$addToSet": {"friends": username}}
    )
    
    # Add current user to target's friend list (Bi-directional for simplicity in MVP)
    await db.users.update_one(
        {"username": username},
        {"$addToSet": {"friends": current_user.username}}
    )
    
    # Fetch updated user to return
    updated_user = await db.users.find_one({"username": current_user.username})
    return UserInDB(**updated_user)

@router.delete("/friends/{username}", response_model=UserResponse)
async def remove_friend(username: str, current_user: UserInDB = Depends(get_current_user)):
    if username not in current_user.friends:
        raise HTTPException(status_code=400, detail="Not friends")
    
    # Remove from both lists
    await db.users.update_one(
        {"username": current_user.username},
        {"$pull": {"friends": username}}
    )
    
    await db.users.update_one(
        {"username": username},
        {"$pull": {"friends": current_user.username}}
    )
    
    updated_user = await db.users.find_one({"username": current_user.username})
    return UserInDB(**updated_user)

@router.get("/friends", response_model=List[UserResponse])
async def get_friends(current_user: UserInDB = Depends(get_current_user)):
    if not current_user.friends:
        return []
        
    friends_cursor = db.users.find({"username": {"$in": current_user.friends}})
    friends = await friends_cursor.to_list(length=100)
    return [UserInDB(**f) for f in friends]


@router.post("/posts", response_model=PostResponse)
async def create_post(post: PostCreate, current_user: UserInDB = Depends(get_current_user)):
    new_post = PostInDB(
        **post.dict(),
        user_id=current_user.id,
        username=current_user.username,
        user_avatar=current_user.avatar
    )
    
    await db.posts.insert_one(new_post.dict())
    
    return PostResponse(
        **new_post.dict(),
        is_liked_by_me=False,
        likes_count=0
    )

@router.get("/feed", response_model=List[PostResponse])
async def get_feed(current_user: UserInDB = Depends(get_current_user)):
    # Get posts from friends and self
    authors = current_user.friends + [current_user.username]
    
    posts_cursor = db.posts.find(
        {"username": {"$in": authors}}
    ).sort("created_at", -1).limit(50)
    
    posts = await posts_cursor.to_list(length=50)
    
    return [
        PostResponse(
            **p,
            is_liked_by_me=current_user.username in p.get("likes", []),
            likes_count=len(p.get("likes", []))
        ) 
        for p in posts
    ]

@router.post("/posts/{post_id}/like", response_model=PostResponse)
async def like_post(post_id: str, current_user: UserInDB = Depends(get_current_user)):
    post = await db.posts.find_one({"id": post_id})
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
        
    if current_user.username in post.get("likes", []):
        # Unlike
        await db.posts.update_one(
            {"id": post_id},
            {"$pull": {"likes": current_user.username}}
        )
    else:
        # Like
        await db.posts.update_one(
            {"id": post_id},
            {"$addToSet": {"likes": current_user.username}}
        )
        
    updated_post = await db.posts.find_one({"id": post_id})
    return PostResponse(
        **updated_post,
        is_liked_by_me=current_user.username in updated_post.get("likes", []),
        likes_count=len(updated_post.get("likes", []))
    )
