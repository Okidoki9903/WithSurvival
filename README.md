# WithSurvival — Le Grand Gel

Jeu 3D arcade, portrait mobile et bureau. L’hiver est tombé en une nuit sur l’avant-poste Nord-7. On ne commande que la marche : tout le reste — couper, miner, vendre, bâtir, tirer — se déclenche en s’approchant.

Glisse n’importe où (joystick flottant) ou utilise ZQSD / WASD / flèches.

## Boucle

- **Sapins** : la hache frappe seule. Les bûches s’empilent sur le dos, et la pile tangue.
- **Comptoir** : le bois et l’or portés deviennent des liasses vertes.
- **Réserve** : dépose du bois ou de l’or quand une dalle en demande.
- **Dalles au sol** : reste dessus, les ressources partent en flux jusqu’à l’ouverture du terrain, du feu, des murs, du wagonnet, des balistes et des scies.
- **Bêtes** : loups blancs, ours, puis l’alpha du Gel. L’arc tire seul. La viande nourrit le camp.
- **Palissade puis brique** : les murs ont des points de vie. Une brèche laisse une dalle de réparation.
- **Balistes de feu** : elles suivent les bêtes et tirent des traits enflammés.
- **Scies tournantes** : monte sur la barre et tourne autour pour lancer les lames. Deux pièges couvrent la porte nord.
- **Wagonnet** : une fois la voie posée, l’or remonte tout seul.

## Histoire

Cinq chapitres, en français, sans jamais couper le jeu. Bulles des rescapés, bandeau radio, et le **Carnet de survie**.

| Chapitre | Titre |
|---|---|
| I | La Dernière Braise |
| II | Les Crocs du Blizzard |
| III | La Piste du Chariot |
| IV | L'Acier et la Fureur |
| V | Le Cœur du Gel |

Après l’alpha, la fureur retombe, pas le froid : la partie continue en survie sans fin.

Les manteaux bleus (Léna, Pavel, Ivo, Hanna) grelottent, puis se réchauffent, parlent et s’occupent du feu. Le convoi météo, la tour radio et le monolithe de glace apparaissent sur le terrain au fil des dalles.

## Technique

Three.js r170 est embarqué dans `web/vendor`. Pas de bundler : `web/` est servi tel quel et publié sur GitHub Pages.

```
web/
  index.html, style.css
  src/main.js     rendu, neige, boucle
  src/game.js     simulation, vagues, dalles, défenses
  src/models.js   meshes procéduraux
  src/camera.js   caméra isométrique
  src/input.js    joystick et clavier
  src/hud.js      compteurs, bandeau, carnet
  src/story.js    chapitres en français
  src/fx.js       particules et objets volants
  src/audio.js    sons synthétisés, bouton muet
```

Paramètres d’URL : `?q=low|medium|high`, `?fresh` (ignore la sauvegarde), `?autostart`.

```sh
npm run serve          # http://localhost:8765
npm ci && npx playwright install chromium
npm test               # boucle de jeu + accès des dalles + scie sur une meute
```

La partie est sauvegardée dans le navigateur. Le menu pause permet de recommencer.
