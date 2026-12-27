<p align="center">
  <img src="desktop/resources/icon.png" alt="Logo de Tily" width="88">
</p>

<h1 align="center">Tily</h1>

<p align="center">
  Le terminal macOS qui range le travail en <strong>workspaces</strong>, <strong>onglets</strong> et <strong>panes</strong>.
</p>

<p align="center">
  <a href="https://github.com/IKLSI/Tily/releases/latest"><img src="https://img.shields.io/github/v/release/IKLSI/Tily?label=version&color=6a96d4" alt="Dernière version"></a>
  <a href="https://github.com/IKLSI/Tily/actions/workflows/macos.yml"><img src="https://img.shields.io/github/actions/workflow/status/IKLSI/Tily/macos.yml?branch=main&label=CI" alt="État de la CI"></a>
  <img src="https://img.shields.io/badge/macOS%2014%2B-arm64%20%7C%20x64-lightgrey" alt="Plateforme : macOS 14 ou plus récent, Apple Silicon et Intel">
  <a href="LICENSE"><img src="https://img.shields.io/github/license/IKLSI/Tily?label=licence" alt="Licence : GPL-3.0"></a>
</p>

<p align="center">
  <a href="https://github.com/IKLSI/Tily/releases/latest">Télécharger</a> ·
  <a href="docs/specification.md">Spécification</a> ·
  <a href="docs/architecture/backend.md">Architecture</a>
</p>

<br>

<p align="center">
  <img src="docs/images/overview.png" alt="Tily avec plusieurs workspaces et un onglet découpé en trois terminaux" width="92%">
</p>

<br>

## Présentation

Un workspace par projet, des onglets dans chaque workspace, des panes que l’on découpe à volonté dans chaque onglet. Passer de l’un à l’autre n’arrête aucun processus, et la session revient telle quelle à la réouverture.

Autour du terminal, Tily garde sous la main ce qu’on ouvre d’ordinaire dans d’autres fenêtres : l’explorateur de fichiers, Git, les agents de code et le navigateur de l’application en cours de développement.

## Fonctionnalités

**Terminaux.** zsh avec votre profil (bash disponible), liens et chemins de fichiers cliquables, glisser-déposer depuis le Finder. Un onglet passe d’un workspace à l’autre sans que ses processus s’interrompent.

**Clavier.** Chaque action est accessible depuis la palette (`Ctrl + P`) ou après la touche Leader (`Cmd + K`) : on n’a pas besoin de la souris.

**Projets et worktrees.** Le sélecteur ouvre n’importe quel dossier de projet. Créer un worktree prépare aussi son environnement : ports libres, `pnpm install` et base de données répliquée. La suppression se fait aussi depuis Tily.

**Fichiers et Git.** L’explorateur marque l’état Git de chaque fichier et ouvre un aperçu modifiable pour le Markdown, le HTML et le texte. La vue Git va du graphe au commit, au push, au rebase, au stash et à la résolution des conflits, avec annulation des opérations.

**Claude Code et Codex CLI.** Tily suit chaque agent (au travail, en attente, terminé) et vous prévient quand l’un d’eux attend une réponse. Son serveur MCP laisse Claude Code lire les terminaux et piloter Tily.

**Navigateur intégré.** L’application en développement s’ouvre dans un pane, avec ses DevTools et une vue mobile.

**Et aussi.** Une note par workspace, une alerte quand une commande longue se termine, et des mises à jour installées d’elles-mêmes à la fermeture de Tily.

## Aperçu

<p align="center">
  <img src="docs/images/git.png" alt="Vue Git : graphe, branches, tags et modifications" width="92%">
</p>
<p align="center"><sub>Vue Git : branches, tags, graphe des commits et modifications en cours.</sub></p>

<p align="center">
  <img src="docs/images/files.png" alt="Explorateur de fichiers à côté d’un terminal" width="92%">
</p>
<p align="center"><sub>Explorateur de fichiers ouvert à côté du terminal.</sub></p>

<p align="center">
  <img src="docs/images/palette.png" alt="Palette de commandes" width="92%">
</p>
<p align="center"><sub>Palette de commandes : une recherche unique pour les actions, les workspaces, les onglets et les panes.</sub></p>

## Installation

1. Télécharger la [dernière version](https://github.com/IKLSI/Tily/releases/latest) : `Tily-x.y.z-arm64.dmg` pour une puce Apple, `Tily-x.y.z-x64.dmg` pour un Mac Intel.
2. Glisser Tily dans Applications.
3. Retirer la quarantaine avant le premier lancement :

   ```bash
   xattr -cr /Applications/Tily.app
   ```

Tily n’est pas notarisé : sans cette commande, macOS refuse la première ouverture d’une copie téléchargée.

Ensuite, Tily télécharge les mises à jour en arrière-plan et les installe à sa fermeture ; ce comportement se règle dans Paramètres › Mises à jour. Vos données sont dans `~/Library/Application Support/Tily`.

## Raccourcis essentiels

| Action | Leader (`Cmd + K`, puis…) | Direct |
| --- | --- | --- |
| Palette | `P` | `Ctrl + P` |
| Nouvel onglet | `T` | `Ctrl + Maj + T` |
| Nouveau workspace | `W` | `Ctrl + Maj + W` |
| Split côte à côte / haut-bas | `V` / `H` | `Ctrl + Maj + D` / `H` |
| Fermer le terminal | `X` | `Ctrl + Maj + X` |
| Sélecteur de projets | `F` | |
| Fichiers / Git / Notes | `E` / `G` / `O` | `Ctrl + Maj + E` / `G` / `O` |
| Rejoindre l’agent en attente | `A` | `Ctrl + Maj + A` |
| Changer de terminal | flèches | `Alt + flèche` |

La liste complète est dans la palette et dans la [spécification](docs/specification.md).

## Construction

Sur un Mac, avec .NET 11, Node 24 et pnpm 12 :

```bash
dotnet test --solution backend/Tily.slnx            # hôte, bibliothèque et tests
cd desktop/renderer && pnpm install && pnpm build   # interface
cd .. && pnpm install && pnpm start                 # lance Tily en développement
scripts/build-mac.sh                                # paquets .dmg arm64 et x64
```

L’organisation du code est décrite dans [`docs/architecture`](docs/architecture/backend.md), la façon de tester dans [`docs/TESTING.md`](docs/TESTING.md).

## Licence

Copyright (c) 2026 KLS

Tily est un logiciel libre distribué sous licence [GNU GPL v3](LICENSE) : chacun peut l’utiliser, l’étudier, le modifier et le redistribuer, à condition que toute version redistribuée reste sous la même licence.
