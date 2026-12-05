from typing import Optional
from pydantic import BaseModel, Field


class MatrixItemResponse(BaseModel):
    id: str
    text: str
    category: str
    original_category: str
    question_id: str = ""
    order: int = 0


class MatrixGroupResponse(BaseModel):
    swot: list[MatrixItemResponse]
    pest: list[MatrixItemResponse]
    analysis_id: Optional[str] = None


class MatrixItemCreate(BaseModel):
    category: str = Field(..., min_length=1, max_length=50)
    text: str = Field(..., min_length=1, max_length=2000)


class MatrixItemUpdate(BaseModel):
    text: Optional[str] = Field(None, min_length=1, max_length=2000)
    display_category: Optional[str] = None