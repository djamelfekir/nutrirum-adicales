# Déploiement Production — `www.nutrirum.adicales.com`

Guide complet pour mettre en ligne **NutriRum by ADICALES** avec :
- **HTTPS automatique** (Let's Encrypt via Caddy)
- **Comptes utilisateurs réels** (inscription / connexion JWT + PostgreSQL multi-tenant RLS)
- **Activation 1 clic & Essai 7 jours** avec **email SMTP automatique**
- **Installation Android PWA** (+ option fichier `.apk` / Play Store)

---

## Étape 1 : Configurer les DNS chez le registraire de `adicales.com`

Ajoutez 3 enregistrements **`A`** pointant vers l'adresse IP publique de votre VPS Linux :

| Type | Nom / Hôte | Valeur |
| :--- | :--- | :--- |
| `A` | `nutrirum` | `IP_DE_VOTRE_VPS` |
| `A` | `www.nutrirum` | `IP_DE_VOTRE_VPS` |
| `A` | `api.nutrirum` | `IP_DE_VOTRE_VPS` |

*(Attendez quelques minutes que la propagation DNS soit active.)*

---

## Étape 2 : Préparer le serveur VPS (Ubuntu 22/24, 2 vCPU / 4 Go RAM)

Connectez-vous en SSH à votre VPS et installez Docker :
```bash
curl -fsSL https://get.docker.com | sh
```

Envoyez le dossier `nutrirum-dz` sur le serveur (via `git clone`, `scp`, ou SFTP), puis :
```bash
cd nutrirum-dz
cp .env.prod.example .env.prod
nano .env.prod
```

Remplissez impérativement dans `.env.prod` :
- `POSTGRES_PASSWORD` (mot de passe fort)
- `JWT_SECRET_KEY` (générez avec `openssl rand -hex 32`)
- `SUPER_ADMIN_EMAIL` (votre email développeur)
- `SUPER_ADMIN_PASSWORD` (votre mot de passe développeur)
- `SMTP_HOST`, `SMTP_USER`, `SMTP_PASSWORD` (ex. Gmail Mot de passe d'application, Brevo, Zoho, ou `mail.adicales.com`)

---

## Étape 3 : Lancer l'application en 1 commande

```bash
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build
```

Importez ensuite le catalogue global INRA/FEDNA **et** créez automatiquement votre compte `super_admin` :
```bash
docker compose -f docker-compose.prod.yml --env-file .env.prod exec backend python -m seeds.seed_db
```

Vérifications rapides :
- Frontend : **`https://www.nutrirum.adicales.com`** (écran de connexion/inscription réel, **sans barre démo**)
- Backend healthcheck : **`https://api.nutrirum.adicales.com/health`** → `{"status":"ok","currency":"DZD"}`

---

## Étape 4 : Tester le parcours complet (Client + Admin + Android)

1. **Test Client :** ouvrez **`https://www.nutrirum.adicales.com`** → onglet **« Créer un compte »** avec un email client de test. Il démarre automatiquement en **`Gratuit`** (6 ingrédients essentiels, `Admin` caché, lots ≤ 10 têtes, filigrane **`TEST`** sur le PDF).
2. **Test Développeur (`super_admin`) :** connectez-vous avec `SUPER_ADMIN_EMAIL` / `SUPER_ADMIN_PASSWORD` → ouvrez **`Admin / Dev`** → vous voyez le compte client inscrit → cliquez **`Essai 7 j`** ou **`+1 an PRO`**. Le client reçoit l'email de confirmation SMTP automatique et son accès est débloqué !
3. **Test Android (PWA) :** ouvrez **`https://www.nutrirum.adicales.com`** dans **Chrome sur Android** → appuyez sur **« Installer »** (icône Adicales sur l'écran d'accueil, plein écran, cache hors ligne).
4. **Option fichier `.apk` téléchargeable / Google Play (TWA) :**
   ```bash
   npx @bubblewrap/cli init --manifest https://www.nutrirum.adicales.com/manifest.json
   npx @bubblewrap/cli build
   ```
   Cela génère `app-release-signed.apk` (à partager en téléchargement direct sur votre site) et `.aab` (pour publication sur Google Play).
