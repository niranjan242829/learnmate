from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .database import engine, Base
from .api.endpoints import router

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

app.include_router(router, prefix="/api")

@app.get("/health")
def health_check():
    return {"status": "ok", "product": "LearnMate AI", "version": "1.0.0"}
