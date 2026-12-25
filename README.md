# NutriRum DZ — SaaS PWA de Formulation de Rations Ruminants (INRA / DZD)

Application **web et mobile-responsive (PWA installable sur Android)** — **Calcul et optimisation de rations ruminants**.

---

## Architecture du projet

```text
nutrirum-dz/
├── docker-compose.yml         # Déploiement complet PostgreSQL 16 + FastAPI + Next.js
├── .env.example
├── backend/
│   ├── Dockerfile             # Inclut coinor-cbc (PuLP) et WeasyPrint (PDF)
│   ├── requirements.txt
│   ├── db/schema.sql          # Schéma PostgreSQL multi-tenant + Row-Level Security (RLS)
│   ├── seeds/
│   │   ├── inra_catalog.json  # 16 matières premières INRA pré-remplies (prix DZD)
│   │   └── seed_db.py         # Script d'importation catalogue global
│   ├── app/
│   │   ├── main.py            # FastAPI + CORS + /health
│   │   ├── core/              # Config, JWT/bcrypt, session RLS set_config()
│   │   ├── db/                # SQLAlchemy 2.0 ORM (devise DZD)
│   │   ├── schemas/           # Pydantic v2 (MAJ prix DA/kg, DA/quintal, DA/tonne)
│   │   ├── api/v1/endpoints/  # auth, farms, animal-groups, ingredients, rations, reports
│   │   └── services/
│   │       ├── nutrition/engine.py  # Calcul besoins INRA + simulateur + solveur PuLP
│   │       └── pdf/                 # Générateur PDF terrain WeasyPrint (Jinja2 HTML)
│   └── tests/test_nutrition_engine.py
└── frontend/
    ├── public/
    │   ├── manifest.json      # Manifest PWA Android (standalone, thème vert)
    │   ├── sw.js              # Service Worker (mode hors ligne terrain)
    │   └── icons/             # Icônes PNG 192x192 et 512x512
    └── src/
        ├── app/               # Next.js 15 App Router + CSS @media print A4
        ├── components/        # RationWorkspace, CoverageGauge, AlertBanner, RationReportView
        └── lib/               # Moteur local hors ligne, types, formatage DZD/DA, client API
```

---

## 1. Lancer en local immédiatement (sans Docker)

### Frontend PWA (utilisable tout de suite en mode terrain hors ligne)
```bash
cd frontend
npm install
npm run dev
```
Ouvrez **http://localhost:3000** : vous disposez immédiatement de :
- Simulation manuelle en **kg bruts** ↔ conversion automatique en **kg MS**.
- Jauges de couverture INRA en temps réel + alertes acidose / fibre / PDIN-PDIE / Ca-P / CI.
- Mode optimisation moindre coût en **DZD**.
- Base d'ingrédients INRA + duplication + ajout personnalisé + MAJ des prix en masse (**DA/kg, DA/quintal, DA/tonne**).
- Export **PDF 1 clic** (fiche terrain A4 avec coût/tête, coût du lot et DA/litre de lait).

### Tests unitaires du moteur Python
```bash
cd backend
python -m unittest discover -s tests -v
```
*(Pour activer également le test du solveur linéaire exact CBC : `pip install pulp` puis relancez.)*

---

## 2. Déploiement production sur votre site web (Docker Compose)

1. Copiez le projet sur un VPS Linux (Debian/Ubuntu avec Docker + Docker Compose).
2. Configurez `.env` :
   ```bash
   cp .env.example .env
   # Modifiez POSTGRES_PASSWORD, JWT_SECRET_KEY, CORS_ORIGINS et NEXT_PUBLIC_API_URL
   ```
3. Démarrez la stack :
   ```bash
   docker compose up -d --build
   docker compose exec backend python -m seeds.seed_db
   ```
4. Branchez un sous-domaine de votre site (ex. **`ration.votresite.dz`**) via **Nginx / Caddy / Cloudflare** avec HTTPS (obligatoire pour l'installation PWA Android) :
   - `ration.votresite.dz` → `http://127.0.0.1:3000`
   - `api.ration.votresite.dz` → `http://127.0.0.1:8000`

---

## 3. Utiliser sur Android (et option Google Play Store)

- **Immédiat (PWA)** : ouvrez `https://ration.votresite.dz` dans Chrome sur Android → appuyez sur **« Installer »** (bannière automatique intégrée) : icône sur l'écran d'accueil, mode plein écran, cache hors ligne pour les zones rurales.
- **Option Play Store (APK / AAB)** : une fois en ligne en HTTPS, générez l'application Android avec **Bubblewrap (TWA)** sans réécrire une ligne de code :
  ```bash
  npx @bubblewrap/cli init --manifest https://ration.votresite.dz/manifest.json
  npx @bubblewrap/cli build
  ```
