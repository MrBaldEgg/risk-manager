from fastapi import APIRouter
from app.api.v1.endpoints import auth, projects, risks, questionnaire
from app.api.v1.endpoints import reports
from app.api.v1.endpoints import matrix


api_router = APIRouter()

api_router.include_router(auth.router)
api_router.include_router(projects.router)

api_router.include_router(
    risks.router,
    prefix="/projects",
    tags=["risks"],
)

api_router.include_router(questionnaire.router)

api_router.include_router(
    reports.router,
    prefix="/projects",
    tags=["reports"],
)

api_router.include_router(
    matrix.router,
    prefix="/projects",
    tags=["matrix"],
)