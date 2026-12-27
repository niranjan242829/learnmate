from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .database import engine, Base
from .services.pappu import router as pappu_router
from .api.endpoints import router
from .services.gemini_lesson import router as gemini_router
from .avatar_studio.router import router as avatar_router

# Initialize database tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="LearnMate AI Backend",
    description="Educational API with hybrid AI evaluation and original learning content for kids",
    version="1.0.0"
)

# Enable CORS for local Vite dev server
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(pappu_router, prefix="/api")
app.include_router(router, prefix="/api")
app.include_router(gemini_router, prefix="/api")
app.include_router(avatar_router, prefix="/api")

@app.get("/health")
def health_check():
    return {"status": "ok", "product": "LearnMate AI", "version": "1.0.0"}
