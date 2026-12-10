# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Nature du dépôt

Tily est un terminal **macOS** organisé en **workspaces → onglets → panes** (splits imbriqués). Le dépôt contient les spécifications (`docs/specification.md`) et l'application :
- `backend/` : solution `Tily.slnx` et `Directory.Build.props` ; `backend/src/` : hôte C# .NET 10 sans interface (processus console piloté par Electron), bibliothèque `Tily.Core`, serveur MCP `tily-mcp`, lanceur de terminal `tily-pty` ;
- `backend/tests/` : tests xUnit ;
- `desktop/` : application Electron, selon la convention `main` / `preload` / `renderer` : `src/main/` (processus principal : fenêtre, menus, dialogues, notifications, protocoles, panes navigateur, lancement de l'hôte et relais de ses messages), `src/preload/` (pont `window.tily`), `renderer/` (interface React + TypeScript + Vite + Tailwind + Zustand, projet pnpm autonome), `resources/` (icône, entitlements).

Tily (de *mitily*, « guetter » en malgache) s'appelait Dock jusqu'au 30 septembre 2026 : l'historique Git et les releases antérieures emploient encore ce nom. Jusqu'à la version 2.2.0 incluse, Tily était une application Windows (WinUI 3 + WebView2, ConPTY, PowerShell 5.1, installeur Inno Setup) ; le port macOS du 5 octobre 2026 a supprimé tout le code Windows, qui reste consultable dans l'historique Git.

Toute évolution de l'application suit `docs/architecture/backend.md`, `docs/architecture/frontend.md` et `docs/TESTING.md`.

Tout le contenu est rédigé en **français**.

## Commandes

Application (racine du dépôt) :

```bash
dotnet build backend/Tily.slnx                   # construit Core, Host, Mcp, Pty et les tests
dotnet test --solution backend/Tily.slnx         # tests xUnit v3 ; sur macOS seulement (PTY, libproc, vrais zsh/bash)
TILY_UPDATE_BRIDGE_TYPES=1 dotnet test --project backend/tests/Tily.Core.Tests --filter-class Tily.Core.Tests.Bridge.BridgeTypeScriptTests   # régénère desktop/renderer/src/bridge/generated/hostMessages.ts et webCommands.ts après un changement de message ou de modèle de commande C#
cd desktop/renderer && pnpm dev | pnpm build | pnpm lint | pnpm test | pnpm knip
cd desktop && pnpm build && pnpm start          # compile le processus principal Electron et lance Tily
cd desktop && pnpm e2e                           # parcours de bout en bout (voir docs/TESTING.md pour les prérequis)
scripts/check-size.sh                            # 400 lignes au plus par fichier .cs de backend/ et .ts de desktop/src/
```

`pnpm start` utilise l'hôte de `backend/src/Tily.Host/bin/Debug/net10.0/Tily` et l'interface de `desktop/renderer/dist` ; `TILY_BACKEND=<chemin>` remplace l'exécutable de l'hôte (par exemple `backend/publish/Tily`, produit en Native AOT par `scripts/publish-backend.sh <arch>`), `TILY_RENDERER_DEV_URL=http://localhost:5173` charge le serveur Vite.

Toujours lancer `pnpm lint`, `pnpm test`, `pnpm knip` et `pnpm build` (qui exécute `tsc -b`) dans `desktop/renderer/`, `pnpm build` dans `desktop/`, `scripts/check-size.sh` et `dotnet test --solution backend/Tily.slnx` (sur un Mac ou en CI) avant de committer ; `pnpm e2e` quand le démarrage, le pont ou les terminaux changent.

`TILY_DATA_DIR` remplace le dossier de données `~/Library/Application Support/Tily` (session, préférences, états d'agents, intégration des shells) : l'utiliser pour lancer une instance isolée sans toucher à la session de l'utilisateur.

Distribution :

```bash
scripts/build-mac.sh                   # web, puis par architecture hôte Native AOT osx-arm64 / osx-x64 (scripts/publish-backend.sh) et desktop/release/Tily-x.y.z-{arm64,x64}.dmg (signature ad hoc)
node scripts/generate-icon.js          # régénère desktop/resources/icon.png (1024 px)
```

La version vient de la propriété `Version` de `backend/src/Tily.Host/Tily.Host.csproj` (recopiée dans `desktop/package.json` par le script) ; chaque version est publiée en release GitHub avec ses deux `.dmg`. La CI `.github/workflows/macos.yml` s'exécute à chaque push sur `main` et à chaque pull request : job `checks` sur `ubuntu-latest` (lint, knip, vitest, builds, audits pnpm, taille des fichiers), job `macos` sur `macos-latest` (tests .NET, paquets NuGet vulnérables, hôte AOT, packaging, parcours de bout en bout), un seul job macOS car GitHub en limite cinq simultanés par compte. Sur un tag `v*`, elle ne relance pas les tests : `main-verified` (Ubuntu) attend la réussite de la CI de `main` sur le même commit, puis `release` empaquette les deux `.dmg` et publie la release ; pousser le commit sur `main` avant le tag. Les captures du README sont dans `docs/images/`.

## Choix établis

`docs/specification.md` décrit le comportement actuel de Tily, sans statut ni point en suspens : toute évolution la met à jour pour qu'elle reste factuelle. Choix à ne pas rouvrir : Leader = Cmd + K (délai 5 s ; Ctrl + Espace reste accepté, mais macOS le réserve par défaut au changement de source de saisie), palette = Ctrl + P, shell par défaut = zsh (`/bin/zsh -l`, profil de l'utilisateur chargé ; bash disponible), agents suivis = Claude Code (`claude`) et Codex CLI (`codex`), projets = premier niveau du dossier des projets (`~/Developer` par défaut, réglage `ProjectsRoot`) hors `worktrees`, F13 retirée.

## Application (`backend/`, `desktop/`, `desktop/renderer/`)

- `backend/src/Tily.Core` : terminaux sur PTY Unix (`Terminal` : `UnixPty`, `ProcessTree`, `ProcessCommandName` ; `Native` : P/Invoke libc et libproc), shells zsh / bash et leur intégration OSC 7 / OSC 6973 (`Shell`), session et texte des panes (`Session`, `session.json`), préférences (`Settings`), sélecteur de projets (`Projects`), actions contextuelles, Finder et éditeur (`Context`), explorateur de fichiers et Corbeille (`Files`), vue Git avec annulation (`Git`), MR/PR GitHub et GitLab via `gh` et `glab` (`Forge`), worktrees natifs (`Worktrees`), états d'agents et hooks de Claude Code et Codex CLI (`Agents`), serveur MCP de Tily : socket par instance et déclaration dans `~/.claude.json` (`Mcp`), journal console et réseau des panes navigateur (`Browser`), vérification, téléchargement et installation des mises à jour, vérification automatique et installation sur demande par défaut (`Updates`, relais `UpdateFeed` côté hôte), activité CPU et mémoire des processus des panes (`Activity`), messages d'erreur lisibles (`StatusLog`), apparence et raccourcis (`Appearance`, `Shortcuts`), clonage de dépôts (`Clone`), processus externes (`Processes`) et métadonnées JSON générées (`Json`). L'hôte valide toute session avant de l'écrire.
- `backend/src/Tily.Host` : exécutable console `Tily`, sans interface ; lit et écrit des messages JSON, un par ligne, sur l'entrée et la sortie standard (`StdioChannel`), les traite sur une boucle unique (`HostLoop`), pont `HostBridge` et flux associés dans `Bridge/` (contrat dans `docs/architecture/backend.md`, types miroir dans `desktop/renderer/src/bridge/messages.ts`). Les messages `host.*` s'échangent avec le processus principal d'Electron et ne vont jamais au web.
- `backend/src/Tily.Mcp` : `tily-mcp`, serveur MCP stdio lancé par Claude Code dans un pane, qui relaie ses outils à son instance de Tily ; `tily-mcp hook` (`tily-mcp hook codex` pour Codex CLI) est aussi le hook d'état des agents. `backend/src/Tily.Pty` : `tily-pty`, lanceur qui attache le terminal de contrôle avant d'exécuter le shell. Tous deux sont publiés à côté de `Tily`. L'hôte, `tily-pty` et `tily-mcp` sont compilés en Native AOT par `scripts/publish-backend.sh` : tout le JSON passe par la génération de source (contextes `CoreJsonContext`, `*JsonContext` des fichiers `Bridge/*Messages.cs`, `McpJsonContext`) ou par `JsonObject`, jamais par la réflexion (désactivée dans les trois exécutables) ni par des objets anonymes ; `BridgeMessageJsonTests` vérifie que chaque message est enregistré. `backend/Directory.Build.targets` épingle le compilateur et le runtime Native AOT à 10.0.15 (correctif GHSA-p3jp-9v83-76w9, absent du SDK 10.0.103) : à retirer quand le SDK installé les embarque corrigés ; ne pas ajouter de `PackageReference` à `Microsoft.DotNet.ILCompiler`, qui casse la publication.
- `desktop/src/main/` : processus principal Electron en TypeScript (`main.ts` et modules) ; `desktop/src/preload/` : preload qui expose `window.tily` ; configuration `desktop/electron-builder.yml`.
- `desktop/renderer/` : organisé par fonctionnalité (`src/features/<nom>/` : logique et store à la racine, composants dans `components/` ; `src/app/` pour l'application et sa mise en page, `src/stores/` pour les stores globaux, `src/components/` pour l'interface commune), modèle pur dans `src/model`, stores Zustand, une instance xterm.js par pane conservée hors React (`terminalRegistry`), raccourcis interceptés dans xterm.js (Leader Cmd + K ou Ctrl + Espace, Ctrl + P), composants un par fichier, tokens Tailwind `tily-*`. Enums TypeScript autorisés (`erasableSyntaxOnly` désactivé).

## Worktrees

Tily gère les worktrees en natif (`backend/src/Tily.Core/Worktrees` : liste, création avec ports aléatoires, `pnpm install` et base répliquée, suppression) avec le comportement des anciennes fonctions `wtr`/`rmwt` du profil PowerShell ; un worktree créé ou supprimé au terminal par `git worktree` est suivi par l'interface. Ne pas simuler WezTerm avec de fausses variables d'environnement.
