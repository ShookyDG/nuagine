# Nuagine

Jeu de commerce et de construction pour 2 à 6 joueurs, humains ou gérés par l'ordinateur, sur un archipel d'îles volantes. On lance les dés, on récolte, on échange et on bâtit : le premier à 10 points gagne (8 ou 13 au choix).

- **TV + téléphones** : l'archipel s'affiche sur le grand écran, chacun garde sa main secrète sur son téléphone.
- **Un seul écran** : chacun joue à son tour sur le même appareil. La partie est gardée dans le navigateur.
- **Quatre cartes** : la Grande Nuée, l'Œil du Cyclone, les Îles Prisme et le Long Ruban. À 5 ou 6 joueurs, l'archipel passe de 19 à 30 îles.

## Mettre en ligne

1. **GitHub** : crée un dépôt `nuagine` et mets-y le contenu de ce dossier (sans `node_modules`).
2. **Cloudflare** : dans « Workers & Pages », crée une application et importe le dépôt.
3. Garde le nom `nuagine` (identique à `name` dans `wrangler.jsonc`), laisse la commande de build vide, vérifie que la commande de déploiement est `npx wrangler deploy`, puis valide.

## Tester sur son ordinateur

Il faut Node.js 22 ou plus récent : `npm install`, puis `npm run dev`, et ouvre http://localhost:8787. `npm test` vérifie les cartes et les règles, puis fait jouer des robots.

## Où modifier quoi

| Fichier | Contenu |
| --- | --- |
| `public/jeu.js` | Les règles, les coûts (`COUTS`), les inventions et les robots |
| `public/carte.js` | La forme des archipels, les numéros et les comptoirs |
| `public/dessin.js` | Le dessin des îles, bâtiments et icônes |
| `public/effets.js` | Le ciel animé et les effets |
| `public/son.js`, `public/musique.mp3` | Les bruitages et la musique (remplaçable par un fichier du même nom) |
| `public/table.js`, `public/ecran.html` | Le grand écran |
| `public/commande.js`, `public/jouer.html` | Le téléphone |
| `public/local.html` | Le mode un seul écran |
| `public/lecon.js`, `public/tuto.html` | Le tutoriel : les étapes et leurs textes |
| `public/tuto.js` | Le moteur du tutoriel |
| `public/eveil.js` | Empêche l'écran de s'éteindre |
| `src/index.js` | Le serveur |

Si tu changes la structure d'une partie sauvegardée, augmente `VERSION` dans `public/jeu.js`.

Crédits : musique « March of Empires » par NewPhilodendron68 ; polices Sansita Swashed et Alegreya Sans (SIL Open Font License) ; QR code par `qrcode-generator` de Kazuhiko Arase (licence MIT).
