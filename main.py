from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.config import settings
from app.database import Base, engine, get_db
from app.routers import ai_routes, analytics, auth
from app.schemas import HealthResponse


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Ensure database tables exist on startup."""
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title="IntelliServe AI API",
    description=(
        "Backend API foundation for IntelliServe AI — customer service automation, "
        "sentiment analysis, fraud detection, document intelligence, and BI analytics."
    ),
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health", response_model=HealthResponse, tags=["Health"])
def health_check(db: Session = Depends(get_db)) -> HealthResponse:
    """Verify service availability and database connectivity."""
    db_status = "connected"
    try:
        db.execute(text("SELECT 1"))
    except Exception:
        db_status = "disconnected"

    return HealthResponse(
        status="ok" if db_status == "connected" else "degraded",
        service="IntelliServe AI Backend",
        version="0.1.0",
        database=db_status,
    )


app.include_router(auth.router)
app.include_router(ai_routes.router)
app.include_router(analytics.router)
