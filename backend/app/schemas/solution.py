from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class SolutionStepTemplateResponse(BaseModel):
    id: str
    order: int
    title: str
    offset_days: int

    model_config = ConfigDict(from_attributes=True)


class SolutionTemplateResponse(BaseModel):
    id: str
    risk_category: str
    business_sphere: Optional[str] = None
    title: str
    description: Optional[str] = None
    duration_days: int
    steps: list[SolutionStepTemplateResponse] = []

    model_config = ConfigDict(from_attributes=True)


class RiskSolutionStepResponse(BaseModel):
    id: str
    order: int
    title: str
    due_date: date
    completed_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


class RiskSolutionResponse(BaseModel):
    id: str
    risk_id: str
    risk_title: Optional[str] = None
    template_id: Optional[str] = None
    title: str
    start_date: date
    end_date: date
    status: str
    completed_at: Optional[datetime] = None
    steps: list[RiskSolutionStepResponse] = []

    model_config = ConfigDict(from_attributes=True)


class CreateSolutionRequest(BaseModel):
    template_id: str
    start_date: Optional[date] = None


class UpdateSolutionRequest(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=255)
    start_date: Optional[date] = None
    end_date: Optional[date] = None


class UpdateStepRequest(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=255)
    due_date: Optional[date] = None
    completed: Optional[bool] = None