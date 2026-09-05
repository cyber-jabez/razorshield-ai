from pydantic_settings import BaseSettings
from typing import Optional
import os

class Settings(BaseSettings):
    PROJECT_NAME: str = "RazorShield AI"
    VERSION: str = "1.2.0"
    API_PREFIX: str = "/api"
    DEBUG: bool = True
    
    # Database
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./razorshield.db")
    
    # ML Model
    MODEL_PATH: str = os.getenv("MODEL_PATH", "ml/models/fraud_detector_xgb.joblib")
    METADATA_PATH: str = os.getenv("METADATA_PATH", "ml/artifacts/model_metadata.json")
    
    # AI LLM Provider Configuration
    LLM_PROVIDER: str = os.getenv("LLM_PROVIDER", "mock") # "mock", "openai", "anthropic", "gemini"
    LLM_API_KEY: Optional[str] = os.getenv("LLM_API_KEY", None)
    LLM_MODEL_NAME: str = os.getenv("LLM_MODEL_NAME", "gpt-4o-mini")
    
    # CORS
    CORS_ORIGINS: list[str] = ["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:3000", "*"]

    class Config:
        env_file = ".env"
        extra = "ignore"

settings = Settings()
