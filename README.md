# Weihnachtsgruß 2026

Eine digitale Weihnachtskarte. Die persönlichen Botschaften sind verschlüsselt und lassen sich nur mit dem jeweiligen persönlichen Link öffnen. Ohne Link erscheint eine allgemeine Version.

Texte ändern: die private `people.json` bearbeiten (liegt nicht im Repo) und dann

```bash
node tools/encrypt.mjs people.json tokens.json
```

ausführen. Vorhandene Link-Codes aus `tokens.json` bleiben dabei erhalten.
