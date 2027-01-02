from __future__ import annotations

from collections.abc import Generator
from uuid import UUID

from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.security import decode_access_token
from app.db.models import User
from app.db.session import SessionLocal

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login")


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
) -> User:
    payload = decode_access_token(token)
    try:
        user_id = UUID(str(payload["sub"]))
    except (KeyError, ValueError) as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Jeton invalide",
        ) from exc

    user = db.get(User, user_id)
    if not user or not user.is_active:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Utilisateur inactif")

    # 1 session PC + 1 session mobile simultanées (anti-partage : un 2e navigateur sur le même type d'appareil déconnecte le 1er)
    if user.role != "super_admin":
        sid = payload.get("sid")
        if isinstance(sid, str) and sid.startswith("m:"):
            if user.active_mobile_session_id and sid != user.active_mobile_session_id:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Votre session mobile a été remplacée par une connexion sur un autre téléphone.",
                )
        elif user.active_session_id and sid != user.active_session_id:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Votre session PC a été remplacée par une connexion sur un autre navigateur.",
            )
    return user


def get_tenant_db(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Generator[Session, None, None]:
    """Isole la transaction courante par tenant via PostgreSQL RLS."""
    db.execute(
        text("SELECT set_config('app.current_tenant_id', :tid, true)"),
        {"tid": str(current_user.tenant_id)},
    )
    try:
        yield db
        db.commit()
    except Exception:
        db.rollback()
        raise
