
from datetime import date
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, Field, ConfigDict


class MilestoneCreate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    title: str = Field(min_length=1, max_length=200)
    description: str = Field(default="", max_length=5000)
    due_date: date | None = None


class ProposalCreate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    client_name: str = Field(min_length=1, max_length=200)
    client_email: str | None = Field(default=None, max_length=254)
    client_company: str | None = Field(default=None, max_length=200)

    title: str = Field(min_length=1, max_length=200)
    description: str = Field(default="", max_length=10000)
    scope: str = Field(default="", max_length=20000)

    budget: Decimal = Field(
        default=Decimal("0"),
        ge=0,
        max_digits=12,
        decimal_places=2
    )

    currency: str = Field(default="USD", pattern=r"^[A-Z]{3}$")
    duration: str = Field(default="", max_length=100)

    milestones: list[MilestoneCreate] = Field(
        default_factory=list,
        max_length=50
    )


class ProposalUpdate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    title: str | None = Field(
        default=None,
        min_length=1,
        max_length=200
    )

    description: str | None = Field(default=None, max_length=10000)
    scope: str | None = Field(default=None, max_length=20000)

    budget: Decimal | None = Field(
        default=None,
        ge=0,
        max_digits=12,
        decimal_places=2
    )

    currency: str | None = Field(
        default=None,
        pattern=r"^[A-Z]{3}$"
    )

    duration: str | None = Field(default=None, max_length=100)


class MilestoneUpdate(BaseModel):
    status: Literal["pending", "in_progress", "completed"]


class ClientDecision(BaseModel):
    decision: Literal["approved", "rejected"]
    feedback: str = Field(default="", max_length=5000)
