from fastapi import FastAPI, APIRouter, HTTPException, Depends, Header, Request
from fastapi.responses import StreamingResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import jwt
import bcrypt
from io import BytesIO
from reportlab.lib.pagesizes import letter, landscape
from reportlab.pdfgen import canvas
from reportlab.lib.units import inch
from emergentintegrations.payments.stripe.checkout import StripeCheckout, CheckoutSessionResponse, CheckoutStatusResponse, CheckoutSessionRequest

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

JWT_SECRET = os.getenv('JWT_SECRET', 'your-secret-key-change-in-production')
JWT_ALGORITHM = 'HS256'
STRIPE_API_KEY = os.getenv('STRIPE_API_KEY')

app = FastAPI()
api_router = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# Models
class UserRegister(BaseModel):
    email: EmailStr
    password: str
    name: str
    role: str = 'student'

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: str
    name: str
    role: str
    profile_image: Optional[str] = None
    bio: Optional[str] = None
    instructor_approved: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Course(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    description: str
    instructor_id: str
    instructor_name: str
    category: str
    price: float
    level: str
    thumbnail: str
    status: str = 'draft'
    rating_avg: float = 0.0
    total_students: int = 0
    total_reviews: int = 0
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class CourseCreate(BaseModel):
    title: str
    description: str
    category: str
    price: float
    level: str
    thumbnail: str

class Lesson(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    course_id: str
    title: str
    video_url: str
    duration: int
    order: int
    description: Optional[str] = None

class LessonCreate(BaseModel):
    title: str
    video_url: str
    duration: int
    order: int
    description: Optional[str] = None

class Enrollment(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    course_id: str
    enrolled_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    progress_percentage: float = 0.0
    completed: bool = False
    completed_at: Optional[datetime] = None

class Progress(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    lesson_id: str
    watched: bool
    watched_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Quiz(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    course_id: str
    title: str
    questions: List[Dict[str, Any]]

class QuizCreate(BaseModel):
    title: str
    questions: List[Dict[str, Any]]

class QuizAttempt(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    quiz_id: str
    score: float
    answers: List[Dict[str, Any]]
    attempted_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class QuizSubmit(BaseModel):
    answers: List[Dict[str, Any]]

class Review(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    user_name: str
    course_id: str
    rating: int
    comment: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ReviewCreate(BaseModel):
    rating: int
    comment: str

class Wishlist(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    course_id: str
    added_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Comment(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    user_name: str
    course_id: str
    lesson_id: Optional[str] = None
    comment: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class CommentCreate(BaseModel):
    lesson_id: Optional[str] = None
    comment: str

class Certificate(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    user_name: str
    course_id: str
    course_title: str
    issued_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Category(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    description: str
    icon: str

class PaymentTransaction(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    session_id: str
    user_id: Optional[str] = None
    course_id: str
    amount: float
    currency: str
    payment_status: str
    metadata: Dict[str, Any]
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class CheckoutRequest(BaseModel):
    course_id: str
    origin_url: str

# Auth helpers
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str, email: str, role: str) -> str:
    payload = {
        'user_id': user_id,
        'email': email,
        'role': role,
        'exp': datetime.now(timezone.utc) + timedelta(days=30)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(authorization: str = Header(None)):
    if not authorization or not authorization.startswith('Bearer '):
        raise HTTPException(status_code=401, detail='Not authenticated')
    token = authorization.split(' ')[1]
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail='Token expired')
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail='Invalid token')

# Auth routes
@api_router.post("/auth/register")
async def register(user_data: UserRegister):
    existing = await db.users.find_one({"email": user_data.email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail='Email already registered')
    
    user = User(
        email=user_data.email,
        name=user_data.name,
        role=user_data.role,
        instructor_approved=user_data.role != 'instructor'
    )
    
    doc = user.model_dump()
    doc['password_hash'] = hash_password(user_data.password)
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.users.insert_one(doc)
    
    token = create_token(user.id, user.email, user.role)
    return {'token': token, 'user': user}

@api_router.post("/auth/login")
async def login(login_data: UserLogin):
    user_doc = await db.users.find_one({"email": login_data.email}, {"_id": 0})
    if not user_doc or not verify_password(login_data.password, user_doc['password_hash']):
        raise HTTPException(status_code=401, detail='Invalid credentials')
    
    if isinstance(user_doc['created_at'], str):
        user_doc['created_at'] = datetime.fromisoformat(user_doc['created_at'])
    
    user = User(**{k: v for k, v in user_doc.items() if k != 'password_hash'})
    token = create_token(user.id, user.email, user.role)
    return {'token': token, 'user': user}

@api_router.get("/auth/me", response_model=User)
async def get_me(current_user: dict = Depends(get_current_user)):
    user_doc = await db.users.find_one({"id": current_user['user_id']}, {"_id": 0, "password_hash": 0})
    if not user_doc:
        raise HTTPException(status_code=404, detail='User not found')
    
    if isinstance(user_doc['created_at'], str):
        user_doc['created_at'] = datetime.fromisoformat(user_doc['created_at'])
    
    return User(**user_doc)

# Course routes
@api_router.get("/courses", response_model=List[Course])
async def get_courses(
    category: Optional[str] = None,
    level: Optional[str] = None,
    search: Optional[str] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None
):
    query = {"status": "published"}
    if category:
        query["category"] = category
    if level:
        query["level"] = level
    if search:
        query["$or"] = [
            {"title": {"$regex": search, "$options": "i"}},
            {"description": {"$regex": search, "$options": "i"}}
        ]
    if min_price is not None:
        query["price"] = {"$gte": min_price}
    if max_price is not None:
        if "price" in query:
            query["price"]["$lte"] = max_price
        else:
            query["price"] = {"$lte": max_price}
    
    courses = await db.courses.find(query, {"_id": 0}).to_list(1000)
    for course in courses:
        if isinstance(course.get('created_at'), str):
            course['created_at'] = datetime.fromisoformat(course['created_at'])
        if isinstance(course.get('updated_at'), str):
            course['updated_at'] = datetime.fromisoformat(course['updated_at'])
    return courses

@api_router.get("/courses/{course_id}", response_model=Course)
async def get_course(course_id: str):
    course = await db.courses.find_one({"id": course_id}, {"_id": 0})
    if not course:
        raise HTTPException(status_code=404, detail='Course not found')
    
    if isinstance(course.get('created_at'), str):
        course['created_at'] = datetime.fromisoformat(course['created_at'])
    if isinstance(course.get('updated_at'), str):
        course['updated_at'] = datetime.fromisoformat(course['updated_at'])
    
    return Course(**course)

@api_router.post("/courses", response_model=Course)
async def create_course(course_data: CourseCreate, current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['instructor', 'admin']:
        raise HTTPException(status_code=403, detail='Not authorized')
    
    user_doc = await db.users.find_one({"id": current_user['user_id']}, {"_id": 0})
    if current_user['role'] == 'instructor' and not user_doc.get('instructor_approved'):
        raise HTTPException(status_code=403, detail='Instructor not approved')
    
    course = Course(
        **course_data.model_dump(),
        instructor_id=current_user['user_id'],
        instructor_name=user_doc['name'],
        status='draft'
    )
    
    doc = course.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['updated_at'] = doc['updated_at'].isoformat()
    
    await db.courses.insert_one(doc)
    return course

@api_router.put("/courses/{course_id}", response_model=Course)
async def update_course(course_id: str, course_data: CourseCreate, current_user: dict = Depends(get_current_user)):
    course = await db.courses.find_one({"id": course_id}, {"_id": 0})
    if not course:
        raise HTTPException(status_code=404, detail='Course not found')
    
    if current_user['role'] != 'admin' and course['instructor_id'] != current_user['user_id']:
        raise HTTPException(status_code=403, detail='Not authorized')
    
    update_data = course_data.model_dump()
    update_data['updated_at'] = datetime.now(timezone.utc).isoformat()
    
    await db.courses.update_one({"id": course_id}, {"$set": update_data})
    
    updated_course = await db.courses.find_one({"id": course_id}, {"_id": 0})
    if isinstance(updated_course.get('created_at'), str):
        updated_course['created_at'] = datetime.fromisoformat(updated_course['created_at'])
    if isinstance(updated_course.get('updated_at'), str):
        updated_course['updated_at'] = datetime.fromisoformat(updated_course['updated_at'])
    
    return Course(**updated_course)

@api_router.put("/courses/{course_id}/publish")
async def publish_course(course_id: str, current_user: dict = Depends(get_current_user)):
    course = await db.courses.find_one({"id": course_id}, {"_id": 0})
    if not course:
        raise HTTPException(status_code=404, detail='Course not found')
    
    if current_user['role'] != 'admin' and course['instructor_id'] != current_user['user_id']:
        raise HTTPException(status_code=403, detail='Not authorized')
    
    await db.courses.update_one({"id": course_id}, {"$set": {"status": "published"}})
    return {"message": "Course published"}

@api_router.delete("/courses/{course_id}")
async def delete_course(course_id: str, current_user: dict = Depends(get_current_user)):
    course = await db.courses.find_one({"id": course_id}, {"_id": 0})
    if not course:
        raise HTTPException(status_code=404, detail='Course not found')
    
    if current_user['role'] != 'admin' and course['instructor_id'] != current_user['user_id']:
        raise HTTPException(status_code=403, detail='Not authorized')
    
    await db.courses.delete_one({"id": course_id})
    return {"message": "Course deleted"}

# Lesson routes
@api_router.get("/courses/{course_id}/lessons", response_model=List[Lesson])
async def get_lessons(course_id: str):
    lessons = await db.lessons.find({"course_id": course_id}, {"_id": 0}).sort("order", 1).to_list(1000)
    return lessons

@api_router.post("/courses/{course_id}/lessons", response_model=Lesson)
async def create_lesson(course_id: str, lesson_data: LessonCreate, current_user: dict = Depends(get_current_user)):
    course = await db.courses.find_one({"id": course_id}, {"_id": 0})
    if not course:
        raise HTTPException(status_code=404, detail='Course not found')
    
    if current_user['role'] != 'admin' and course['instructor_id'] != current_user['user_id']:
        raise HTTPException(status_code=403, detail='Not authorized')
    
    lesson = Lesson(**lesson_data.model_dump(), course_id=course_id)
    await db.lessons.insert_one(lesson.model_dump())
    return lesson

@api_router.put("/lessons/{lesson_id}", response_model=Lesson)
async def update_lesson(lesson_id: str, lesson_data: LessonCreate, current_user: dict = Depends(get_current_user)):
    lesson = await db.lessons.find_one({"id": lesson_id}, {"_id": 0})
    if not lesson:
        raise HTTPException(status_code=404, detail='Lesson not found')
    
    course = await db.courses.find_one({"id": lesson['course_id']}, {"_id": 0})
    if current_user['role'] != 'admin' and course['instructor_id'] != current_user['user_id']:
        raise HTTPException(status_code=403, detail='Not authorized')
    
    await db.lessons.update_one({"id": lesson_id}, {"$set": lesson_data.model_dump()})
    updated_lesson = await db.lessons.find_one({"id": lesson_id}, {"_id": 0})
    return Lesson(**updated_lesson)

@api_router.delete("/lessons/{lesson_id}")
async def delete_lesson(lesson_id: str, current_user: dict = Depends(get_current_user)):
    lesson = await db.lessons.find_one({"id": lesson_id}, {"_id": 0})
    if not lesson:
        raise HTTPException(status_code=404, detail='Lesson not found')
    
    course = await db.courses.find_one({"id": lesson['course_id']}, {"_id": 0})
    if current_user['role'] != 'admin' and course['instructor_id'] != current_user['user_id']:
        raise HTTPException(status_code=403, detail='Not authorized')
    
    await db.lessons.delete_one({"id": lesson_id})
    return {"message": "Lesson deleted"}

# Enrollment routes
@api_router.post("/enrollments", response_model=Enrollment)
async def enroll_course(course_id: str, current_user: dict = Depends(get_current_user)):
    existing = await db.enrollments.find_one({"user_id": current_user['user_id'], "course_id": course_id}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail='Already enrolled')
    
    enrollment = Enrollment(user_id=current_user['user_id'], course_id=course_id)
    doc = enrollment.model_dump()
    doc['enrolled_at'] = doc['enrolled_at'].isoformat()
    await db.enrollments.insert_one(doc)
    
    await db.courses.update_one({"id": course_id}, {"$inc": {"total_students": 1}})
    
    return enrollment

@api_router.get("/enrollments/my", response_model=List[Dict[str, Any]])
async def get_my_enrollments(current_user: dict = Depends(get_current_user)):
    enrollments = await db.enrollments.find({"user_id": current_user['user_id']}, {"_id": 0}).to_list(1000)
    
    result = []
    for enrollment in enrollments:
        course = await db.courses.find_one({"id": enrollment['course_id']}, {"_id": 0})
        if course:
            if isinstance(enrollment.get('enrolled_at'), str):
                enrollment['enrolled_at'] = datetime.fromisoformat(enrollment['enrolled_at'])
            if enrollment.get('completed_at') and isinstance(enrollment['completed_at'], str):
                enrollment['completed_at'] = datetime.fromisoformat(enrollment['completed_at'])
            if isinstance(course.get('created_at'), str):
                course['created_at'] = datetime.fromisoformat(course['created_at'])
            if isinstance(course.get('updated_at'), str):
                course['updated_at'] = datetime.fromisoformat(course['updated_at'])
            result.append({**enrollment, 'course': course})
    
    return result

@api_router.put("/enrollments/{enrollment_id}/progress")
async def update_progress(enrollment_id: str, lesson_id: str, current_user: dict = Depends(get_current_user)):
    enrollment = await db.enrollments.find_one({"id": enrollment_id, "user_id": current_user['user_id']}, {"_id": 0})
    if not enrollment:
        raise HTTPException(status_code=404, detail='Enrollment not found')
    
    existing_progress = await db.progress.find_one({"user_id": current_user['user_id'], "lesson_id": lesson_id}, {"_id": 0})
    if not existing_progress:
        progress = Progress(user_id=current_user['user_id'], lesson_id=lesson_id, watched=True)
        doc = progress.model_dump()
        doc['watched_at'] = doc['watched_at'].isoformat()
        await db.progress.insert_one(doc)
    
    total_lessons = await db.lessons.count_documents({"course_id": enrollment['course_id']})
    watched_lessons = await db.progress.count_documents({"user_id": current_user['user_id'], "watched": True})
    
    progress_percentage = (watched_lessons / total_lessons * 100) if total_lessons > 0 else 0
    completed = progress_percentage >= 100
    
    update_data = {"progress_percentage": progress_percentage, "completed": completed}
    if completed and not enrollment.get('completed'):
        update_data['completed_at'] = datetime.now(timezone.utc).isoformat()
    
    await db.enrollments.update_one({"id": enrollment_id}, {"$set": update_data})
    
    return {"message": "Progress updated", "progress_percentage": progress_percentage}

# Quiz routes
@api_router.get("/courses/{course_id}/quizzes", response_model=List[Quiz])
async def get_quizzes(course_id: str):
    quizzes = await db.quizzes.find({"course_id": course_id}, {"_id": 0}).to_list(1000)
    return quizzes

@api_router.post("/courses/{course_id}/quizzes", response_model=Quiz)
async def create_quiz(course_id: str, quiz_data: QuizCreate, current_user: dict = Depends(get_current_user)):
    course = await db.courses.find_one({"id": course_id}, {"_id": 0})
    if not course:
        raise HTTPException(status_code=404, detail='Course not found')
    
    if current_user['role'] != 'admin' and course['instructor_id'] != current_user['user_id']:
        raise HTTPException(status_code=403, detail='Not authorized')
    
    quiz = Quiz(**quiz_data.model_dump(), course_id=course_id)
    await db.quizzes.insert_one(quiz.model_dump())
    return quiz

@api_router.post("/quizzes/{quiz_id}/attempt", response_model=QuizAttempt)
async def submit_quiz(quiz_id: str, submission: QuizSubmit, current_user: dict = Depends(get_current_user)):
    quiz = await db.quizzes.find_one({"id": quiz_id}, {"_id": 0})
    if not quiz:
        raise HTTPException(status_code=404, detail='Quiz not found')
    
    correct_count = 0
    for answer in submission.answers:
        question = next((q for q in quiz['questions'] if q['question'] == answer['question']), None)
        if question and question.get('correct_answer') == answer.get('answer'):
            correct_count += 1
    
    score = (correct_count / len(quiz['questions']) * 100) if len(quiz['questions']) > 0 else 0
    
    attempt = QuizAttempt(
        user_id=current_user['user_id'],
        quiz_id=quiz_id,
        score=score,
        answers=submission.answers
    )
    
    doc = attempt.model_dump()
    doc['attempted_at'] = doc['attempted_at'].isoformat()
    await db.quiz_attempts.insert_one(doc)
    
    return attempt

@api_router.get("/quizzes/{quiz_id}/results", response_model=List[QuizAttempt])
async def get_quiz_results(quiz_id: str, current_user: dict = Depends(get_current_user)):
    attempts = await db.quiz_attempts.find({"user_id": current_user['user_id'], "quiz_id": quiz_id}, {"_id": 0}).to_list(1000)
    for attempt in attempts:
        if isinstance(attempt.get('attempted_at'), str):
            attempt['attempted_at'] = datetime.fromisoformat(attempt['attempted_at'])
    return attempts

# Review routes
@api_router.get("/courses/{course_id}/reviews", response_model=List[Review])
async def get_reviews(course_id: str):
    reviews = await db.reviews.find({"course_id": course_id}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    for review in reviews:
        if isinstance(review.get('created_at'), str):
            review['created_at'] = datetime.fromisoformat(review['created_at'])
    return reviews

@api_router.post("/courses/{course_id}/reviews", response_model=Review)
async def create_review(course_id: str, review_data: ReviewCreate, current_user: dict = Depends(get_current_user)):
    enrollment = await db.enrollments.find_one({"user_id": current_user['user_id'], "course_id": course_id}, {"_id": 0})
    if not enrollment:
        raise HTTPException(status_code=400, detail='Must be enrolled to review')
    
    existing = await db.reviews.find_one({"user_id": current_user['user_id'], "course_id": course_id}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail='Already reviewed')
    
    user = await db.users.find_one({"id": current_user['user_id']}, {"_id": 0})
    
    review = Review(
        user_id=current_user['user_id'],
        user_name=user['name'],
        course_id=course_id,
        rating=review_data.rating,
        comment=review_data.comment
    )
    
    doc = review.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.reviews.insert_one(doc)
    
    reviews = await db.reviews.find({"course_id": course_id}, {"_id": 0}).to_list(1000)
    avg_rating = sum(r['rating'] for r in reviews) / len(reviews) if reviews else 0
    await db.courses.update_one({"id": course_id}, {"$set": {"rating_avg": avg_rating, "total_reviews": len(reviews)}})
    
    return review

# Wishlist routes
@api_router.get("/wishlist", response_model=List[Dict[str, Any]])
async def get_wishlist(current_user: dict = Depends(get_current_user)):
    wishlist_items = await db.wishlists.find({"user_id": current_user['user_id']}, {"_id": 0}).to_list(1000)
    
    result = []
    for item in wishlist_items:
        course = await db.courses.find_one({"id": item['course_id']}, {"_id": 0})
        if course:
            if isinstance(item.get('added_at'), str):
                item['added_at'] = datetime.fromisoformat(item['added_at'])
            if isinstance(course.get('created_at'), str):
                course['created_at'] = datetime.fromisoformat(course['created_at'])
            if isinstance(course.get('updated_at'), str):
                course['updated_at'] = datetime.fromisoformat(course['updated_at'])
            result.append({**item, 'course': course})
    
    return result

@api_router.post("/wishlist", response_model=Wishlist)
async def add_to_wishlist(course_id: str, current_user: dict = Depends(get_current_user)):
    existing = await db.wishlists.find_one({"user_id": current_user['user_id'], "course_id": course_id}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail='Already in wishlist')
    
    wishlist = Wishlist(user_id=current_user['user_id'], course_id=course_id)
    doc = wishlist.model_dump()
    doc['added_at'] = doc['added_at'].isoformat()
    await db.wishlists.insert_one(doc)
    
    return wishlist

@api_router.delete("/wishlist/{wishlist_id}")
async def remove_from_wishlist(wishlist_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.wishlists.delete_one({"id": wishlist_id, "user_id": current_user['user_id']})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail='Wishlist item not found')
    return {"message": "Removed from wishlist"}

# Comment routes
@api_router.get("/courses/{course_id}/comments", response_model=List[Comment])
async def get_comments(course_id: str, lesson_id: Optional[str] = None):
    query = {"course_id": course_id}
    if lesson_id:
        query["lesson_id"] = lesson_id
    
    comments = await db.comments.find(query, {"_id": 0}).sort("created_at", -1).to_list(1000)
    for comment in comments:
        if isinstance(comment.get('created_at'), str):
            comment['created_at'] = datetime.fromisoformat(comment['created_at'])
    return comments

@api_router.post("/courses/{course_id}/comments", response_model=Comment)
async def create_comment(course_id: str, comment_data: CommentCreate, current_user: dict = Depends(get_current_user)):
    user = await db.users.find_one({"id": current_user['user_id']}, {"_id": 0})
    
    comment = Comment(
        user_id=current_user['user_id'],
        user_name=user['name'],
        course_id=course_id,
        lesson_id=comment_data.lesson_id,
        comment=comment_data.comment
    )
    
    doc = comment.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.comments.insert_one(doc)
    
    return comment

# Payment routes
@api_router.post("/payments/checkout")
async def create_checkout(checkout_req: CheckoutRequest, current_user: dict = Depends(get_current_user)):
    course = await db.courses.find_one({"id": checkout_req.course_id}, {"_id": 0})
    if not course:
        raise HTTPException(status_code=404, detail='Course not found')
    
    success_url = f"{checkout_req.origin_url}/payment-success?session_id={{CHECKOUT_SESSION_ID}}"
    cancel_url = f"{checkout_req.origin_url}/courses/{checkout_req.course_id}"
    
    stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=f"{checkout_req.origin_url}/api/webhook/stripe")
    
    checkout_request = CheckoutSessionRequest(
        amount=course['price'],
        currency="usd",
        success_url=success_url,
        cancel_url=cancel_url,
        metadata={
            "user_id": current_user['user_id'],
            "course_id": checkout_req.course_id,
            "course_title": course['title']
        }
    )
    
    session = await stripe_checkout.create_checkout_session(checkout_request)
    
    transaction = PaymentTransaction(
        session_id=session.session_id,
        user_id=current_user['user_id'],
        course_id=checkout_req.course_id,
        amount=course['price'],
        currency="usd",
        payment_status="pending",
        metadata=checkout_request.metadata
    )
    
    doc = transaction.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['updated_at'] = doc['updated_at'].isoformat()
    await db.payment_transactions.insert_one(doc)
    
    return {"url": session.url, "session_id": session.session_id}

@api_router.get("/payments/status/{session_id}")
async def get_payment_status(session_id: str, current_user: dict = Depends(get_current_user)):
    transaction = await db.payment_transactions.find_one({"session_id": session_id, "user_id": current_user['user_id']}, {"_id": 0})
    if not transaction:
        raise HTTPException(status_code=404, detail='Transaction not found')
    
    if transaction['payment_status'] != 'paid':
        stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url="")
        status = await stripe_checkout.get_checkout_status(session_id)
        
        if status.payment_status == 'paid' and transaction['payment_status'] != 'paid':
            await db.payment_transactions.update_one(
                {"session_id": session_id},
                {"$set": {"payment_status": "paid", "updated_at": datetime.now(timezone.utc).isoformat()}}
            )
            
            enrollment_exists = await db.enrollments.find_one({"user_id": current_user['user_id'], "course_id": transaction['course_id']}, {"_id": 0})
            if not enrollment_exists:
                enrollment = Enrollment(user_id=current_user['user_id'], course_id=transaction['course_id'])
                enroll_doc = enrollment.model_dump()
                enroll_doc['enrolled_at'] = enroll_doc['enrolled_at'].isoformat()
                await db.enrollments.insert_one(enroll_doc)
                await db.courses.update_one({"id": transaction['course_id']}, {"$inc": {"total_students": 1}})
            
            transaction['payment_status'] = 'paid'
    
    return transaction

@api_router.post("/webhook/stripe")
async def stripe_webhook(request: Request):
    body = await request.body()
    signature = request.headers.get("Stripe-Signature")
    
    stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url="")
    webhook_response = await stripe_checkout.handle_webhook(body, signature)
    
    if webhook_response.payment_status == 'paid':
        session_id = webhook_response.session_id
        transaction = await db.payment_transactions.find_one({"session_id": session_id}, {"_id": 0})
        
        if transaction and transaction['payment_status'] != 'paid':
            await db.payment_transactions.update_one(
                {"session_id": session_id},
                {"$set": {"payment_status": "paid", "updated_at": datetime.now(timezone.utc).isoformat()}}
            )
            
            enrollment_exists = await db.enrollments.find_one({"user_id": transaction['user_id'], "course_id": transaction['course_id']}, {"_id": 0})
            if not enrollment_exists:
                enrollment = Enrollment(user_id=transaction['user_id'], course_id=transaction['course_id'])
                enroll_doc = enrollment.model_dump()
                enroll_doc['enrolled_at'] = enroll_doc['enrolled_at'].isoformat()
                await db.enrollments.insert_one(enroll_doc)
                await db.courses.update_one({"id": transaction['course_id']}, {"$inc": {"total_students": 1}})
    
    return {"status": "success"}

# Certificate routes
@api_router.get("/certificates/my", response_model=List[Certificate])
async def get_my_certificates(current_user: dict = Depends(get_current_user)):
    certs = await db.certificates.find({"user_id": current_user['user_id']}, {"_id": 0}).to_list(1000)
    for cert in certs:
        if isinstance(cert.get('issued_at'), str):
            cert['issued_at'] = datetime.fromisoformat(cert['issued_at'])
    return certs

@api_router.post("/certificates/generate")
async def generate_certificate(course_id: str, current_user: dict = Depends(get_current_user)):
    enrollment = await db.enrollments.find_one({"user_id": current_user['user_id'], "course_id": course_id, "completed": True}, {"_id": 0})
    if not enrollment:
        raise HTTPException(status_code=400, detail='Course not completed')
    
    existing = await db.certificates.find_one({"user_id": current_user['user_id'], "course_id": course_id}, {"_id": 0})
    if existing:
        if isinstance(existing.get('issued_at'), str):
            existing['issued_at'] = datetime.fromisoformat(existing['issued_at'])
        return existing
    
    user = await db.users.find_one({"id": current_user['user_id']}, {"_id": 0})
    course = await db.courses.find_one({"id": course_id}, {"_id": 0})
    
    certificate = Certificate(
        user_id=current_user['user_id'],
        user_name=user['name'],
        course_id=course_id,
        course_title=course['title']
    )
    
    doc = certificate.model_dump()
    doc['issued_at'] = doc['issued_at'].isoformat()
    await db.certificates.insert_one(doc)
    
    return certificate

@api_router.get("/certificates/{certificate_id}/download")
async def download_certificate(certificate_id: str):
    cert = await db.certificates.find_one({"id": certificate_id}, {"_id": 0})
    if not cert:
        raise HTTPException(status_code=404, detail='Certificate not found')
    
    buffer = BytesIO()
    p = canvas.Canvas(buffer, pagesize=landscape(letter))
    
    width, height = landscape(letter)
    
    p.setFont("Helvetica-Bold", 36)
    p.drawCentredString(width / 2, height - 100, "Certificate of Completion")
    
    p.setFont("Helvetica", 20)
    p.drawCentredString(width / 2, height - 180, "This certifies that")
    
    p.setFont("Helvetica-Bold", 28)
    p.drawCentredString(width / 2, height - 240, cert['user_name'])
    
    p.setFont("Helvetica", 20)
    p.drawCentredString(width / 2, height - 300, "has successfully completed")
    
    p.setFont("Helvetica-Bold", 24)
    p.drawCentredString(width / 2, height - 360, cert['course_title'])
    
    issued_date = datetime.fromisoformat(cert['issued_at']) if isinstance(cert['issued_at'], str) else cert['issued_at']
    p.setFont("Helvetica", 16)
    p.drawCentredString(width / 2, height - 440, f"Issued on {issued_date.strftime('%B %d, %Y')}")
    
    p.setFont("Helvetica", 12)
    p.drawCentredString(width / 2, 80, f"Certificate ID: {cert['id']}")
    
    p.showPage()
    p.save()
    
    buffer.seek(0)
    return StreamingResponse(buffer, media_type="application/pdf", headers={"Content-Disposition": f"attachment; filename=certificate_{certificate_id}.pdf"})

# Categories
@api_router.get("/categories", response_model=List[Category])
async def get_categories():
    categories = await db.categories.find({}, {"_id": 0}).to_list(1000)
    return categories

@api_router.post("/categories", response_model=Category)
async def create_category(category: Category, current_user: dict = Depends(get_current_user)):
    if current_user['role'] != 'admin':
        raise HTTPException(status_code=403, detail='Not authorized')
    
    await db.categories.insert_one(category.model_dump())
    return category

# Admin routes
@api_router.get("/admin/analytics")
async def get_analytics(current_user: dict = Depends(get_current_user)):
    if current_user['role'] != 'admin':
        raise HTTPException(status_code=403, detail='Not authorized')
    
    total_users = await db.users.count_documents({})
    total_courses = await db.courses.count_documents({})
    total_enrollments = await db.enrollments.count_documents({})
    total_revenue = await db.payment_transactions.aggregate([
        {"$match": {"payment_status": "paid"}},
        {"$group": {"_id": None, "total": {"$sum": "$amount"}}}
    ]).to_list(1)
    
    revenue = total_revenue[0]['total'] if total_revenue else 0
    
    return {
        "total_users": total_users,
        "total_courses": total_courses,
        "total_enrollments": total_enrollments,
        "total_revenue": revenue
    }

@api_router.get("/admin/users", response_model=List[User])
async def get_all_users(current_user: dict = Depends(get_current_user)):
    if current_user['role'] != 'admin':
        raise HTTPException(status_code=403, detail='Not authorized')
    
    users = await db.users.find({}, {"_id": 0, "password_hash": 0}).to_list(1000)
    for user in users:
        if isinstance(user.get('created_at'), str):
            user['created_at'] = datetime.fromisoformat(user['created_at'])
    return users

@api_router.put("/admin/instructors/{instructor_id}/approve")
async def approve_instructor(instructor_id: str, current_user: dict = Depends(get_current_user)):
    if current_user['role'] != 'admin':
        raise HTTPException(status_code=403, detail='Not authorized')
    
    await db.users.update_one({"id": instructor_id, "role": "instructor"}, {"$set": {"instructor_approved": True}})
    return {"message": "Instructor approved"}

@api_router.get("/instructor/courses", response_model=List[Course])
async def get_instructor_courses(current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['instructor', 'admin']:
        raise HTTPException(status_code=403, detail='Not authorized')
    
    courses = await db.courses.find({"instructor_id": current_user['user_id']}, {"_id": 0}).to_list(1000)
    for course in courses:
        if isinstance(course.get('created_at'), str):
            course['created_at'] = datetime.fromisoformat(course['created_at'])
        if isinstance(course.get('updated_at'), str):
            course['updated_at'] = datetime.fromisoformat(course['updated_at'])
    return courses

@api_router.get("/instructor/students/{course_id}")
async def get_course_students(course_id: str, current_user: dict = Depends(get_current_user)):
    course = await db.courses.find_one({"id": course_id}, {"_id": 0})
    if not course:
        raise HTTPException(status_code=404, detail='Course not found')
    
    if current_user['role'] != 'admin' and course['instructor_id'] != current_user['user_id']:
        raise HTTPException(status_code=403, detail='Not authorized')
    
    enrollments = await db.enrollments.find({"course_id": course_id}, {"_id": 0}).to_list(1000)
    
    students = []
    for enrollment in enrollments:
        user = await db.users.find_one({"id": enrollment['user_id']}, {"_id": 0, "password_hash": 0})
        if user:
            if isinstance(enrollment.get('enrolled_at'), str):
                enrollment['enrolled_at'] = datetime.fromisoformat(enrollment['enrolled_at'])
            if enrollment.get('completed_at') and isinstance(enrollment['completed_at'], str):
                enrollment['completed_at'] = datetime.fromisoformat(enrollment['completed_at'])
            if isinstance(user.get('created_at'), str):
                user['created_at'] = datetime.fromisoformat(user['created_at'])
            students.append({**enrollment, 'student': user})
    
    return students

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
