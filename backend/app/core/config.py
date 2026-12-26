from __future__ import annotations

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    APP_NAME: str = "NutriRum by ADICALES API"
    DATABASE_URL: str = "postgresql+psycopg://nutrirum:nutrirum_secret_change_me@localhost:5432/nutrirum"
    JWT_SECRET_KEY: str = "change-this-secret-in-production-min-32-chars"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24h pour confort terrain
    CORS_ORIGINS: str = "http://localhost:3000"
    DEFAULT_CURRENCY: str = "DZD"
    SMTP_HOST: str = ""
    SMTP_PORT: int = 587
    SMTP_USER: str = ""
    SMTP_PASSWORD: str = ""
    SMTP_FROM: str = "NutriRum by ADICALES <no-reply@adicales.com>"
    SMTP_USE_TLS: bool = True
    APP_PUBLIC_URL: str = "http://localhost:3000"

    # Paiement International EUR (PayPal Orders v2 — IP hors Algérie)
    PAYPAL_CLIENT_ID: str = ""
    PAYPAL_CLIENT_SECRET: str = ""
    PAYPAL_WEBHOOK_ID: str = ""
    PAYPAL_MODE: str = "sandbox"  # "sandbox" | "live"

    # Géolocalisation IP (CF-IPCountry > GeoLite2 > ipwho.is en cache 24h)
    GEOIP_DB_PATH: str = ""
    GEOIP_HTTP_FALLBACK: bool = True

    @property
    def cors_origins_list(self) -> list[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]


settings = Settings()
