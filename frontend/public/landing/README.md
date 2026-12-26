# Médias de la page d'accueil — NutriRum by ADICALES

Déposez vos vrais fichiers médias dans ce dossier (**sans modifier le code**) : ils remplaceront automatiquement le fallback visuel (dégradé vert ADICALES + icônes) dès le prochain rechargement / déploiement.

| Fichier | Usage | Format recommandé | Dimensions | Poids max conseillé |
| :--- | :--- | :--- | :--- | :--- |
| `hero-adicales.mp4` | Vidéo courte en boucle (sans son) en arrière-plan du Hero | MP4 (H.264, `yuv420p`, sans piste audio) | `1280×720` ou `1920×1080` (16:9), 8–15 s | **≤ 3 – 5 Mo** |
| `slide-1.jpg` | Carrousel — SARL ADICALES (Prémix & formulation) | JPG (ou WebP renommé) | `1600×900` (16:9) | **≤ 250 Ko** |
| `slide-2.jpg` | Carrousel — Optimisation Laitière | JPG | `1600×900` (16:9) | **≤ 250 Ko** |
| `slide-3.jpg` | Carrousel — Engraissement Bovin & Ovin | JPG | `1600×900` (16:9) | **≤ 250 Ko** |
| `slide-4.jpg` | Carrousel — Accompagnement Technique | JPG | `1600×900` (16:9) | **≤ 250 Ko** |

> **Astuce performance mobile :** supprimez la piste audio du MP4 pour réduire sa taille (`ffmpeg -i input.mp4 -an -vcodec libx264 -crf 28 -movflags +faststart hero-adicales.mp4`).
