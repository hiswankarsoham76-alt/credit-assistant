from pydantic import BaseModel, EmailStr, Field, model_validator


class RegisterIn(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    email: EmailStr
    password: str = Field(min_length=8, max_length=72)


class LoginIn(BaseModel):
    email: EmailStr
    password: str = Field(max_length=72)


class UserOut(BaseModel):
    id: int
    name: str
    email: EmailStr

    model_config = {"from_attributes": True}


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class FinancialsIn(BaseModel):
    credit_score: int = Field(ge=300, le=900)
    monthly_income: float = Field(gt=0)
    monthly_expenses: float = Field(ge=0)
    monthly_emi: float = Field(ge=0)
    credit_limit: float = Field(ge=0)
    credit_used: float = Field(ge=0)
    missed_payments: int = Field(default=0, ge=0, le=60)

    @model_validator(mode="after")
    def check_credit(self):
        if self.credit_used > self.credit_limit:
            raise ValueError("Credit used cannot be more than your total credit limit")
        return self
