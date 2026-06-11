"""
Application configuration
"""

from pydantic_settings import BaseSettings
import os
from typing import List


class Settings(BaseSettings):
    """Application settings from environment variables"""
    
    # FastAPI
    app_name: str = "GatiSutra Traffic AI"
    app_version: str = "1.0.0"
    debug: bool = os.getenv("DEBUG", "False").lower() == "true"
    
    # CORS
    frontend_url: str = os.getenv("FRONTEND_URL", "http://localhost:5173")
    cors_origins: List[str] = [
        "http://localhost:5173",
        "http://localhost:8080",
        "http://localhost:3000",
        "http://127.0.0.1:5173",
        os.getenv("FRONTEND_URL", "http://localhost:5173"),
        os.getenv("FRONTEND_URL_8080", "http://localhost:8080")
    ]
    cors_allow_credentials: bool = True
    cors_allow_methods: List[str] = ["GET", "POST", "OPTIONS"]
    cors_allow_headers: List[str] = ["*"]
    
    # File upload
    upload_dir: str = "uploads"
    max_file_size_mb: int = int(os.getenv("MAX_FILE_SIZE_MB", 50))
    allowed_image_types: List[str] = ["image/jpeg", "image/png", "image/webp"]
    
    # Frame processing
    frame_timeout_seconds: float = float(os.getenv("FRAME_TIMEOUT_SECONDS", 30))
    max_frame_size_mb: int = int(os.getenv("MAX_FRAME_SIZE_MB", 10))
    
    # WebSocket
    ws_max_connections: int = int(os.getenv("WS_MAX_CONNECTIONS", 100))
    ws_heartbeat_interval: float = float(os.getenv("WS_HEARTBEAT_INTERVAL", 30))
    
    # Rate limiting
    rate_limit_requests: int = int(os.getenv("RATE_LIMIT_REQUESTS", 100))
    rate_limit_window_seconds: int = int(os.getenv("RATE_LIMIT_WINDOW_SECONDS", 60))
    
    # Logging
    log_level: str = os.getenv("LOG_LEVEL", "INFO")
    
    class Config:
        case_sensitive = False


settings = Settings()
