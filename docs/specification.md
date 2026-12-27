# Tily — Spécification

Application macOS 14 ou plus récent (Mac à puce Apple ou Intel)

Description fonctionnelle de Tily : ce que fait l’application et comment elle se comporte. L’application s’appelle Tily, de *mitily*, « guetter » en malgache.

## 1. Objectif et périmètre

Un véritable terminal macOS, organisé en workspaces libres, avec une interface légère pour passer rapidement d’une activité à l’autre. L’utilisateur garde ses commandes, scripts et outils interactifs habituels.

Le panneau de gauche présente les workspaces et leurs onglets ; les états d’agents y signalent ce qui demande attention. Claude Code, lancé dans un pane, peut lire et organiser Tily par un serveur MCP (section 11, « Pilotage par Claude Code (MCP) »).

### Hors périmètre

- Couche « Projet » obligatoire au-dessus des workspaces.
- Maintien des agents ou serveurs en arrière-plan après fermeture de l’application ; reprise des processus après réouverture.
- Conversation complète d’un agent (transcript rendu) et orchestration entre agents (file de tâches, dépendances).
- Création ou fermeture automatique de workspaces liée au cycle de vie des worktrees : seules les actions explicites de l’utilisateur en ouvrent ou en ferment (section 10). Une action demandée par le serveur MCP de Tily par un agent que l’utilisateur a lancé vaut action explicite (section 11).
- Modèles de workspace et mode focus dédié.
- Catalogue de thèmes : un seul thème, clair ou sombre, teinté par la couleur d’accent.

## 2. Modèle fonctionnel

Hiérarchie : **Workspace → Onglet → Pane de terminal**.

| Entité | Définition | Invariants |
| --- | --- | --- |
| Workspace | Groupe nommé d’onglets, sans dossier unique imposé. | Chaque onglet appartient à un workspace. |
| Onglet | Activité contenant un ou plusieurs panes, avec sa disposition de splits. | Chaque pane appartient à un onglet. L’onglet conserve un pane actif. |
| Pane | Instance de terminal avec shell, dossier courant, sortie et état de processus. | Le dossier réel est suivi pendant la session. |
| Split | Division d’une zone en deux sous-zones, éventuellement subdivisées. | Orientation et proportions sont conservées. |
| Activité d’agent | Information rattachée à un pane lorsqu’une intégration le permet. | Jamais une couche de navigation obligatoire. |

Exemple : « Perso » peut contenir un terminal dans Documents, un autre dans un dépôt Git et un troisième dans un dossier de scripts, sans projet commun.

Les identifiants sont stables et indépendants des noms : deux workspaces ou onglets peuvent porter le même nom. Renommer un élément ne modifie ni son dossier ni sa branche.

## 3. Direction visuelle et disposition

Thème clair ou sombre, fonds gris neutres à légère teinte, accent bleu système par défaut, terminaux assortis. La barre de titre est intégrée à l’en-tête, les onglets fusionnés au panneau, le panneau gauche en arborescence ; l’espace des terminaux est maximal.

| Zone | Contenu |
| --- | --- |
| En-tête (44 px) | Feux tricolores ; panneau masqué : bouton d’affichage du panneau et bande des workspaces ; à droite : mise à jour éventuelle, palette (icône ⌘), « Rejoindre l’agent en attente suivant » avec le nombre d’agents en attente en pastille, Paramètres. |
| Barre d’onglets | Onglets du workspace actif, bouton « + » et, panneau de droite fermé, bouton qui l’affiche. |
| Zone de travail | Panes et séparateurs, sur la hauteur restante. |
| En-tête d’un pane | Shell s’il n’est pas celui par défaut, chemin du dossier (dossier utilisateur abrégé en `~` ; un clic le copie et affiche « Chemin copié ✓ »), actions du pane. |
| Panneau gauche | Workspaces, chevrons, onglets enfants, accès aux projets, indications d’attention, section « Activité ». |

Il n’y a ni barre de statut ni message d’état : une action refusée ou sans effet ne s’annonce pas, et une confirmation ne s’affiche que dans le dialogue ou la vue qui l’a demandée.

Le titre de la fenêtre (menu Fenêtre, Mission Control, Cmd + Tab) est toujours « Tily ».

### Règles de présentation

- Pas de bordure ni de barre colorée pour un onglet, un workspace ou un résultat de palette sélectionné : un fond discret.
- Pas de contour permanent autour du champ de recherche de la palette ; le focus clavier reste perceptible par le fond.
- Les lignes fines de l’arborescence représentent la hiérarchie, pas une sélection.
- Pas de titres de section redondants, de slogan, de texte d’aide permanent, de chemin global répété ni de gros blocs de présentation.
- Infobulles et noms accessibles pour les boutons compacts.
- Fenêtres modales réservées aux interactions qui en bénéficient (palette notamment) ; les actions courantes sont directes, inline ou contextuelles.

### Repères visuels

Coins arrondis de 6, 8 et 12 px, accent #0a84ff, fond de sélection à peine plus clair que le panneau, lisible sur écran Retina comme standard.

Une seule police pour l’interface, celle du système, y compris pour les chemins, branches, SHA, compteurs, notes et champs de saisie. La police monospace est réservée au contenu dont l’alignement compte : terminaux, diff, aperçu et édition de fichiers, sorties de commandes, texte collé, détail d’une demande MCP, code des notes de version. Tailles : 11 px pour le secondaire (compteurs, métadonnées, titres de section, listes vides), 12 px pour le contenu des panneaux, menus et onglets, 13 px pour les listes principales, 15 px pour les titres de dialogue ; le rendu Markdown de l’aperçu garde sa propre échelle.

Hiérarchie des panneaux :

- Panneau des workspaces : le nom du workspace actif ressort, les autres sont atténués ; les workspaces sont espacés ; un workspace replié affiche à droite son nombre d’onglets, remplacé par la croix au survol (le chevron l’annonce aux lecteurs d’écran : « Afficher les 3 onglets de gd ») ; le nom de shell d’un onglet est atténué ; un onglet sans agent ni fin de commande signalée porte une petite pastille grise, pour aligner les noms.
- Panes : quand l’onglet en a plusieurs, le pane actif porte une bordure d’accent ; les actions de l’en-tête (splits, menu « ⋯ » avec Ouvrir dans l’éditeur et Ouvrir dans l’explorateur, Fermer ; pour un pane navigateur : largeur mobile, DevTools, splits, Fermer) ne s’affichent que sur le pane actif ou au survol.
- Barre d’onglets : la croix ne s’affiche que sur l’onglet actif ou au survol.
- Paramètres : la rubrique active porte une barre d’accent à gauche ; la colonne des libellés de chaque rubrique s’ajuste à son libellé le plus long ; la fenêtre est centrée verticalement.
- Colonne des branches du graphe Git : la branche courante puis `main`, `master`, `develop`, `preprod` et `evolutions` sont épinglées, nom complet, en tête des branches locales ; pas d’icône de type, la place allant à la coche de la branche courante et à l’indicateur d’opération en cours ; dossiers repliés à l’ouverture et atténués, leur nombre accolé au nom ; nom, nombre et information de droite sur la même ligne de base ; avec un seul dépôt distant, ses branches s’affichent directement sous « Distantes » ; l’information de droite (branche d’un worktree, `stash@{n}`, SHA d’un tag) se tronque sans masquer le nom.

### Réglages d’apparence et des terminaux

Ces réglages sont conservés dans `appearance.json` (`terminal.json` pour les serveurs .NET) et font partie des préférences exportées.

- **Police des terminaux** (Paramètres, « Terminaux ») : Menlo, Monaco, Courier New, CaskaydiaCove Nerd Font, MesloLGS Nerd Font, Hack Nerd Font, JetBrainsMono Nerd Font (par défaut), FiraCode Nerd Font ; une police absente retombe sur les polices de secours.
- **Taille du texte** (« Terminaux ») : 8 à 32 px, 12 par défaut, avec aperçu. Elle s’applique à l’enregistrement à tous les terminaux ouverts, qui recalculent colonnes et lignes et les transmettent au shell. La palette propose aussi « Agrandir le texte des terminaux », « Réduire le texte des terminaux » et « Taille du texte des terminaux par défaut » (taille cible indiquée), qui appliquent et enregistrent sans ouvrir les Paramètres.
- **Serveurs .NET** (« Terminaux ») : la case « Non persistants », décochée par défaut, ajoute `MSBUILDDISABLENODEREUSE=1`, `DOTNET_CLI_USE_MSBUILD_SERVER=0` et `UseSharedCompilation=false` à l’environnement des terminaux ouverts ensuite : nœuds MSBuild, serveur MSBuild et serveur Roslyn s’arrêtent à la fin de chaque build au lieu de rester en mémoire, au prix de builds suivants un peu plus lents.
- **Thème** (« Apparence ») : `Système` (par défaut, suit macOS), `Clair` ou `Sombre`, aperçu en direct. Les panneaux gauche et droit glissent à l’ouverture, le contenu d’un onglet apparaît en fondu ; animations et transitions sont neutralisées quand macOS demande de réduire les animations.
- **Couleur de Tily** (« Apparence » ou palette, « Couleur de Tily… ») : une couleur d’accent, choisie parmi des pastilles (Bleu système par défaut, Sauge, Bleu, Lagon, Mousse, Ambre, Terracotta, Rose, Lavande, Ardoise) ou saisie en hexadécimal, teinte accents, fonds, terminal et sélections. Aperçu en direct ; fermer les Paramètres sans enregistrer rétablit la couleur enregistrée.

Surlignage des noms : « Couleur… » dans le menu d’un workspace ou d’un onglet, ou la palette (« Couleur du workspace ou du projet… », « Couleur de l’onglet… »), ouvre un dialogue de choix de couleur qui surligne le nom du workspace, du projet ou de l’onglet. La couleur d’un projet s’applique à tout workspace dont le pane actif est dans ce projet, worktrees compris ; celle du workspace l’emporte ; un onglet n’hérite pas de celle de son workspace. Les couleurs de workspace et d’onglet sont enregistrées avec la session, celles des projets dans `appearance.json`, listées et retirables dans « Apparence ».

### Explorateur de fichiers

Le panneau de droite, à l’opposé de l’arborescence des workspaces, offre trois vues : « Fichiers », « Git » et « Notes ». Il est fermé par défaut ; son état ouvert est mémorisé par onglet, sa largeur dans la session ; il se redimensionne par glisser ou au clavier (flèches).

La vue Fichiers s’ouvre par le bouton à droite de la barre d’onglets (panneau fermé), « Afficher / masquer les fichiers » dans la palette, Leader puis E ou Ctrl + Maj + E : avec le focus dans l’arbre, ou fermée avec le focus rendu au terminal.

Arbre :

- Racine : le dossier du pane actif, suivi en direct (changement de dossier dans le shell ou de pane). Dossiers d’abord puis fichiers, triés sans casse ; tout est affiché, `.git` et fichiers cachés compris ; au-delà de 2 000 éléments dans un dossier, le reste est seulement annoncé. Les dossiers affichés sont surveillés en direct. Les icônes de fichier sont teintées selon l’extension (code en bleu, configuration en ambre, documents en vert, images en violet, autres en gris) et de fines lignes verticales guident l’indentation des dossiers dépliés.
- En-tête : nom du dossier racine (chemin complet en infobulle), puis « Nouveau fichier », « Nouveau dossier », « Tout replier » (grisé si aucun dossier n’est déplié) et « Actualiser ».
- Souris : un clic déplie ou replie un dossier ; un clic sur un fichier prévisualisable l’ouvre dans l’aperçu ; double-clic ouvre un fichier dans l’éditeur configuré.
- Clavier : ↑ / ↓ / ← / → / Début / Fin ; Entrée déplie ou replie un dossier, ouvre un fichier dans l’aperçu s’il en a un, sinon dans l’éditeur ; F2 renomme ; Suppr place l’élément dans la Corbeille après confirmation ; Ctrl + C copie le chemin, Ctrl + Maj + C le chemin relatif ; F5 actualise (une touche maintenue ne relance pas l’actualisation) ; Échap ferme l’aperçu ouvert, sinon rend le focus au terminal. Taper les premières lettres d’un nom sélectionne l’élément visible suivant qui commence ainsi, sans casse ni accents ; répéter la même lettre passe d’un élément à l’autre ; la saisie repart de zéro après 0,7 s sans frappe.
- Menu contextuel (clic droit ou Maj + F10) : Aperçu (fichier prévisualisable), Ouvrir dans l’éditeur (fichier ou dossier), Ouvrir un terminal ici (dossier) ou Ouvrir un terminal dans son dossier (fichier : nouvel onglet dans son dossier parent), Voir les modifications (fichier marqué par Git), Nouveau fichier, Nouveau dossier, Renommer, Supprimer, Copier le chemin, Copier le chemin relatif (depuis la racine de l’arbre, par exemple `docs/testing.md`), Insérer le chemin dans le terminal (colle le chemin complet dans le terminal actif, comme un glisser de la ligne sur ce terminal ; rien si un message recouvre ce terminal), Afficher dans le Finder (dossier parent ouvert, élément sélectionné). Sur l’espace vide : Nouveau fichier, Nouveau dossier, Ouvrir un terminal ici, Copier le chemin, Actualiser.
- Noms saisis en place ; au renommage, seul le nom avant la dernière extension est sélectionné, comme dans le Finder ; un dossier ou un nom qui commence par un point est sélectionné en entier.
- État Git : dans un dépôt, chaque fichier a une lettre colorée à droite (le nom est teinté de la même famille, en tons adoucis) comme dans la vue Git (M modifié, A ajouté, D supprimé, R renommé, U non suivi, ! en conflit ; libellé en infobulle). L’état du répertoire de travail l’emporte, sauf pour un fichier ajouté ou renommé puis modifié, qui garde A ou R. Un dossier qui contient des modifications porte un point de la couleur de la plus marquante (conflit, puis non suivi ou supprimé, puis ajout ou renommage, puis modification). L’état suit le dépôt en direct, y compris après une commande tapée au terminal ; hors dépôt, rien ne s’affiche.
- « Voir les modifications » ouvre la vue Git sur le diff du fichier (Unstaged s’il en a, sinon Staged). À l’inverse, dans la vue Git, le menu d’un seul fichier modifié non supprimé propose « Afficher dans l’arbre des fichiers » : la vue Fichiers s’ouvre, les dossiers parents se déplient et le fichier est sélectionné avec le focus ; un fichier hors du dossier affiché par l’arbre n’y est pas révélé.

F5 actualise aussi la vue Git quand le focus y est. Dans le message de commit, Ctrl + Entrée lance « Commit » et Ctrl + Maj + Entrée « Commit et push », avec les mêmes garde-fous que les boutons.

Aperçu : un fichier Markdown (`.md`, `.markdown`…), texte courant (`.txt`, `.log`, `.json`, `.yml`, `.toml`, `.ini`, `.xml`, `.csv`, `.env`…), HTML (`.html`, `.htm`) ou image (`.png`, `.jpg`, `.gif`, `.webp`, `.svg`, `.bmp`, `.ico`, `.avif`) s’ouvre dans un tiroir latéral posé sur la zone des terminaux, comme le diff Git. Les autres fichiers s’ouvrent dans l’éditeur.

- En-tête : badge du type, nom, Éditer, texte source (Markdown et HTML : un clic affiche le texte brut coloré, un second revient au rendu ; le choix tient tant que le même fichier reste ouvert, même rechargé), Ouvrir dans le navigateur (HTML), Ouvrir dans l’éditeur, Agrandir (le tiroir couvre toute la zone des terminaux), Fermer.
- Le Markdown est rendu (tableaux, cases à cocher, images locales en chemin relatif, blocs de code colorés) ; un fichier texte s’affiche en monospace, coloré quand son format est connu. Un lien relatif vers un autre fichier prévisualisable l’ouvre dans l’aperçu, avec son ancre ; un lien web s’ouvre dans le navigateur, un autre fichier dans l’éditeur.
- Une image est ajustée à la place disponible, ses dimensions en pixels à côté du badge « Image » ; un clic bascule entre taille ajustée et taille réelle, avec défilement.
- Tout aperçu se recharge quand le fichier change sur disque. Il est limité aux 2 premiers Mo, avec un avertissement ; un fichier binaire est refusé avec un message. Échap ferme l’aperçu et rend le focus à l’arbre.
- Chaque onglet a son propre aperçu : changer d’onglet masque celui de l’onglet quitté, modifications non enregistrées comprises et sans confirmation, et rouvre celui de l’onglet affiché, relu depuis le disque. Il n’est conservé ni à la fermeture de Tily ni quand l’onglet change de fenêtre.

Aperçu HTML : la page est rendue telle quelle, scripts compris, isolée (iframe d’origine opaque, sans accès à Tily). Ses liens web et ses `window.open` s’ouvrent dans le navigateur, ses liens vers un autre fichier dans l’aperçu ou l’éditeur. Elle peut écrire dans le presse-papiers (bouton « Copier » de la page), envoyer ses formulaires et afficher `alert`, `confirm` et `prompt`, mais ni lire le presse-papiers ni utiliser `localStorage`.

Quand Claude Code ouvre une page HTML (`open page.html`) depuis un pane de Tily, elle s’ouvre dans l’aperçu de l’onglet de ce pane au lieu du navigateur : aussitôt si cet onglet est affiché, sinon à son affichage, sans changement d’onglet automatique. Le `open` est intercepté, seul ou dans une commande composée (`cd dossier && … ; open page.html`, chemin relatif résolu après les `cd` qui le précèdent), par un hook `PreToolUse` installé avec les autres hooks de Claude Code depuis les Paramètres ; Claude reçoit un refus qui lui indique que Tily a ouvert la page et, pour une commande composée, qu’il doit en relancer le reste sans ce `open`. Dans une commande composée, une page encore absente (produite par la commande elle-même) n’est pas ouverte : le refus demande de lancer le reste, puis l’`open` seul. Un `open` seul vers un fichier absent s’exécute tel quel.

Édition : un fichier Markdown, HTML ou texte se modifie dans l’aperçu par « Éditer », dans un éditeur CodeMirror (coloration, numéros de ligne, annulation, recherche), sans linting.

- Cmd + S ou « Enregistrer » écrit le fichier, en gardant son encodage (UTF-8 avec ou sans BOM, UTF-16, Latin-1) et ses fins de ligne (CRLF si le fichier en contient, sinon LF) ; un caractère impossible à écrire en Latin-1 refuse l’enregistrement avec un message.
- Un fichier tronqué (plus de 2 Mo), binaire ou une image ne se modifie pas.
- Un changement sur disque recharge l’éditeur sans modification locale ; avec des modifications non enregistrées, un bandeau propose « Recharger » (version du disque) ou « Écraser » (enregistrer par-dessus).
- Fermer l’aperçu, ouvrir un autre fichier ou quitter l’édition avec des modifications non enregistrées demande confirmation : « Enregistrer », « Abandonner les modifications » ou « Annuler ». La fermeture de Tily ne le demande pas.
- Échap ferme d’abord le panneau de recherche de l’éditeur, puis l’aperçu.

« Ouvrir un fichier du projet… » (palette) liste les fichiers du dépôt Git du pane actif, suivis et non suivis, sans les ignorés, les supprimés, les dépôts imbriqués ni les sous-modules ; hors dépôt, ceux de son dossier sans `.git`, `.vs`, `node_modules`, `bin` ni `obj`, parcourus pendant 3 s au plus. Au plus 20 000 fichiers, avec un avertissement quand la liste est incomplète. En tête viennent les fichiers modifiés, indexés, non suivis ou en conflit, marqués « modifié » (taper « modifié » les retrouve), puis les dix derniers fichiers choisis pour ce dépôt, marqués « récent » (mémoire perdue à la fermeture de Tily). On filtre par nom ou dossier (recherche de la palette, 200 résultats affichés) ou en collant un chemin relatif. Entrée ouvre dans l’éditeur ; Alt + Entrée dans l’aperçu (vue Fichiers ouverte au besoin ; un type sans aperçu y affiche un message qui renvoie vers « Ouvrir dans l’éditeur ») ; Maj + Entrée affiche le fichier dans l’arbre s’il est sous le dossier du terminal (sinon le focus revient au terminal) ; Ctrl + Entrée insère son chemin complet à l’invite du terminal actif, protégé selon le shell ; Échap rend le focus au terminal.

« Rechercher dans les fichiers du projet… » (palette, sans raccourci par défaut, modifiable dans les réglages) cherche un texte dans le contenu des fichiers du dépôt Git du pane actif (suivis et non suivis, sans les ignorés ni les fichiers binaires), ou, hors dépôt, de son dossier (mêmes exclusions que « Ouvrir un fichier du projet… », fichiers de plus de 2 Mo ignorés). La recherche part 250 ms après la dernière frappe ; une réponse d’une recherche remplacée est ignorée. Trois options comme la recherche dans les terminaux : Alt + C (casse), Alt + W (mot entier), Alt + R (expression régulière ; une expression invalide affiche « Expression régulière invalide »). Au plus 500 résultats (100 par fichier pour un texte littéral dans un dépôt ; avec l’option expression régulière, la recherche lit les fichiers un à un, 20 s au plus), lignes coupées à 300 caractères, avec un message « Résultats incomplets » quand la limite est atteinte ; chaque résultat montre la ligne et `chemin:ligne`. Entrée ou un clic ouvre le fichier dans l’éditeur à la ligne et à la colonne du résultat ; Échap rend le focus au terminal.

## 4. Workspaces et panneau en arborescence

| ID | Exigence |
| --- | --- |
| WS-01 | Créer plusieurs workspaces et naviguer entre eux sans association obligatoire à un projet. |
| WS-02 | Aucun terminal autonome hors workspace. |
| WS-03 | Renommer un workspace directement dans le panneau, sans popup. |
| WS-04 | Workspaces à gauche, leurs onglets en arborescence. |
| WS-05 | Un clic sur la ligne d’un workspace l’active (dernier onglet et dernier pane actifs) et déplie ou replie ses onglets ; un clic sur son chevron déplie ou replie seulement, indépendamment des autres. Replier ne change pas la sélection. |
| WS-06 | Un clic sur un onglet de l’arborescence active son workspace et cet onglet. |
| WS-07 | Mémoriser les états déplié/replié, la largeur et la visibilité du panneau. |
| WS-08 | Masquer le panneau et le réafficher par le bouton de l’en-tête, la palette, Leader puis B ou Ctrl + Maj + B. |
| WS-09 | Redimensionner le panneau par son séparateur ; sa largeur survit au masquage. |
| WS-10 | En bas du panneau, une section « Activité », repliée par défaut, mesure toutes les 2 s, tant que la fenêtre est visible, le CPU (100 % = un cœur, comme le Moniteur d’activité ; en jaune au-delà de 100 %) et la mémoire (empreinte physique, comme la colonne « Mémoire » du Moniteur d’activité) des processus de Tily. Une ligne « Interface Tily » (application, interface, pages des panes navigateur, autres processus Electron) et une ligne par onglet (« workspace › onglet », pastille de couleur, barre de part de mémoire) se déplient par catégorie (Agent, Serveurs MCP, Terminal) avec les cinq processus les plus lourds. |

### Notes du workspace

Chaque workspace porte une note en texte brut (100 000 caractères au plus, police de l’interface), partagée par ses onglets, dans la vue « Notes » du panneau de droite, enregistrée avec la session sans bouton. Dans le panneau des workspaces, une petite icône suit le nom d’un workspace dont la note n’est pas vide ; son infobulle montre la première ligne.

Leader puis O, Ctrl + Maj + O, la palette (« Afficher / masquer les notes du workspace ») ou l’onglet « Notes » ouvrent la vue avec le focus dans la note, ou la ferment ; Échap rend le focus au terminal. Un clic sur l’icône de note, ou « Notes du workspace » dans le menu du workspace, active ce workspace et ouvre la vue. Fermer le dernier onglet d’un workspace garde sa note avec l’onglet fermé : le rouvrir recrée le workspace avec sa note.

Dans la note, Ctrl + Entrée colle dans le terminal actif du workspace, sans l’exécuter, la ligne du curseur ou la sélection (sans ses sauts de ligne finaux), puis lui donne le focus. Ctrl + Maj + Entrée colle et exécute la ligne du curseur, ou la sélection si elle tient sur une ligne ; une sélection de plusieurs lignes n’est alors pas envoyée. Une ligne vide, ou un terminal recouvert d’un message (processus terminé), n’envoie rien ; une sélection de plusieurs lignes passe par la confirmation du collage multi-ligne (section 7).

### Groupes de workspaces

Un groupe range des workspaces voisins sous un intertitre nommé et coloré. Un workspace appartient à un groupe au plus ; les membres sont toujours contigus et le groupe disparaît avec son dernier workspace. Nom, couleur et état replié sont enregistrés avec la session.

Intertitre : à la hauteur d’une ligne de workspace, chevron, nom en petites capitales à la couleur du groupe suivi d’un filet ; le groupe forme un bloc au fond teinté de sa couleur (gris sans couleur). Un clic le replie ou le déplie ; un double-clic, F2 ou « Renommer le groupe » ouvrent l’éditeur inline. Un « + » au survol crée un workspace dans le groupe et ouvre son renommage. Replié, l’intertitre affiche les états d’agents cumulés de ses workspaces, l’indication de fin de commande et leur nombre ; activer un workspace d’un groupe replié (palette, bande d’en-tête, agent) le déplie.

Menu d’un workspace : « Nouveau groupe avec ce workspace » (crée « Groupe N » et ouvre son renommage), « Déplacer dans le groupe « nom » » (en fin de groupe), « Retirer du groupe « nom » » (juste après le groupe). Menu de l’intertitre (clic droit, Maj + F10) : « Nouveau workspace dans le groupe », « Renommer le groupe », « Couleur… » (pastilles d’accent, couleur libre, « Aucune »), « Monter », « Descendre », « Dissoudre le groupe » (les workspaces restent en place), « Fermer les N workspaces du groupe » (une seule confirmation si des programmes tournent ; leurs derniers onglets restent restaurables un par un et un workspace rouvert retrouve son groupe s’il existe encore). La couleur d’un groupe surligne le nom de ses workspaces sans couleur propre (workspace, puis groupe, puis projet). Un workspace détaché dans une nouvelle fenêtre quitte son groupe.

Déplacements : au glisser-déposer, la moitié haute d’un intertitre place avant le groupe ; sa moitié basse, en tête d’un groupe déplié ou en fin d’un groupe replié ; la moitié basse du dernier membre garde le workspace dans le groupe ; glisser l’intertitre déplace le groupe entier. Alt + ↑ / ↓ sur un workspace l’échange avec son voisin du groupe, le fait sortir à la limite du groupe, entre dans le groupe voisin déplié ou saute un groupe replié ; sur un intertitre, il déplace le groupe d’un cran.

Filtre et tri : le filtre cherche aussi les noms de groupes ; un groupe trouvé montre tous ses workspaces et leurs onglets, un groupe affiché pour un seul membre trouvé est grisé, les groupes repliés se déplient le temps du filtre et Entrée ouvre le premier workspace d’un groupe trouvé. Le tri alphabétique range les groupes d’abord, puis les workspaces libres, les workspaces dans leur groupe, puis les onglets ; « Tout replier » / « Tout déplier » agissent aussi sur les groupes.

Palette : « Groupe · nom » par groupe (active son premier workspace), nom du groupe en indice des workspaces, « Replier / Déplier tous les groupes » et, pour le workspace actif, « Nouveau groupe avec le workspace », « Déplacer le workspace dans le groupe · nom », « Retirer du groupe », « Renommer le groupe », « Couleur du groupe… », « Dissoudre le groupe » et « Fermer les workspaces du groupe », sans raccourci par défaut.

Bande d’en-tête : panneau masqué, l’en-tête affiche un bouton par workspace (états d’agents, fin de commande, couleur ; workspace actif en surbrillance). Un clic active le workspace, un double-clic ou F2 le renomme sur place. Un groupe déplié est précédé de son titre et séparé de ses voisins par un filet vertical ; un groupe replié est un seul bouton (titre, états cumulés, nombre) qui ouvre la liste de ses workspaces. La bande défile horizontalement quand elle déborde et garde le workspace actif visible.

### Création et renommage

Le « + » du panneau crée un workspace « Workspace N », dont le premier onglet zsh s’ouvre dans le dossier utilisateur, et ouvre son renommage inline. Un workspace créé depuis le sélecteur de projets porte le nom du dossier choisi.

Renommage : double-clic sur le nom, F2, « Renommer » du menu ou « Renommer le workspace » dans la palette. Entrée ou perte de focus enregistre, Échap annule ; un nom vide ne remplace pas le nom existant.

Ordre : les workspaces se réordonnent par « Monter » / « Descendre » (menu contextuel, palette pour le workspace actif), Alt + ↑ / ↓ sur un workspace sélectionné au clavier dans le panneau et glisser-déposer de sa ligne, devant un autre workspace ou en fin de liste. Les onglets se déplacent de même d’un rang (« Monter » / « Descendre » du menu d’onglet du panneau, Alt + ↑ / ↓ dans le panneau, Alt + ← / → dans la barre d’onglets, Ctrl + Maj + PageUp / PageDown, glisser-déposer). L’ordre est conservé dans la session.

« Fermer le workspace », dans son menu ou dans la palette pour le workspace actif (nommé dans l’entrée), ferme tous ses onglets avec une seule confirmation si des programmes tournent ; ses derniers onglets restent restaurables un par un. Le menu du workspace propose aussi « Nouvel onglet zsh » et « Replier les autres ».

Clavier dans le panneau : ↑ / ↓ / Début / Fin passent d’une ligne visible à l’autre, workspaces et onglets confondus ; → déplie un workspace replié, ← le replie ou, depuis un onglet, remonte à son workspace ; Tab parcourt chaque bouton ; Échap rend le focus au terminal.

Filtre du panneau : taper un caractère sur une ligne, Ctrl + F sur une ligne, la loupe de l’en-tête du panneau ou « Filtrer workspaces et onglets dans le panneau » (palette, qui affiche le panneau masqué) ouvrent un champ sous l’en-tête, avec une aide ⓘ. Il cherche comme la palette (sans casse ni accents, par mots, fautes de frappe et initiales tolérées) dans les noms des workspaces et des onglets, les dossiers et branches Git des panes démarrés et le texte des notes. Un onglet trouvé reste sous son workspace, grisé s’il ne correspond pas lui-même ; un workspace trouvé montre tous ses onglets. Les workspaces repliés se déplient le temps du filtre sans changer leur état enregistré ; le glisser-déposer depuis le panneau est désactivé tant que le filtre contient du texte. Sans résultat : « Aucun résultat. ». Dans le champ, ↓ passe à la première ligne (↑ sur la première ligne y revient), Entrée sélectionne le premier résultat, ferme le filtre et rend le focus au terminal ; Échap vide le champ, puis le ferme et rend le focus au panneau. Le filtre n’est pas enregistré.

Barre Alt : maintenir Option (Alt) seule remplace, dans l’en-tête du panneau, « Nouveau workspace » et « Plus d’actions » (Ouvrir un projet, Cloner un dépôt, Créer un worktree) par « Trier par ordre alphabétique » (workspaces, puis onglets de chacun, sans accents ni casse, nombres compris) et « Tout replier » / « Tout déplier » ; relâcher Option, perdre le focus de la fenêtre ou appuyer sur une autre touche rétablit les boutons, et un clic sur ces boutons garde le focus dans le panneau. Les deux actions sont aussi dans la palette et dans la liste des raccourcis des Paramètres, sans raccourci par défaut.

Sur la ligne d’un workspace, un « + » au survol, à gauche de la croix, ouvre un onglet dans ce workspace comme le « + » de la barre d’onglets (clic : zsh ; clic droit, Maj + F10 ou touche de menu : menu des shells et « Navigateur ») ; le workspace devient actif et l’onglet reprend le dossier de son pane actif.

Fermer le dernier onglet ou le dernier pane d’un workspace ferme ce workspace (section 5, « Cas de fermeture »).

## 5. Onglets

| ID | Exigence |
| --- | --- |
| TAB-01 | Ouvrir plusieurs onglets dans un workspace. |
| TAB-02 | Clic sur « + » : onglet zsh immédiat, sans formulaire. Un double-clic dans l’espace vide de la barre d’onglets fait de même. |
| TAB-03 | Clic droit sur le même « + » : menu zsh / bash / Navigateur, près du bouton ; pas de bouton séparé de choix du shell. |
| TAB-04 | Le nouvel onglet reprend le dossier courant du pane actif. |
| TAB-05 | Double-clic sur le nom d’un onglet, F2 ou la palette : renommage inline. |
| TAB-06 | Entrée ou clic ailleurs valide ; Échap annule ; le nom manuel prime sur le nom automatique. |
| TAB-06a | Le nom automatique d’un onglet est le nom du dossier courant de son pane actif et le suit tant qu’aucun nom manuel n’a été saisi. |
| TAB-07 | Réordonner les onglets et les déplacer entre workspaces, notamment par glisser-déposer. |
| TAB-08 | Fermer un onglet et rouvrir un onglet fermé. |
| TAB-09 | La barre d’onglets et l’arborescence reflètent la même sélection, le même ordre et les mêmes noms. |

« Reprendre le nom du dossier » (menu d’un onglet ; « Reprendre le nom du dossier pour l’onglet » dans la palette) annule un nom manuel : l’onglet reprend le nom du dossier de son terminal actif et le suit de nouveau. L’entrée est grisée, ou absente de la palette, pour un onglet qui porte déjà son nom automatique.

### Menu des shells

Le menu accepte ↑ / ↓, Entrée et Échap ; un clic à l’extérieur le ferme. Maj + F10 ou la touche de menu sur le « + » l’ouvre au clavier ; la palette propose « Nouvel onglet · shell ».

### Déplacement

Le déplacement conserve shell, dossier, historique, processus et disposition de l’onglet, sans recréer les terminaux. Le glisser-déposer part de la barre d’onglets ou de l’arborescence : déposé sur un onglet, l’onglet s’insère avant lui ; déposé sur un workspace, il s’ajoute en fin de liste et devient actif. « Déplacer vers « workspace » » (menu d’un onglet) et « Déplacer l’onglet vers · workspace » (palette) font de même ; si le workspace d’origine se vide, il disparaît et sa note s’ajoute à la fin de celle du workspace cible, sous son nom.

Fusion : un onglet se fusionne dans un autre, comme un `join-pane` de tmux appliqué à tout l’onglet : son contenu y devient un bloc de panes, à parts égales avec le pane à côté duquel il est placé, avec sa disposition et ses terminaux (processus, texte, états d’agent). L’onglet cible devient actif avec son workspace et prend pour pane actif celui de l’onglet fusionné ; un pane agrandi est d’abord réduit. L’onglet fusionné disparaît sans entrer dans les onglets fermés, et son nom, sa couleur et son panneau de droite ne sont pas repris ; s’il était le dernier de son workspace, celui-ci disparaît comme après un déplacement. Une fusion dont la disposition dépasserait 30 niveaux d’imbrication est refusée.

- Menu d’un onglet (barre ou panneau) : « Fusionner dans « onglet », côte à côte » et « …, en dessous » pour chaque autre onglet du même workspace.
- Palette : « Fusionner l’onglet actif dans l’onglet · nom, côte à côte » et « …, en dessous » pour chaque autre onglet du workspace, puis « · workspace / onglet » pour ceux des autres workspaces. Leader puis J, ou « Fusionner l’onglet actif dans un autre onglet… », ouvre un sélecteur des mêmes cibles (Échap rend le focus au terminal ; sans autre onglet, rien ne s’ouvre).
- Côte à côte place l’onglet à droite du pane actif de l’onglet cible, en dessous sous ce pane.
- Glisser : un onglet glissé sur un pane affiché d’un autre onglet s’y fusionne du côté le plus proche du pointeur (gauche, droite, haut ou bas), dont la moitié est surlignée. Survoler 600 ms un autre onglet de la barre ou du panneau l’affiche ; un workspace replié se déplie de même. Pendant le glisser, les panes navigateur sont figés pour recevoir l’onglet.

Glisser l’en-tête d’un pane (hors boutons) le déplace : déposé sur le bord d’un autre pane, de son onglet ou d’un autre, il s’y place à côté ; déposé sur un emplacement de la barre d’onglets ou du panneau, il devient un onglet à cet endroit ; survoler 600 ms un onglet ou un workspace l’affiche. Le pane garde son terminal et ses processus ; seul dans son onglet, c’est l’onglet qui se déplace, et un onglet vidé disparaît comme après une fusion. Au-delà de 30 niveaux d’imbrication, le déplacement est refusé.

Fenêtres détachées : « Détacher dans une nouvelle fenêtre » (menu d’un onglet ou d’un workspace, pour tous ses onglets) transfère les onglets dans une nouvelle fenêtre sans interrompre leurs processus (écran, défilement et écran alterné repris, nouvelle sortie sans perte ni doublon). Un onglet contenant un pane navigateur ne se détache pas, et la fenêtre principale garde toujours au moins un onglet. La fenêtre détachée affiche ses onglets et leurs terminaux (menus d’onglet, splits, fermeture) ; seule la fenêtre principale charge les réglages et enregistre la session. « Rattacher à la fenêtre principale » ramène l’onglet dans son workspace d’origine, recréé s’il a disparu ; fermer la fenêtre détachée rattache tous ses onglets. La palette propose « Détacher l’onglet actif dans une nouvelle fenêtre » / « Rattacher l’onglet actif à la fenêtre principale », le menu Fenêtre « Tout ramener au premier plan ». Fermer ou quitter la fenêtre principale rattache d’abord les onglets détachés (3 s au plus) : la session enregistrée les contient et la confirmation de fermeture compte leurs processus.

### Cas de fermeture

Fermer le dernier onglet (ou le dernier pane) d’un workspace arrête ses processus et supprime le workspace, sans onglet vide de remplacement. S’il ne reste aucun workspace, un état vide (« Aucun workspace ouvert ») propose d’en créer un, d’ouvrir un projet ou de rouvrir le dernier onglet fermé. Une fermeture demande confirmation seulement si des programmes tournent.

Rouvrir restaure noms, shells, chemins, splits et texte, avec de nouveaux processus et un séparateur de restauration, sans réexécuter les anciennes commandes. Les cinq derniers onglets fermés sont conservés, y compris après redémarrage. La palette propose « Rouvrir l’onglet fermé · nom » pour chacun, du plus récent au plus ancien, workspace d’origine en indice. L’onglet reprend sa position d’origine dans son workspace, recréé s’il n’existe plus (position exacte quand on rouvre dans l’ordre inverse des fermetures, la plus proche sinon) ; Ctrl + Maj + Z, « Rouvrir le dernier onglet fermé » et l’état vide rouvrent le dernier fermé.

Menu d’un onglet de la barre (clic droit) : Renommer, Reprendre le nom du dossier, Dupliquer l’onglet (même disposition, mêmes dossiers et shells, terminaux neufs, aucune commande rejouée), Couleur…, Déplacer à gauche / à droite, Déplacer vers « workspace », Fusionner dans « onglet », Détacher dans une nouvelle fenêtre, Copier le chemin (dossier de son pane actif), Fermer l’onglet (aussi au clic milieu), Fermer les autres onglets, Fermer les onglets à droite. Le menu d’un onglet du panneau propose les mêmes entrées, avec Monter / Descendre et « Fermer les onglets en dessous ». Les fermetures multiples (aussi dans la palette) ne demandent qu’une confirmation si des programmes tournent, et les onglets fermés restent restaurables.

Clavier dans la barre d’onglets : ← / → passent le focus à l’onglet voisin sans l’afficher, Entrée l’affiche, F2 le renomme, Alt + ← / → le déplacent d’un rang.

## 6. Panes et splits

| ID | Exigence |
| --- | --- |
| PANE-01 | Diviser un pane côte à côte ou haut/bas, depuis les commandes ou les boutons compacts. |
| PANE-02 | Le nouveau pane reprend le dossier et le shell du pane actif, commence à parts égales et devient actif. |
| PANE-03 | Redimensionner les sous-zones avec leurs séparateurs. |
| PANE-04 | Naviguer entre panes au clavier et activer un pane en cliquant dedans. |
| PANE-05 | Conserver la disposition et ses proportions entre sessions. |

Les splits s’imbriquent. Fermer un pane retire cette feuille et agrandit la zone restante ; la fermeture du dernier pane suit celle d’un onglet. Le pane qui reçoit le focus, y compris par un bouton de son en-tête ou du message qui le recouvre, devient le pane actif : saisie et commandes visent toujours le même pane. Saisies, processus et sélections sont préservés quand le panneau latéral est masqué, qu’un groupe est déplié ou qu’une zone est redimensionnée.

La navigation au clavier (Alt + flèche, ou Leader puis flèche) est spatiale : chaque direction choisit le pane visuellement le plus proche ; sans cible, le pane actif reste.

Agrandir : Leader puis M, Ctrl + Maj + M, la palette, le menu contextuel du terminal ou un double-clic sur l’en-tête d’un pane l’agrandit à toute la zone de l’onglet, sans modifier la disposition enregistrée ; les autres terminaux continuent de tourner. Le même geste, le bouton « Réduire » de son en-tête, un split, le passage à un autre pane (Alt + flèche réduit puis passe au voisin) ou à un autre onglet le réduisent. Un onglet d’un seul pane n’a rien à agrandir.

Un double-clic sur un séparateur rétablit sa taille par défaut : parts égales pour un split, largeur initiale pour le panneau des workspaces, le panneau de droite et les colonnes du graphe Git.

Égaliser : Leader puis = ou « Égaliser les panes de l’onglet » (palette, onglet à plusieurs panes) donne la même place à chaque pane : chaque split est réparti selon le nombre de panes alignés de part et d’autre dans sa direction (trois splits côte à côte successifs donnent trois tiers). Les bornes de taille d’un séparateur restent appliquées.

Échanger : Leader puis Maj + flèche, ou « Échanger le pane actif avec son voisin de gauche / droite / du haut / du bas » (palette), échange le pane actif avec son voisin dans cette direction, choisi comme pour la navigation, comme le `swap-pane` de tmux : terminaux, processus, texte et proportions sont conservés, le pane actif reste actif à sa nouvelle place. Un pane agrandi est d’abord réduit ; sans voisin, rien ne change.

Sortir un pane : Leader puis !, « Déplacer le pane actif dans un nouvel onglet » (palette) ou « Déplacer dans un nouvel onglet » (menu contextuel du terminal), comme le `break-pane` de tmux : le pane devient seul dans un nouvel onglet placé juste après et actif, avec son terminal, son processus, son texte et son état d’agent ; l’onglet d’origine se referme sur les panes restants. Un pane déjà seul ne bouge pas.

Joindre un pane : « Déplacer le pane actif vers l’onglet · nom » (palette ; une entrée par autre onglet du workspace, puis « · workspace / onglet » pour les autres workspaces), comme le `join-pane` de tmux, place le pane et son terminal à droite du pane actif de l’onglet choisi, qui devient actif avec son workspace. Un onglet d’origine vidé disparaît sans entrer dans les onglets fermés ; le dernier pane d’un workspace ne peut pas le quitter, pour ne jamais faire disparaître un workspace et sa note sans confirmation. Un onglet entier se fusionne de même (section 5, « Déplacement »).

### Panes navigateur

Un pane peut être un navigateur, pour voir l’application en développement à côté de ses terminaux ; Claude Code en lit lui-même la console, le réseau et des captures (section 11, « Pilotage par Claude Code (MCP) »). Leader puis U l’ouvre côte à côte du pane actif ; la palette propose « Navigateur côte à côte », « Navigateur en dessous » et « Navigateur dans un nouvel onglet » ; le menu du « + » propose « Navigateur ».

- En-tête : champ d’adresse, Précédent, Recharger, compteur d’erreurs, largeur mobile ou desktop, Outils de développement. Ouvert depuis l’interface, le navigateur affiche une page vide, focus dans le champ d’adresse.
- Adresse : sans schéma, elle s’ouvre en http pour `localhost`, une adresse IP ou un nom sans point, en https sinon ; seuls http, https et file sont acceptés. Entrée navigue, Échap rend le focus à la page.
- Le pane garde le dossier et le shell du pane d’où il a été ouvert : un split depuis un navigateur ouvre un terminal dans ce dossier. Le nom automatique de l’onglet est le titre de la page, sinon son hôte.
- La largeur mobile affiche la page dans une colonne centrée de 390 px avec l’émulation mobile (balise viewport, media queries) ; les DevTools s’ouvrent dans une fenêtre à part.
- Restauré avec la session (adresse et largeur). Cookies et sessions des pages sont gardés dans un profil séparé de celui de l’interface, conservés d’un lancement à l’autre, sans connexion automatique : on se connecte une fois à la main.
- Permissions : une page ne peut obtenir ni caméra, ni micro, ni géolocalisation, ni notifications, ni lecture du presse-papiers ; seule l’écriture dans le presse-papiers est permise, sans invite. Un téléchargement lancé depuis un pane de l’utilisateur est enregistré sans dialogue dans le dossier Téléchargements (nom suffixé « (1) », « (2) »… si le fichier existe, jamais écrasé) et une notification en signale la fin ; un pane ouvert par un agent n’en télécharge aucun.

Serveur de dev détecté : quand un terminal annonce un serveur local (« Local: http://localhost:5173 » de Vite, « Now listening on: » d’ASP.NET, « Serving HTTP on 0.0.0.0 port 8000 »…), son en-tête porte une icône de globe. Avec un seul serveur, l’infobulle donne son adresse et un clic ouvre un navigateur sur cette adresse à côté du pane, ou active celui de l’onglet qui l’affiche déjà. Avec plusieurs (par exemple `pnpm dev` qui lance un front et une API), le clic ouvre un menu de leurs adresses dans l’ordre d’annonce ; Échap le ferme. La palette propose « Ouvrir le serveur de dev dans un navigateur · adresse » pour chaque serveur du pane actif. Seule une ligne qui annonce un serveur compte : `curl http://localhost:8080` ne propose rien. L’icône disparaît à la fin de la commande ou du shell.

Clavier et fenêtres : le Leader (et la touche qui le suit), Ctrl + Espace et les raccourcis directs de Tily tapés dans la page vont à Tily, jamais à la page ; toute autre touche va à la page. Un clic dans la page rend le pane actif ; un pane navigateur activé au clavier reçoit le focus. Un lien `_blank` ou un `window.open` sans dimensions s’ouvre dans un nouveau pane navigateur côte à côte, dans le même profil ; une fenêtre demandée avec des dimensions (popup de connexion type MSAL) s’ouvre dans une petite fenêtre qui partage la session.

Rien de l’interface ne pouvant se dessiner par-dessus la page (section 14), la page est figée (masquée et remplacée par sa capture) quand un menu, la palette ou un dialogue de Tily est ouvert, pendant le glisser d’un onglet, ou quand un élément de l’interface (infobulle, tiroir, notification) recouvre le pane ; elle réapparaît ensuite. Cliquer sur la page figée ferme le menu ouvert comme un clic ailleurs. Un pane navigateur jamais affiché depuis le lancement n’a pas démarré ; un onglet en arrière-plan garde sa page vivante et suivie.

Journal : pour chaque page démarrée, même quand son onglet n’est pas affiché, Tily garde les 1 000 derniers messages de console (journaux, avertissements, erreurs, exceptions et rejets de promesse non gérés, messages de sécurité ou d’obsolescence) et les 500 dernières requêtes réseau terminées (méthode, adresse, type, statut, durée, échec ; corps des réponses en erreur, 2 000 caractères au plus) ; chaque navigation ouvre un nouveau chargement. Le compteur de l’en-tête additionne les erreurs de console et les requêtes en erreur (statut 400 ou plus, échec réseau, requête bloquée ; pas une requête annulée) du chargement courant, même au-delà des tampons ; il disparaît à zéro, se met à jour au plus quatre fois par seconde et un clic ouvre les DevTools.

## 7. Terminal réel et shells

Chaque pane héberge un vrai terminal interactif. Le shell par défaut est zsh (`/bin/zsh -l`, shell de connexion) ; bash est disponible. Les chemins de zsh et bash sont configurables.

- Le profil habituel est chargé (`.zshenv`, `.zprofile`, `.zshrc`, `.zlogin`) avec ses alias, fonctions, plugins et prompt ; l’intégration de Tily passe par un `ZDOTDIR` dédié qui charge d’abord les fichiers de l’utilisateur, sans les modifier. Chaque nouveau terminal relit le profil à partir de l’environnement reçu par Tily à son lancement : une variable ajoutée, modifiée ou retirée du profil est prise en compte au terminal suivant, sans relancer Tily.
- Les fonctions et outils du profil restent utilisables (gestion des worktrees comprise), et tout programme s’exécute librement : le shell n’est jamais remplacé par un interpréteur limité.
- Sélection, copier/coller, défilement, couleurs, curseur, touches de contrôle, programmes plein écran et redimensionnement fonctionnent comme dans un terminal standard.
- Le dossier courant réel est suivi après chaque navigation, y compris par une fonction du profil, grâce à l’intégration shell de Tily (section 14) ; aucune variable WezTerm n’est simulée.

Un clic droit dans un terminal, ou la touche Menu, ouvre un menu contextuel : Copier (grisé sans sélection), Copier la sortie de la dernière commande, Coller, Tout sélectionner, Effacer l’historique de défilement, Split côte à côte, Split haut / bas, Agrandir le pane (ou Réduire le pane), Déplacer dans un nouvel onglet et Fermer le pane. Quand le programme du terminal suit la souris, le clic droit lui revient ; Maj + clic droit ouvre alors le menu.

« Effacer l’historique de défilement » (menu contextuel, ou palette pour le pane actif) supprime les lignes remontées au-dessus de l’écran, texte restauré au démarrage compris, et garde l’écran visible tel quel ; le texte enregistré du pane suit à l’enregistrement suivant. Pendant un programme plein écran, rien n’est effacé.

Alt + PgUp et Alt + PgDn (ou « Remonter à la commande précédente » et « Descendre à la commande suivante » dans la palette) font défiler le terminal actif jusqu’à la ligne de commande précédente ou suivante, avec une ligne de contexte au-dessus ; au-delà de la dernière, le terminal revient en bas, et sans commande plus haut il ne bouge pas. Les 500 dernières commandes terminées de chaque terminal zsh sont repérées, chaque repère étant recalé sur le texte de la commande si l’écran est redessiné. Dans un programme plein écran, ces touches restent au programme.

Cmd + F (ou « Rechercher dans le terminal » dans la palette) ouvre en haut à droite du terminal actif une barre de recherche dans tout son historique : la saisie surligne les occurrences au fil de la frappe, Entrée et Maj + Entrée passent à la suivante et à la précédente, la barre indique « 3 / 12 » ou « Aucun résultat », Échap la ferme et rend le focus au terminal. La recherche ignore la casse ; Alt + Entrée ouvre la recherche dans tous les terminaux avec le texte saisi.

Cmd + Maj + F (ou « Rechercher dans tous les terminaux… » dans la palette) ouvre un dialogue qui cherche dans l’historique de tous les terminaux de tous les workspaces. La saisie liste au fil de la frappe les lignes qui correspondent (200 au plus, avec le total des lignes et des panes), celles du pane actif d’abord puis les plus récentes de chaque pane, chacune avec le workspace, l’onglet et le dossier du pane. Options : Alt + C respecte la casse, Alt + W limite au mot entier, Alt + R lit la saisie comme une expression régulière (« Expression invalide » sinon). ↑ / ↓ déplace la sélection ; Entrée ou un clic rejoint le pane, fait défiler jusqu’à la ligne et la sélectionne ; Échap ferme. Une ligne coupée par le retour à la ligne du terminal compte pour une seule.

« Copier la sortie de la dernière commande » (menu contextuel, ou palette pour le pane actif) copie le texte affiché entre la ligne de la commande et l’invite suivante, sans l’une ni l’autre. Il s’appuie sur l’intégration shell de zsh (section 14) ; une Entrée sur une ligne vide garde la sortie précédente, et la commande lancée par Tily à la création d’un worktree est couverte. Sans commande terminée, avec une sortie sortie de l’historique ou vide, rien n’est copié.

Déposer des fichiers ou dossiers depuis le Finder sur un terminal y colle leurs chemins, protégés pour le shell (guillemets simples si un blanc ou un caractère spécial l’exige) et suivis d’une espace ; le pane devient actif. Un fichier sans chemin sur disque (vignette d’une capture d’écran) est d’abord enregistré dans un dossier temporaire de Tily, dont le chemin est collé : Claude Code y reconnaît une image. Glisser une ligne de l’arbre des fichiers sur un terminal y colle de même son chemin complet. Ailleurs dans Tily, le dépôt de fichiers ou de liens est refusé et n’ouvre jamais de fenêtre.

Coller un texte de plusieurs lignes (Cmd + V, Ctrl + Maj + V, Maj + Inser, menu « Coller », ou Ctrl + Entrée depuis les notes) dans un terminal dont le programme n’a pas activé le collage délimité (bracketed paste) demande confirmation : le dialogue « Coller N lignes ? » rappelle que chaque ligne s’exécute dès qu’elle arrive et montre les 8 premières lignes ; Entrée colle, Échap annule. Un seul saut de ligne final ne compte pas. Un programme qui a activé le collage délimité (Claude Code, Codex, éditeurs plein écran) reçoit le texte sans confirmation.

Le processus et l’historique sont préservés lors des changements de workspace. Si le shell est introuvable, échoue au démarrage ou se termine, ou si le dossier du pane a disparu, un message recouvre le pane, sans bascule silencieuse vers un autre shell : « Relancer » et « Choisir un shell » pour un shell arrêté, « Relancer dans le dossier de repli » et « Ignorer » pour un dossier disparu (le shell y tourne encore), et « Fermer le pane ». Tant qu’il est affiché, ce message reçoit le focus chaque fois que le pane devient actif : Entrée déclenche l’action par défaut (« Relancer », ou « Ignorer » pour un dossier disparu) et Tab parcourt les autres. Quand le message prend le focus alors qu’on tapait dans ce terminal, Entrée et Espace sont ignorés pendant 0,6 seconde ; rejoindre volontairement un pane qui affiche déjà un message n’est pas concerné. Le message d’un dossier disparu reste affiché jusqu’au choix, y compris à la restauration, où le shell démarre dans le dossier personnel.

Ctrl + clic ouvre un lien affiché dans un terminal, souligné au survol ; le clic simple reste réservé à la sélection et au placement du curseur. Sont reconnus les URL du texte et les hyperliens OSC 8. Seuls s’ouvrent, dans le navigateur par défaut de macOS et jamais dans Tily, les liens `http` et `https`, ainsi que les liens `file:///` vers un fichier local existant de type `.html`, `.htm`, `.pdf`, `.png`, `.jpg`, `.jpeg`, `.gif`, `.svg`, `.webp`, `.txt` ou `.md`, ouverts dans leur application par défaut ; tout autre schéma, fichier réseau ou type de fichier est ignoré.

Un chemin de fichier affiché est aussi un lien : absolu (`/Users/moi/dépôt/a.cs`, `~/app/index.js`) ou relatif avec un séparateur (`src/app.ts`, `../web/App.tsx`), éventuellement suivi d’une ligne et d’une colonne (`:12`, `:12:5`, `(42,17)`) ; un simple nom de fichier n’est lié que s’il porte une ligne. Ctrl + clic l’ouvre dans l’éditeur configuré, à la ligne et à la colonne pour la famille VS Code (`code`, `code-insiders`, `codium`, `cursor`, `windsurf`, par `-g`), au début du fichier pour les autres. Un chemin relatif part du dossier du pane ; un chemin `a/…` ou `b/…` de `git diff` absent tel quel est cherché sans ce préfixe ; un fichier absent n’ouvre rien. Un chemin absolu dont des dossiers contiennent des espaces (`/Users/moi/Projet T/src/a.cs(12,5)`) est lié en entier ; s’il n’existe pas, la partie qui suit chaque espace est essayée à son tour depuis le dossier du pane. Quand un dossier contient une extension suivie d’une espace (« a.ts and src », « Node.js Apps »), le lien s’arrête au premier chemin plausible et les chemins suivants restent liés à part, mais le Ctrl + clic ouvre le chemin long s’il existe tel quel. Ne sont pas liés : un nom ou chemin relatif avec espaces, les parties d’URL, les domaines (`www.exemple.com/…`, `hote.com:8080`) et la suite d’un chemin replié sur la ligne précédente ; les lettres accentuées font partie du chemin. L’éditeur reçoit chaque argument séparément, sans shell : un `&` ou un `$` d’un nom de dossier n’est jamais interprété.

Dans un pane où Tily détecte Claude Code ou Codex CLI, Maj + Entrée et Ctrl + Entrée insèrent un retour à la ligne dans le prompt au lieu de l’envoyer ; ailleurs, elles sont transmises telles quelles.

## 8. Palette et clavier

### Palette de commandes

Ctrl + P (modifiable) ouvre la palette « Commandes et navigation », qui recherche les commandes et les workspaces, onglets et panes. ↑ / ↓ déplace la sélection, Entrée exécute, Échap ferme.

- La sélection est marquée par un fond discret et reste visible au défilement ; modifier la requête la ramène au premier résultat.
- Sans résultat, « Aucun résultat. » s’affiche et Entrée ne fait rien.
- Souris et clavier conduisent à la même action.
- Les commandes de renommage ouvrent les éditeurs inline, sans formulaire modal supplémentaire.
- À la fermeture, le focus revient à l’élément d’origine ; une commande qui ouvre un terminal ou un éditeur inline donne le focus à ce nouveau champ.

Tant qu’une fenêtre est ouverte (palette, sélecteur de projets, paramètres, confirmation), Tab et Maj + Tab parcourent ses seuls éléments, en boucle : le focus ne rejoint jamais un terminal masqué derrière.

L’étoile d’une commande (clic ou Ctrl + Entrée) la marque comme favorite et la place en tête de la palette. Seules les commandes en portent une : ni les entrées de navigation, ni « Rejoindre », ni « Rouvrir l’onglet fermé ». Au plus 50 favoris ; au-delà, la palette demande d’en retirer un.

Quand plusieurs onglets d’un workspace portent le même nom, leurs entrées de navigation et celles de leurs panes précisent leur position : « repo (onglet 3) ». De même, deux workspaces homonymes sont distingués par leur position dans le panneau (« gd (workspace 3) ») dans la palette et dans les entrées « Déplacer vers » des menus d’onglet.

### Touche Leader

La touche Leader par défaut est **Cmd + K**, avec un délai d’expiration de **5 secondes** ; Ctrl + Espace démarre toujours aussi le Leader (macOS le réserve par défaut au changement de source de saisie). Après le Leader, la touche Leader elle-même est envoyée au terminal, Échap annule, et une touche non reconnue ou un Leader expiré rend la saisie au pane actif. Une séquence n’est consommée que si elle correspond à une commande.

Les raccourcis directs par défaut utilisent Ctrl + Maj + lettre et Alt + flèche. Ctrl + Maj + C et Ctrl + Maj + V copient et collent ; Ctrl + V seul part au terminal, comme dans Terminal.app, pour que Claude Code y colle l’image du presse-papiers. Un programme peut écrire dans le presse-papiers par OSC 52, jamais le lire : une demande de lecture reçoit un presse-papiers vide.

| Leader puis | Raccourci direct | Action |
| --- | --- | --- |
| P | Ctrl + P | Palette |
| T | Ctrl + Maj + T | Nouvel onglet |
| C | Ctrl + Maj + K | Nouvel onglet qui lance `claude` |
| V | Ctrl + Maj + D | Split côte à côte |
| H | Ctrl + Maj + H | Split haut / bas |
| W | Ctrl + Maj + W | Nouveau workspace |
| F | — | Sélecteur de projets (section 9) |
| N | — | Créer un worktree (section 10) |
| U | — | Navigateur côte à côte (section 6, « Panes navigateur ») |
| E | Ctrl + Maj + E | Fichiers du panneau de droite |
| G | Ctrl + Maj + G | Vue Git |
| O | Ctrl + Maj + O | Notes du workspace (section 4, « Notes du workspace ») |
| B | Ctrl + Maj + B | Masquer / afficher le panneau des workspaces |
| X | Ctrl + Maj + X | Fermer le pane actif |
| M | Ctrl + Maj + M | Agrandir / réduire le pane actif |
| = | — | Égaliser les panes |
| ! | — | Déplacer le pane dans un nouvel onglet |
| J | — | Fusionner l’onglet dans un autre |
| Z | Ctrl + Maj + Z | Rouvrir l’onglet fermé |
| A | Ctrl + Maj + A | Agent en attente suivant (section 11) |
| , | — | Paramètres |
| flèche | Alt + flèche | Aller au pane voisin |
| Maj + flèche | — | Échanger avec le pane voisin |
| PgUp / PgDn | Ctrl + Maj + PgUp / PgDn | Déplacer l’onglet à gauche / à droite |
| 1 à 9 | — | Onglet n du workspace actif (9 : le dernier ; absent : rien) |
| — | Ctrl + Tab / Ctrl + Maj + Tab | Onglet suivant / précédent, en boucle |
| — | Alt + PgUp / PgDn | Commande précédente / suivante (section 7) |
| — | Cmd + F / Cmd + Maj + F | Rechercher dans le terminal / dans tous les terminaux |

Le masquage du panneau des workspaces (WS-08) rend le focus au terminal s’il était dans le panneau ; l’affichage met le focus sur l’onglet actif du panneau. « Aller au panneau des workspaces », dans la palette, y amène le focus sans le masquer.

Les raccourcis directs et le Leader fonctionnent aussi hors d’un terminal (panneau des workspaces, graphe Git, explorateur), sauf dans un champ de saisie, un menu ou une boîte de dialogue ; la touche qui suit le Leader n’est jamais interceptée par l’élément qui a le focus. Exception : sur un onglet de la barre ou une ligne du panneau des workspaces qui a le focus, Alt + flèche déplace cet élément au lieu de changer de pane.

### Raccourcis modifiables

La section « Raccourcis clavier » des Paramètres liste toutes les commandes par groupe, avec un filtre (une croix le vide). Chaque ligne a deux colonnes, raccourci direct et touche après le Leader : un clic passe en capture, la combinaison tapée est assignée, Échap annule ; un bouton réinitialise la ligne. La touche Leader et son délai (1 à 60 s) se règlent en tête de section. Les changements sont des brouillons : Enregistrer les applique et les écrit dans `shortcuts.json`, qui ne garde que les écarts aux défauts.

L’hôte valide ces règles, que l’écran applique aussi pour répondre sans attendre :

- un raccourci direct passe par Ctrl, Alt ou Cmd, sauf touche de fonction (F1 à F24) ou Maj + touche non imprimable ;
- Ctrl + lettre et Alt + lettre sont acceptés, mais l’écran avertit, sans bloquer, que la combinaison n’arrivera plus au terminal et nomme ses usages connus (par exemple Ctrl + R : recherche dans l’historique de zsh, bash, Claude Code et fzf ; Ctrl + O : transcription dans Claude Code), ou le dit de façon générale ;
- sont réservés : Ctrl + C, Ctrl + Maj + C et V (copier, coller), Ctrl + Espace (Leader), Ctrl + Entrée et Maj + Entrée (retour à la ligne dans un agent), et les combinaisons de macOS Cmd + Q, W, H, M, C, V, X, A, Z, Cmd + virgule, Cmd + Tab, Cmd + Espace ;
- Ctrl + C, Ctrl + Maj + C et V et Cmd + Q ne peuvent pas servir de touche Leader ;
- après le Leader, la touche est seule (Maj au besoin), et 1 à 9 et Échap sont réservés ;
- une combinaison déjà prise est refusée en nommant la commande qui l’utilise.

Infobulles, menus, palette et aide du Leader affichent les raccourcis en vigueur. Les panes navigateur interceptent dans la page les combinaisons en vigueur. L’export des préférences porte les raccourcis (clé `shortcuts`, facultative à l’import : défauts si absente).

## 9. Sélecteur de projets

« Ouvrir un projet » cherche un dossier, pas du texte, au premier niveau du dossier des projets (`~/Developer` par défaut, réglable), sans le dossier `worktrees`, puis ouvre un nouveau workspace nommé comme le dossier, avec un premier terminal dedans ; les workspaces déjà ouverts ne sont pas détectés. ↑ / ↓ / Entrée / Échap.

Un projet qui contient un seul dépôt Git s’ouvre directement dans ce dépôt (sans dépôt : dans son dossier) ; avec plusieurs, une seconde liste propose ses dépôts, le dépôt par défaut du projet en tête, et « Parcourir… » ; Ctrl + Entrée ouvre le dépôt choisi et en fait le défaut du projet (section 10, « Dépôt source »).

Les dossiers de premier niveau du dossier des worktrees sont listés après les projets, avec la mention « worktree » ; en choisir un l’ouvre comme un projet. Un dossier des worktrees réglé ailleurs (section 10), ou mémorisé pour un projet, est listé de même et retiré de la liste des projets s’il s’y trouve.

Maj + Entrée, ou Maj + clic, ouvre le projet ou le worktree dans un nouvel onglet du workspace actif (sans workspace ouvert, comme Entrée) ; une ligne en bas du sélecteur rappelle les deux gestes. Le sélecteur « Ouvrir un worktree » (palette) accepte le même geste et rejoint un worktree déjà ouvert dans un terminal.

La dernière ligne, « Cloner un dépôt… », ouvre le formulaire de clonage, accessible aussi par la palette, le menu « … » du panneau des workspaces et le bouton « Cloner un dépôt ici… » de la vue Git hors d’un dépôt. Champs : adresse (HTTPS, SSH ou `git@hôte:chemin` ; le presse-papiers est proposé s’il contient une adresse), dossier de destination (dossier des projets, ou « Parcourir »), nom du dossier (déduit de l’adresse), options « Claude Code » et « pnpm install ». Cochée, « Claude Code » affiche un champ « Message » (premier message, facultatif, 4 000 caractères au plus). Le chemin final est affiché ; une destination existante est refusée. Ctrl + Entrée clone et ouvre le dépôt dans un nouveau workspace, Ctrl + Maj + Entrée dans un nouvel onglet du workspace actif. `git clone` s’exécute dans l’hôte ; sa progression s’affiche dans le formulaire et un échec y reste visible avec la sortie de `git`. Une fois cloné, les options lancent Claude Code et `pnpm install` comme à la création d’un worktree.

## 10. Actions contextuelles et worktrees

Les actions utilisent le **dossier du pane actif**, jamais un dossier unique du workspace.

| Action | Comportement |
| --- | --- |
| Copier le chemin | Copie le chemin courant réel. |
| Copier la branche | Copie la branche Git du pane ; hors dépôt ou en HEAD détachée, rien n’est copié. |
| Ouvrir dans l’éditeur | Ouvre le dossier dans l’éditeur configuré. |
| Ouvrir dans l’explorateur | Ouvre le dossier dans le Finder. |
| Split | Ouvre un terminal dans le même dossier, donc le même worktree. |

L’en-tête de chaque pane affiche le chemin du dossier (dossier personnel abrégé en `~`), sans la branche ; un clic copie le chemin complet, qui reste en infobulle, et le texte devient « Chemin copié ✓ » un instant. Le nom du shell n’y figure que s’il n’est pas zsh. La pastille de MR/PR est masquée sous 520 px de large ; sous 280 px, le menu « ⋯ » (Ouvrir dans l’éditeur, Ouvrir dans l’explorateur, aussi dans la palette) est masqué pour que Split et Fermer restent visibles. Dans la palette, l’entrée de chaque pane rappelle sa branche, qu’on peut taper pour le retrouver.

### Gestion des worktrees

Tily liste, ouvre, crée et supprime les worktrees Git en natif : étapes Git, ports de développement aléatoires, `pnpm install` et base de données répliquée (PostgreSQL sous Docker). Un worktree créé ou supprimé au terminal par `git worktree` est suivi par l’interface (contrat ci-dessous).

| Sujet | Comportement |
| --- | --- |
| Points d’entrée | Vue Git (section « Worktrees » des branches), palette, Leader puis N, et « Créer un worktree » du menu « … » du panneau des workspaces, qui fait choisir le projet source. Sur chaque ligne d’onglet du panneau, un bouton d’arbre affiché au survol crée un worktree du projet de l’onglet ; hors dépôt Git, il est grisé avec une infobulle. |
| Branche | Nouvelle branche depuis une base, ou branche existante, locale ou distante. |
| Dépôt source | Un projet n’est pas toujours un dépôt Git (« App Starter Kit » contient le dépôt `app-starter-kit`) : le formulaire cherche les dépôts du projet sur 3 niveaux et prend le dépôt par défaut du projet, sinon le premier trouvé ; la liste des dépôts trouvés et l’icône « Parcourir les dépôts » permettent d’en changer, et la case « Par défaut pour ce projet » en fait le nouveau défaut à la création. Depuis la vue Git, un onglet ou un pane, le dépôt de départ est celui du dossier. « Ouvrir un projet » partage ce dépôt par défaut (section 9). |
| Réglages | Dossier des worktrees (par défaut `worktrees` du dossier des projets) et base par défaut (`main`), dans les Paramètres. Si le dépôt n’a pas cette base, ni localement ni parmi les branches distantes récupérées, et qu’elle n’est ni un tag ni un commit, le formulaire propose `main` puis `master` ; la base réglée reste choisissable, et le fetch de la création la récupère si elle vient d’être poussée. |
| Options | « Claude Code », « pnpm install » et « Répliquer la base », cochées par défaut. Avec « Claude Code », `claude` démarre dans le premier pane, avec le texte du champ « Message » en premier message (facultatif, 4 000 caractères au plus, sauts de ligne changés en espaces ; Ctrl + Entrée crée le worktree), et `pnpm install` tourne dans un pane en dessous ; sinon `pnpm install` tourne dans le terminal du workspace. |
| Ouverture | Nouveau workspace, ouvert dès que le dossier existe ; la base est répliquée en parallèle. |
| Suppression | La confirmation montre le dossier, la branche avec « Garder », les onglets et panes concernés (agents actifs signalés) avec « Fermer ces onglets et panes » (cochée) et « Supprimer la réplique » de la base. |
| Cycle de vie | Jamais d’ouverture ni de fermeture automatique : seulement proposer. |

Le dossier des worktrees peut être choisi par projet. Le formulaire propose le dossier mémorisé pour le projet, sinon celui des Paramètres ; il affiche le dossier final, modifiable par le crayon (saisie ou sélecteur), le nom `<projet>-<branche>` restant calculé. La case « Mémoriser pour <projet> » n’apparaît, cochée, que si le dossier saisi diffère du dossier proposé ; la création réussie retient alors ce dossier pour le projet et tous ses dépôts (choisir le dossier des Paramètres oublie la surcharge). Les dossiers mémorisés sont listés dans les Paramètres, sous le dossier des worktrees, avec « Retirer », appliqué à l’enregistrement.

Le formulaire affiche le dossier cible calculé par l’hôte (`<dossier des worktrees>/<projet>-<dernier segment de la branche>`) et refuse un dossier existant, un nom de branche invalide ou une branche déjà utilisée par un autre worktree. Une nouvelle branche part de `origin/<base>` après un fetch, sans branche suivie (un push la publiera sous son propre nom) ; une branche distante crée une branche locale qui la suit. Les ports sont remplacés par des ports libres aléatoires dans les fichiers de configuration connus (Vite, `package.json`, Docker Compose, `.env`, générateur de routes), à la racine ou sous `client/`. Un échec Git arrête la création et reste affiché dans le formulaire ; un échec des ports, de `pnpm install` ou de la base ne l’arrête pas. « Ouvrir » un worktree rejoint un pane qui s’y trouve déjà, sinon ouvre un workspace.

La suppression refuse le dépôt principal, puis déplace aussitôt le dossier dans une corbeille cachée de son dossier parent (s’il ne peut pas l’être, le worktree reste intact et le dialogue propose « Réessayer » avec, quand ils sont identifiables, les processus en cause), fait un prune, supprime la base répliquée (jamais une base identique à celle du dépôt principal) et la branche, sauf si elle est gardée ou si HEAD est détachée. Les fichiers sont ensuite effacés en arrière-plan. Les créations et suppressions demandées pendant une opération sont exécutées dans l’ordre.

**Contrat de synchronisation.** Après un `git worktree add` tapé au terminal, le pane qui a exécuté la commande devient la source de vérité pour le dossier courant et le contexte Git ; l’interface met à jour le workspace ou l’onglet associé sans créer de doublon. Après un `git worktree remove`, les panes dont le dossier n’existe plus affichent le message de dossier disparu (section 7), avec un dossier de repli. L’interface ne rejoue pas ces commandes et ne supprime jamais un workspace sans action de l’utilisateur.

### Gestion visuelle de Git

La vue Git pilote le dépôt ou le worktree du pane actif sans taper de commande. Elle occupe l’onglet « Git » du panneau de droite, à côté de « Fichiers » et « Notes » : le bouton de la barre d’onglets ouvre le panneau sur sa dernière vue, mémorisée par onglet avec son ouverture, et disparaît tant que le panneau est ouvert (sa croix le ferme). « Afficher / masquer Git » (palette, Leader puis G, Ctrl + Maj + G) ouvre la vue Git, y bascule depuis une autre vue, ou ferme le panneau et rend le focus au terminal. Hors dépôt, la vue affiche « Aucun dépôt Git » et propose « Initialiser un dépôt Git ici » (`git init`, le nouveau dépôt s’affiche aussitôt) et « Cloner un dépôt ici… ». Elle se met à jour en direct, y compris après une commande tapée au terminal ou lancée par un agent.

Fonctions : commit, amend, push, pull, fetch, merge, rebase non interactif, cherry-pick, revert, reset vers un commit, création, checkout, renommage et suppression de branches (locales et distantes), stash, tags, stage et unstage par fichier, chunk ou ligne, résolution de conflits. Le rebase interactif est hors périmètre.

**Graphe.** Ouvrir la vue Git affiche, à la place des terminaux de l’onglet et sous la barre d’onglets, un graphe de l’historique avec le focus. Colonnes « Branche / Tag », « Graphe », « Message », « Auteur » et « Date » : largeur réglable à la souris ou au clavier, « Auteur » et « Date » masquables par un clic droit sur l’en-tête, réglages mémorisés dans la session. Quand la place manque, Date puis Auteur sont masqués à l’affichage pour laisser au moins 200 px au message, sans changer le réglage.

- Les étiquettes de branches et de tags sont reliées à leur commit ; une branche locale et sa branche distante sur le même commit partagent une étiquette, la branche courante porte une coche. Toutes les étiquettes d’un commit sont affichées côte à côte tant que la colonne est assez large, sinon les dernières se replient derrière « +N » : au survol, elles se déplient sous la ligne et s’utilisent comme les autres (clic droit, double-clic, glisser). La teinte dépend du type : couleur de la voie pour une branche locale, fond neutre et icône de nuage pour une branche distante seule, ambre pour un tag. Un commit pas encore poussé porte une petite flèche vers le haut après son message.
- Chaque nœud est une pastille aux initiales de l’auteur (aucune photo, aucun accès réseau), de la couleur propre à l’auteur (dérivée de son adresse) et cerclée de la couleur de sa voie, plus épaisse sur HEAD ; la colonne « Auteur » reprend la même pastille. La couleur d’une voie suit sa branche (`main` et `master` en bleu d’accent, les autres d’après leur nom) et ne change ni avec la pagination ni avec la bascule « Toutes / Courante ». Les voies bifurquent par des coins arrondis, les merges sont un anneau creux, et la date est relative (« il y a 2 h », date complète en infobulle). Une ligne « // WIP » en tête, reliée en pointillés à HEAD, annonce les fichiers ajoutés, modifiés, supprimés ou en conflit et l’opération en cours ; chaque stash est un nœud pointillé rattaché à son commit de départ.
- Toutes les branches sont montrées par défaut ; la bascule « Courante » limite à la branche courante et à sa branche distante suivie. Les commits se chargent par pages de 200 au défilement.
- Échap ou la croix ferme le graphe et rend les terminaux sans fermer le panneau ; il réapparaît à la prochaine ouverture de la vue Git.
- « Rechercher un commit dans le graphe… » (palette, quand l’historique est chargé, ou loupe de la barre du graphe) cherche dans les commits déjà chargés par message, SHA, auteur, adresse, nom de branche ou de tag ; Entrée sélectionne le commit, le centre et affiche son détail.

**Colonne des références.** À gauche du graphe, une colonne repliable et redimensionnable liste les branches locales (avance et retard), les branches distantes par dépôt distant, les tags, les stash et les worktrees. S’il reste moins de 400 px au graphe, elle est repliée à l’affichage ; son bouton dans la barre du graphe l’affiche quand même. Un clic amène au commit ; un double-clic fait le checkout de la branche, ou un pull sur la branche courante (si elle suit une distante) ou sur sa branche distante suivie ; le double-clic sur une étiquette du graphe fait de même. Ctrl + clic, Maj + clic, Maj + flèches et Ctrl + A sélectionnent plusieurs références, même de sections différentes : le clic droit propose de les supprimer après une seule confirmation (qui signale les branches sans merge et les distantes) ou de copier leurs noms, et Suppr supprime la sélection ; « Annuler » restaure ensuite branches, tags et stash locaux.

**Glisser-déposer.** Glisser une branche sur la branche courante, ou la branche courante sur une autre, propose un merge ou un rebase ; glisser une branche, locale ou de `origin`, sur une branche de `origin` propose aussi de créer une MR/PR de la première vers la seconde.

**Menus contextuels.**

| Élément | Actions |
| --- | --- |
| Commit | Checkout, push des branches qu’il porte sans checkout, push de la branche courante jusqu’à ce commit, créer une branche ou un tag, cherry-pick, « Revert sur « branche courante » », merge, rebase, reset soft, mixed ou hard. |
| Branche | Checkout, push, merge, rebase, aller au commit, renommer, supprimer, supprimer la branche distante. |
| Tag | Push, supprimer. |
| Stash | Appliquer, appliquer et supprimer, supprimer. |
| Ligne WIP | Stage de tout, stash, créer une branche. |
| Fichiers modifiés (sélection multiple par Ctrl + clic, Maj + clic, Ctrl + A) | Ouvrir dans l’éditeur, stage, unstage, marquer résolu, stash des seuls fichiers choisis, abandonner, ajouter au `.gitignore`, copier les chemins ; Espace et Suppr agissent sur toute la sélection. |

Le revert (`git revert --no-edit`, par rapport au premier parent pour un merge) vaut aussi pour HEAD ; un conflit suit le parcours des autres opérations, et « Annuler » retire le commit de revert tant qu’il n’est pas publié.

**Panneau Git.** En tête : avance et retard sur la branche distante suivie (ou icône de branche non publiée), puis Fetch, Pull, Push (qui publie une branche sans amont), Annuler et Actualiser ; Fetch, Pull et Push sont des icônes, Pull et Push y ajoutant le nombre de commits en retard ou en avance. Le panneau montre le détail de la ligne choisie dans le graphe :

- ligne WIP : conflits, fichiers Staged puis Unstaged (chaque section se replie par la flèche de son en-tête), en tête, le nombre de fichiers modifiés (pas de titre « Modifications ») ; message de commit avec son compteur de caractères du sujet (« n/72 », orangé au-delà) et un bouton gitmoji (un clic place le gitmoji au début du message, en remplaçant celui qui y est), case « Amend », « Commit » (Ctrl + Entrée) et « Commit et push » (Ctrl + Maj + Entrée) ;
- commit : sujet et corps du message, SHA copiable, auteur (avatar d’initiales), date, parents cliquables (« Parent » ou « Merge de » : un clic sélectionne le commit dans le graphe), nombre de fichiers modifiés avec le total des lignes ajoutées (+) et supprimées (−), bascule liste / arbre (mémorisée jusqu’à la fermeture de Tily ; l’arbre regroupe les dossiers, en fusionnant les chaînes à enfant unique) ; chaque fichier porte sa lettre d’état et ses compteurs +/− (absents pour un fichier binaire) ;
- stash : les mêmes informations et ses actions.

Sous les modifications, la section des MR/PR est décrite plus bas.

**Diff.** Le diff d’un fichier s’affiche dans un volet large par-dessus le graphe ou les terminaux, coloré selon le langage (déduit de l’extension, ligne par ligne), ajouts et suppressions signalés par leur fond et leur signe ; il suit le fichier choisi, se recharge quand le fichier change et se ferme par Échap ou la croix. ↑ / ↓ dans la liste des fichiers modifiés ouvrent directement le diff du fichier atteint ; un stage ou un unstage (Espace ou boutons) passe au fichier suivant du même groupe, ou au précédent en fin de groupe.

- « Copier le diff », en tête du volet, copie le diff tel que Git le produit (en-tête `diff --git` avec renommage, création ou suppression, `--- a/…`, `+++ b/…`, chunks `@@`, CR conservés), applicable par `git apply`, pour un fichier Unstaged, Staged, d’un commit ou d’un stash ; grisé pour un fichier binaire, un diff tronqué à l’affichage ou un fichier qui n’est pas en UTF-8.
- Dans un diff Unstaged ou Staged, Ctrl + clic sur le texte d’une ligne ouvre le fichier dans l’éditeur à cette ligne (numérotation de la nouvelle version ; sans effet sur une ligne supprimée ; sans ligne pour un diff Staged d’un fichier qui a aussi des modifications Unstaged).

**Stage partiel.** Le diff d’un fichier Unstaged ou Staged, fichier non suivi compris, permet de choisir des chunks ou des lignes : Stage et Abandonner dans un diff Unstaged, Unstage dans un diff Staged. L’abandon demande confirmation et « Annuler » le défait. Le stage partiel d’un fichier non suivi l’ajoute à l’index avec les seules lignes choisies.

- La sélection se fait dans la gouttière des numéros, le texte restant sélectionnable : clic, Maj + clic pour une plage, Ctrl + clic pour ajouter ou retirer une ligne, glisser ; un clic sur l’en-tête d’un chunk le choisit en entier.
- Clavier : ↑ / ↓ passent de ligne modifiée en ligne modifiée, Maj + ↑ / ↓ étend le choix, Ctrl + ↑ / ↓ choisit le chunk précédent ou suivant, Ctrl + A toutes les lignes modifiées, Espace fait le stage ou l’unstage, Suppr abandonne, Échap efface le choix puis, au second appui, ferme le volet.
- Un bouton encadré « + » vert (Stage) ou « − » rouge (Unstage) apparaît au survol d’une ligne modifiée et sur la ligne courante ; il agit sur cette ligne, ou sur toute la sélection si elle en fait partie. Le même bouton, toujours visible, est en tête de chaque chunk, suivi de son bouton Abandonner ; une barre flottante en bas du diff annonce le nombre de lignes choisies et leurs actions.
- Pas de sélection sur un fichier renommé, binaire, trop volumineux ou dans le diff d’un commit. L’hôte refuse une sélection si le diff a changé depuis son affichage, ou si Git ne sait pas l’appliquer seule (par exemple autour d’une fin de fichier sans retour à la ligne), en invitant à y ajouter les lignes voisines ou le chunk entier.

**Confirmations et annulation.** Demandent confirmation : suppression d’une branche distante ou d’une branche sans merge, reset hard, abandon de modifications, suppression d’un stash, abandon d’une opération en cours et push forcé. « Annuler » défait la dernière opération faite depuis Tily : commit, amend, merge, pull, rebase, cherry-pick, revert, reset (les modifications effacées par un reset hard sont restaurées), checkout, création, suppression et renommage de branche, tags, stash, suppression d’un stash et abandon de modifications. Il est refusé, raison en infobulle, si le dépôt a changé depuis ou si un push a publié les commits, ne couvre pas l’application d’un stash et n’est pas conservé à la fermeture de Tily.

**Conflits.** Un conflit ramène le panneau sur la ligne WIP avec une bannière « Terminer » / « Abandonner » ; « Marquer résolu » demande confirmation si le fichier contient encore des marqueurs. Un clic sur un fichier en conflit ouvre le résolveur dans le tiroir de la vue (son menu contextuel propose aussi « Ouvrir dans l’éditeur ») :

- fichier texte de moins de 2 Mo : deux colonnes (version courante, version entrante) au-dessus d’un résultat éditable, alignées bloc à bloc depuis l’ancêtre commun ; chaque bloc en conflit porte une case par côté et chaque ligne une case, une sélection de plusieurs lignes se coche d’un geste ; F7 et Maj + F7 passent au conflit suivant ou précédent ;
- « Enregistrer et marquer résolu » (Cmd + S) écrit le résultat en gardant l’encodage et les fins de ligne puis l’indexe ; refusé tant qu’un conflit n’est pas traité ; confirmation si le fichier a changé sur le disque depuis l’ouverture ou si le résultat contient encore des marqueurs, et pour fermer ou changer de fichier avec des choix non enregistrés ;
- les noms des côtés suivent l’opération (merge, rebase, cherry-pick, revert) ; « Garder la version courante » et « Garder la version entrante » remplacent tout le fichier après confirmation ; pour un fichier binaire, trop gros ou supprimé d’un côté, seuls ces choix (et la suppression) sont proposés ;
- une fois le fichier résolu, le tiroir passe au conflit suivant ou se ferme.

**Push refusé.** Une bannière propose « Pull » ou « Forcer le push… », toujours avec `--force-with-lease` et après confirmation, refusé si la branche distante a changé depuis le dernier fetch.

**Fetch automatique.** Ouvrir la vue Git lance `git fetch --all`, y compris au démarrage si elle était ouverte, puis à chaque passage du pane actif à un autre dépôt, au plus une fois toutes les 5 minutes par dépôt (un fetch manuel compte). Ce fetch est discret : la barre de progression s’affiche, mais aucun message de réussite ni d’erreur ; un dépôt sans dépôt distant est ignoré. Les opérations qui échangent avec le dépôt distant du même dépôt (push, pull, fetch, suppression de branches distantes, push d’un tag, commit et push) attendent sa fin, 2 minutes au plus ; les autres ne l’attendent pas. Réglage « Fetch automatique » (Paramètres, « Projets et Git », activé par défaut).

L’hôte exécute le `git` installé avec des arguments séparés, sans composer de ligne de commande, et respecte la configuration, les hooks et le gestionnaire d’identifiants de l’utilisateur ; la sortie d’une commande refusée, hooks compris, s’affiche dans la vue.

Les libellés gardent les termes Git anglais, invariables : Push, Pull, Fetch, Stash, Stage et Unstage (fichiers Staged et Unstaged), Merge, Rebase, Amend, Checkout, Cherry-pick, Revert. Les phrases restent en français et emploient ces termes comme des noms, par exemple « 3 commits à push ».

### MR/PR GitHub et GitLab

Sous les modifications de la vue Git, une section repliable « Pull requests » (GitHub) ou « Merge requests » (GitLab) liste les MR/PR **ouvertes** du projet, chargées dès l’affichage de la vue. Le remote `origin` détermine l’hébergeur (GitHub, GitLab.com, ou instance GitLab auto-hébergée déclarée dans la configuration de `glab`). Tily s’appuie sur `gh` et `glab` déjà installés et connectés (`brew install gh` / `brew install glab`, puis `gh auth login` / `glab auth login`) et ne gère aucun jeton. Les CLI sont cherchés dans le `PATH` puis dans `/opt/homebrew/bin`, `/usr/local/bin` et `~/.local/bin` ; s’ils manquent, la section affiche l’erreur en français avec la commande d’installation.

Chaque ligne montre le titre, la référence, les branches source et cible, la date de mise à jour, l’état de revue, les labels et les assignés. Un clic ouvre la MR/PR dans le navigateur par défaut, Maj + clic dans un pane navigateur de Tily. La MR/PR de la branche courante passe en tête. Un champ de recherche (titre, numéro, auteur, branche) et des filtres Labels et Assignés (« Moi » en tête) réduisent la liste ; une icône ouvre la page de toutes les MR/PR de l’hébergeur, une autre actualise. Au plus 100 MR/PR sont chargées ; la liste signale quand elle est tronquée.

Une pastille « PR #12 » ou « MR !12 », dans l’en-tête des panes et dans la section, ouvre la MR/PR de la branche ; sa couleur reflète l’état de revue (approuvée, modifications demandées, revue requise, brouillon). Les résultats sont mis en cache 60 secondes.

Quand la branche peut recevoir une MR/PR (forge reconnue, branche autre que la base), la création passe par le bouton « + » de la section, la palette (« Créer une PR… ») ou le menu contextuel d’une branche locale ou de `origin`. Le formulaire propose : branches source et cible (cible par défaut : base des worktrees ou branche par défaut de `origin`), nombre de commits d’avance, avertissement si une MR/PR existe déjà depuis la branche, titre et description (sujet du commit unique, sinon nom de branche ; gabarit `.github/pull_request_template.md` ou `.gitlab/merge_request_templates/Default.md` s’il existe, sinon corps du commit ou liste des sujets), reviewers, assigné (soi-même par défaut), labels et brouillon. Si la branche n’est pas publiée ou est en avance, « Pousser la branche avant de créer » est cochée, une icône « i » indiquant combien de commits restent à pousser. Ctrl + Entrée crée, Échap ferme ; les listes se rafraîchissent ensuite.

Une MR/PR ouverte se modifie par le crayon affiché au survol de sa ligne, le crayon à côté de la pastille, le menu contextuel de la ligne ou de la pastille (« Modifier la PR #12… », « Ouvrir dans le navigateur », « Ouvrir dans un pane navigateur ») et la palette (« Modifier la PR #12… », sur la branche qui la porte). Le formulaire est celui de la création, pré-rempli : la branche source est figée, « Enregistrer » ne s’active que si un champ a changé, et seuls les champs modifiés sont envoyés. Les autres assignés sont conservés tant que l’assigné principal ne change pas, ce que le formulaire indique. « Fermer la PR » demande un second clic de confirmation. Les listes se rafraîchissent après l’enregistrement.

## 11. Attention, agents et notifications

Les activités de **Claude Code** (`claude`) et de **Codex CLI** (`codex`) se rattachent à leur pane pour montrer où une intervention est nécessaire.

| État | Signification |
| --- | --- |
| En cours | Une intégration indique une activité en cours. |
| En attente | Une réponse ou une autorisation de l’utilisateur est nécessaire. |
| Terminé | L’activité suivie est terminée. |
| En erreur | L’activité a rencontré une erreur identifiée. |
| Inconnu | L’état ne peut pas être déterminé de manière fiable. |

- L’icône d’état d’un onglet figure une seule fois : sur sa ligne dans le panneau des workspaces quand le workspace est déplié, sinon dans la barre d’onglets du haut. La ligne d’un workspace n’affiche pas d’état.
- Un clic sur une indication d’attention rejoint le workspace, l’onglet et le pane correspondants.
- L’arrivée d’un état n’interrompt jamais la saisie et ne change pas de workspace.
- Un processus existant ne prouve ni un travail ni une attente ; à la restauration d’une session, les états des anciens processus ne sont pas restaurés comme vivants.
- Un pane qui arrive dans une fenêtre (lancement, onglet reçu d’une autre fenêtre) y apporte son état sans le notifier : seul un changement observé ensuite est signalé, une seule fois par événement.

Chaque agent en attente affiche une carte en bas à droite (workspace › onglet, raison, durée d’attente mise à jour toutes les 30 secondes), de l’attente la plus ancienne à la plus récente ; un clic rejoint le pane, la croix ignore la carte. Dans la palette, chaque entrée « Rejoindre » indique la même durée (« depuis 3 min »), mesurée depuis la réception de l’état, dans le même ordre.

Leader puis A, Ctrl + Maj + A ou « Rejoindre l’agent en attente suivant » (palette) rejoint le pane en attente qui suit le pane actif dans cet ordre, tous workspaces confondus et en boucle ; sans agent en attente, rien ne change.

Fin d’une commande longue dans zsh ou bash : l’intégration shell (section 14) annonce la durée et le succès de chaque commande terminée. Si la commande a duré au moins 10 secondes et que son onglet n’est pas affiché, l’onglet porte, dans la barre d’onglets et le panneau des workspaces, une coche (réussite) ou une croix rouge (échec) avec la durée en infobulle, sauf si un état d’agent occupe déjà cette place ; la même indication (échec d’abord) figure sur la ligne d’un workspace replié et sur son nom dans l’en-tête quand le panneau est masqué. Afficher l’onglet l’efface. Si Tily n’est pas la fenêtre active, une telle fin, même dans l’onglet affiché, fait rebondir l’icône de Tily dans le Dock si le réglage correspondant est coché. Ni notification macOS, ni son, ni changement de focus.

Effets visuels : l’attente et la fin d’un agent peuvent chacune jouer un effet plein écran, réglé dans Paramètres › Notifications (« Aucun » par défaut), avec une couleur et un bouton « Tester » qui n’enregistre rien. Quinze effets : anneau de validation, pilule flottante, bordure, onde, bannière « TERMINÉ » ou « EN ATTENTE », rayons, comètes, laser, stroboscope, glitch, secousse, confettis, feux d’artifice, pluie de code et hyperespace. L’effet se joue une fois par transition observée (fin sans interruption ou attente nouvelle), jamais quand le système demande de réduire les animations, et passe sous les panes navigateur.

**Intégrations.** Claude Code et Codex CLI sont suivis par leurs hooks, que Tily installe séparément depuis les Paramètres (section « Agents et MCP »). Codex n’exécute un nouveau hook qu’après son approbation par l’utilisateur (commande `/hooks` de Codex) ; sans hooks approuvés, Codex CLI n’est reconnu que par son processus. Ses hooks signalent le début de session (état inconnu), un prompt envoyé et un outil terminé (en cours), une demande d’autorisation (en attente, avec l’outil et sa commande), la fin d’un tour (terminé, avec son dernier message), une interruption (terminé, « Interrompu. ») et la fin de session. Tant qu’un état ne peut pas être établi, « État inconnu » s’affiche plutôt qu’une activité déduite du seul processus.

### Pilotage par Claude Code (MCP)

Un agent lancé dans un pane lit la sortie de n’importe quel pane, retrouve les commandes en échec, attend qu’un serveur soit prêt et organise workspaces, onglets, panes et worktrees, sans que l’utilisateur serve de presse-papier.

- Transport : l’exécutable stdio `tily-mcp`, livré à côté de Tily, est déclaré une seule fois comme serveur MCP `tily` au niveau utilisateur de Claude Code (`~/.claude.json`). Il retrouve son instance par `TILY_DATA_DIR`, hérité du pane, et lui parle par une socket Unix propre à cette instance et réservée au compte macOS courant ; rien n’écoute sur le réseau, et une seconde instance de Tily sur le même dossier de données est refusée. Lancé hors de Tily (sans `TILY_PANE_ID`), il ne déclare ni outil ni instruction ; un appel reçoit une erreur en français.
- Activation : Paramètres › « Agents et MCP », champ « Serveur MCP », avec « Activer » et « Désactiver ». Activer déclare le serveur ; désactiver le retire de la configuration de Claude Code et ferme le canal ; les autres réglages et serveurs du fichier sont conservés. Une déclaration qui pointe vers une autre copie de Tily compte comme activée et peut être remplacée par « Activer ici » ; un serveur `tily` qui n’est pas celui de Tily n’est jamais écrasé.
- Source de la sortie : le texte rendu par le terminal dans l’interface, avec les repères de commande. Un pane jamais affiché depuis le lancement de Tily n’a pas démarré et sa lecture répond par une erreur ; un onglet ou un split créé par l’agent avec une commande devient l’onglet affiché, ce qui démarre son terminal.
- Succès d’une commande : connu pour zsh et bash ; « inconnu » pour les autres programmes.

| Outil | Rôle | Garde-fou |
| --- | --- | --- |
| `tily_layout` | Arborescence workspaces → onglets → panes : identifiants, noms, dossier, branche, shell, état d’agent, pane démarré ou non ; pane appelant et éléments affichés marqués ; panes navigateur avec `kind: "browser"`, adresse, titre, largeur et nombre d’erreurs. | libre |
| `tily_read_pane` | Texte rendu d’un pane : N dernières lignes, ou sortie de la dernière commande. | libre |
| `tily_commands` | Commandes terminées : commande, durée, succès, dossier, extrait de sortie ; filtre « échecs seulement ». | libre |
| `tily_wait_for` | Attend un texte (`Now listening on`, `ready in`) ou la fin d’une commande, avec un délai maximal. | libre |
| `tily_open_workspace`, `tily_new_tab`, `tily_split`, `tily_focus`, `tily_rename` | Organisation ; un workspace, onglet ou split créé peut lancer une commande. | libre |
| `tily_run`, `tily_interrupt` | Écrire une commande ou envoyer Ctrl + C dans un pane. | libre dans un pane de l’agent, confirmation sinon |
| `tily_close` | Fermer un pane ou un onglet. | libre si le pane est à l’agent et inactif, confirmation sinon |
| `tily_worktrees`, `tily_create_worktree` | Lister et créer (ports, `pnpm install`, base répliquée, Claude Code). | libre |
| `tily_remove_worktree` | Suppression avec le dialogue de l’interface. | confirmation |
| `tily_browser_open`, `tily_browser_resize` | Ouvrir un pane navigateur (côte à côte, en dessous ou en onglet) sur une adresse ; largeur mobile ou desktop (section 6, « Panes navigateur »). | libre, même sur un navigateur ouvert par l’utilisateur |
| `tily_browser_navigate`, `tily_browser_reload` | Naviguer et recharger en attendant la fin du chargement. | libre sur un navigateur créé par Claude, confirmation sur un navigateur ouvert par l’utilisateur |
| `tily_browser_console`, `tily_browser_network` | Console (niveau minimal, depuis le dernier chargement) et requêtes réseau terminées (échecs seulement sur demande). | libre |
| `tily_browser_screenshot` | Capture PNG de la page, pleine page sur demande. | libre |
| `tily_browser_snapshot`, `tily_browser_wait_for` | Éléments interactifs visibles (référence `eN`, rôle, nom, état) ; attente d’un texte, d’un élément ou d’une adresse (10 s par défaut, 30 s au plus). | libre |
| `tily_browser_click`, `tily_browser_type`, `tily_browser_press`, `tily_browser_select`, `tily_browser_evaluate` | Clic, saisie, touche, option d’une liste native, JavaScript. | libre sur un navigateur créé par Claude, confirmation sur un navigateur ouvert par l’utilisateur |

**Lecture.** `tily_read_pane` rend par défaut les 100 dernières lignes (2 000 au plus), lignes repliées recollées, 40 000 caractères au plus (les derniers, réponse marquée tronquée) ; un programme plein écran rend son écran. Chaque pane garde ses 100 dernières commandes terminées avec leur dossier. `tily_commands` rend les 20 plus récentes par défaut (100 au plus), de tous les panes démarrés ou d’un seul, chacune avec ses 20 dernières lignes de sortie, plus les commandes en cours et les panes dont le shell ne signale pas ses commandes. `tily_wait_for` attend 60 secondes par défaut, 300 au plus ; le texte (casse ignorée, expression régulière sur demande) est cherché dans la sortie de la commande en cours depuis son lancement, sinon dans ce qui suit l’invite (zsh) ou dans l’écran visible (autres shells), puis dans tout ce qui s’affiche ensuite. L’attente s’arrête aussi quand la commande suivie ou le shell se termine, ou quand le pane est fermé, et rend la fin de l’écran ; sans texte, elle attend la fin de la commande en cours (zsh uniquement).

**Organisation.** Les onglets et panes créés par un agent lui appartiennent ; la propriété est enregistrée dans la session et survit au redémarrage, mais un onglet dupliqué par l’utilisateur ne lui appartient pas. La marque est une petite étoile sur l’onglet (barre d’onglets et panneau des workspaces) et « créé par Claude » dans l’en-tête du pane, avec en infobulle le workspace et l’onglet de l’agent. Un nouvel onglet s’ajoute par défaut à la fin du workspace de l’agent, dans son dossier ; un split s’ouvre dans le dossier et le shell du pane partagé, sans prendre le focus clavier. Sans commande ni demande d’affichage, un élément créé ne change pas ce que regarde l’utilisateur. Les chemins relatifs partent du dossier de l’agent ; un dossier absent est refusé. `tily_run` écrit une seule ligne, comme une frappe, refuse un pane dont le shell s’est terminé, qui affiche un programme plein écran ou dont une commande tourne déjà, et attend au plus 3 secondes que la commande démarre ou se termine. `tily_interrupt` attend au plus 3 secondes l’arrêt de la commande.

**Confirmations.** Le dialogue « Claude Code demande votre accord » cite l’agent (workspace et onglet), l’action, la cible (pane ou onglet, ouvert par l’utilisateur ou créé par Claude) et, s’il y a lieu, la commande à lancer ou ce qui tourne, en entier. Le focus est sur « Refuser » ; Entrée et Échap refusent ; « Autoriser » n’agit qu’après 0,6 seconde. Sans réponse en 2 minutes, la demande est refusée ; plusieurs demandes s’affichent l’une après l’autre ; l’icône rebondit dans le Dock (réglage `dockBounce`). Un refus revient à Claude comme une erreur en français. Un pane est occupé quand une commande suivie y tourne ou que l’hôte y voit des programmes actifs. Claude ne peut ni écrire dans son propre pane, ni l’interrompre, ni le fermer avec son onglet. Une fermeture autorisée ne repasse pas par la confirmation de fermeture de l’interface ; l’onglet se rouvre par Ctrl + Maj + Z.

**Navigateur.** Sans `pane`, un outil navigateur vise le dernier pane navigateur que l’agent a ouvert ou désigné, sinon son dernier pane navigateur dans la disposition, sinon le seul de son onglet ou de Tily ; s’il en reste plusieurs, il demande de préciser `pane`. `tily_browser_open` crée, à côté du pane de l’agent par défaut, un pane qui lui appartient, affiche son onglet sans prendre le focus clavier, puis charge l’adresse. Navigation et rechargement attendent la fin du chargement (30 s au plus) et rendent le statut HTTP, le titre et le nombre d’erreurs. La console rend les 50 derniers messages par défaut (500 au plus), du niveau « log » et au-delà par défaut ; le réseau les 50 dernières requêtes (500 au plus). La capture rend une image PNG (1440 × 900, ou 390 × 844 à l’échelle 2 en mobile ; largeur du pane par défaut ; pleine page jusqu’à 16 000 px), même si l’onglet n’est pas affiché, et peut aussi l’enregistrer dans un fichier `.png` d’un dossier existant (chemin relatif au dossier de l’agent). Un pane navigateur jamais affiché depuis le lancement répond par une erreur ; les outils des terminaux refusent un pane navigateur en renvoyant vers les outils navigateur. Fermer un pane navigateur suit les règles de `tily_close`.

`tily_browser_snapshot` numérote les éléments interactifs visibles (`e1`, `e2`…, 300 au plus, shadow DOM ouverts inclus, iframes exclues) sans modifier la page ; les références sont renumérotées à chaque snapshot et une référence périmée est refusée. Le clic est un vrai clic de souris au centre de l’élément, refusé si un autre élément le recouvre ; la saisie passe par l’insertion de texte du navigateur (champs contrôlés compris) et peut vider le champ ou valider par Entrée ; `tily_browser_press` accepte Enter, Tab, Escape, Backspace, Delete, Space, flèches, Home, End, PageUp, PageDown, lettres et chiffres, avec Ctrl, Alt, Shift ou Cmd ; `tily_browser_select` choisit une option par valeur ou libellé et émet `input` et `change` ; `tily_browser_evaluate` rend la valeur de l’expression, tronquée à 10 000 caractères. Une vue masquée est pilotée hors écran.

**Sécurité.** Un pane navigateur créé par un agent a sa propre session de navigation, vide et oubliée à la fermeture de Tily (cookies et stockage des panes de l’utilisateur inaccessibles) ; un agent ne peut pas y ouvrir de fichier local (`file:`, chemin absolu). Une commande d’agent (`tily_run`, `command` d’un workspace, d’un onglet ou d’un split) qui contient un caractère de contrôle ou invisible (retour arrière, échappement, caractère bidirectionnel, espace sans chasse) est refusée. `tily_wait_for` refuse un motif de plus de 200 caractères et une expression régulière à répétition imbriquée comme `(a+)+`. `tily_open_workspace`, `tily_new_tab`, `tily_split` et `tily_create_worktree` sont annoncés comme destructifs, puisqu’ils peuvent lancer une commande.

**Worktrees.** `tily_worktrees` liste les worktrees du dépôt d’un dossier (par défaut celui de l’agent) avec les panes ouverts dans chacun. `tily_create_worktree` suit les étapes du formulaire (dépôt du dossier, plan, création, ports, installation, base répliquée, Claude Code et son premier message) et ouvre le worktree dans un workspace de l’agent, affiché seulement si une installation ou Claude Code y démarre, ou sur demande ; `claude` et `prompt` lancent Claude Code dans le premier pane, `pnpm install` passant dans un pane en dessous ; il rend la main à la fin de la réplication, 10 minutes au plus. `tily_remove_worktree` ouvre le dialogue de suppression de l’interface, prérempli par l’agent (branche gardée ou non, base supprimée ou non) : il cite l’agent demandeur, met le focus sur « Annuler » et n’active « Supprimer » qu’après 0,6 seconde ; sans réponse en 2 minutes, la demande est refusée. Le dépôt principal et le worktree où tourne l’agent ne se suppriment jamais par ce biais.

## 12. Sauvegarde, fermeture et restauration

### Données à retrouver

- Workspaces et onglets (noms, ordre) et note de chaque workspace.
- Splits (orientation, proportions), panes actifs, dossiers courants et shells.
- Adresse et largeur de chaque pane navigateur ; les sessions de ses pages restent dans son profil (section 6, « Panes navigateur »).
- Texte des terminaux.
- Workspace et onglet actifs, largeur du panneau, panneau visible ou replié, groupes dépliés ou repliés.

La disposition est sauvegardée automatiquement pendant l’utilisation. À la réouverture, l’environnement est restauré avec des shells neufs : aucune commande n’est rejouée et aucun agent ni serveur ne survit à la fermeture. Le texte restauré est suivi du séparateur « Session restaurée — nouvelle session : ancien texte ci-dessus, aucun processus n’a été relancé ».

### Robustesse

- Écritures atomiques (écrites sur le disque puis renommées) et format de session versionné.
- Sauvegarde de la disposition regroupée 0,5 s après le dernier changement, et à la fermeture ; sauvegarde du texte périodique et indépendante.
- Un échec d’écriture laisse la session utilisable ; le texte non écrit est renvoyé à la sauvegarde suivante.
- Chaque enregistrement garde le précédent dans `session.previous.json`. Si `session.json` est illisible ou invalide (vidé par une coupure de courant, droits manquants), il est renommé `session.corrompu-<date>.json` et l’avant-dernier enregistrement est restauré s’il est valide, sinon une session initiale.
- Si le dossier d’un pane a disparu, le pane est conservé avec le message « Le dossier de ce pane n’existe plus. », son dossier de repli, « Relancer dans le dossier de repli », « Ignorer » et « Fermer le pane ».

Par défaut, 1 000 lignes conservées par pane, 256 Mio d’historique global et une sauvegarde du texte toutes les 30 secondes, réglables dans Paramètres › Terminaux. Les cinq derniers onglets fermés restent restaurables avec leur texte, même après redémarrage. La fermeture d’un pane, d’un onglet, d’un workspace ou de l’application arrête de force tous les processus concernés, après confirmation si un serveur, un agent ou un programme est actif ; si l’hôte ne dit pas en 3 secondes ce qui tourne, la confirmation est demandée pour tous les panes concernés.

## 13. Configuration exportable

| Ensemble | Contenu |
| --- | --- |
| Préférences exportables | Shells et leurs chemins, éditeur, dossier Projets, persistance du texte, notifications, Git, worktrees, mises à jour, apparence, raccourcis, terminaux. |
| État de session local | `session.json` : workspaces, onglets, dossiers, sélection, disposition, onglets fermés. |
| Historique local | Texte des terminaux, un fichier par pane. |

Tout est rangé dans `~/Library/Application Support/Tily` (ou le dossier de `TILY_DATA_DIR`). L’export écrit les préférences enregistrées (sans le texte des terminaux, la session ni les dossiers de worktrees propres à chaque projet) dans un fichier JSON de version 1. L’import refuse en français un fichier illisible, d’une autre version, incomplet (`shells`, `editor`, `persistence` et `projectsRoot` sont obligatoires ; les autres clés prennent leur valeur par défaut) ou invalide. Il remplit le formulaire sans rien écrire : Enregistrer **remplace** alors la configuration, sans fusion. Une valeur de persistance hors bornes est ramenée dans sa plage et chaque correction est signalée sous l’avis d’import.

L’écran Paramètres, dont l’en-tête affiche la version (« Paramètres · Tily x.y.z »), range ses réglages en neuf sections choisies à gauche (clic ou flèches haut et bas) : Shells et éditeur, Terminaux, Apparence, Raccourcis clavier, Projets et Git, Notifications, Agents et MCP, Mises à jour, Notes de version. Chaque réglage n’affiche que son libellé ; le détail est dans l’infobulle d’une icône ⓘ. États, avertissements et erreurs restent affichés ; un nombre hors bornes affiche ses bornes et, à l’enregistrement, ouvre la section Terminaux. Le pied propose Importer, Exporter et « Afficher les fichiers », qui ouvre dans le Finder le dossier des fichiers de réglages.

Un éditeur introuvable (chemin absent, ou commande absente du PATH, de `/opt/homebrew/bin`, `/usr/local/bin`, `/usr/bin`, `/bin` et `~/.local/bin`) est signalé par un avertissement, sans bloquer l’enregistrement.

Un clic hors de l’écran Paramètres le ferme seulement sans modification en cours ; sinon le pied indique « Modifications non enregistrées : Enregistrer, ou Annuler pour les abandonner. ». Échap et Annuler ferment toujours sans enregistrer. Il en va de même pour le formulaire « Créer un worktree » une fois un nom de nouvelle branche saisi.

### Mises à jour de l’application

Tily vérifie au démarrage puis toutes les 6 heures (désactivable dans Paramètres › Mises à jour, où « Rechercher maintenant » reste disponible) la dernière release publique du dépôt GitHub, hors brouillons et préversions. Une release n’est proposée que si le `.dmg` de l’architecture du Mac porte l’empreinte SHA-256 publiée par GitHub. La nouvelle version s’annonce par un bouton « Mise à jour x.y.z » dans l’en-tête, qui ouvre ses nouveautés.

Installation automatique (Paramètres › Mises à jour, « Installation », désactivée par défaut : l’empreinte SHA-256 vient de la même release GitHub que le `.dmg` et ne protège pas d’une release piégée) : une nouvelle version trouvée est téléchargée et vérifiée en arrière-plan ; le bouton de l’en-tête devient « Redémarrer pour x.y.z » et la version s’installe à la prochaine fermeture de Tily, sans le relancer. Désactivée, rien n’est téléchargé sans « Installer et redémarrer ».

La fenêtre de mise à jour liste les notes de toutes les versions publiées depuis l’installée, de la plus récente à la plus ancienne, chacune repliable avec sa date et un lien vers sa release, seule la plus récente dépliée. Si cette liste ne peut pas être lue, elle affiche la section « Nouveautés » de la nouvelle version, ou toutes ses notes à défaut. La section « Installation », les blocs de code et le lien « Full Changelog » ne sont jamais affichés. Boutons : « Installer et redémarrer », « Voir sur GitHub », « Plus tard », et « Annuler le téléchargement » pendant le téléchargement.

« Installer et redémarrer » télécharge le `.dmg`, vérifie son empreinte, demande confirmation (« Arrêter et installer ») si des programmes tournent, ferme Tily, remplace `Tily.app` puis relance Tily, l’installation étant confiée à launchd pour survivre à la fermeture. Une copie qui ne peut pas se remplacer (hors de `Tily.app` ou dossier protégé en écriture) n’installe rien et renvoie vers la page des releases. Le déroulé est consigné dans `update.log`, dans le dossier de données.

La section « Notes de version » de Paramètres, ouverte aussi par « Notes de version… » dans la palette, liste toutes les versions publiées, de la plus récente à la plus ancienne, lues auprès de GitHub à la première ouverture : chacune est repliable, avec sa date, « Voir sur GitHub » et la mention « Installée » pour la version en cours ; seule la plus récente est dépliée et les notes sont rangées par intertitre. Pendant la lecture un indicateur s’affiche ; si GitHub est injoignable, l’erreur est suivie de « Réessayer ».

## 14. Architecture fonctionnelle et choix techniques

- **Interface** : navigation, édition inline, palette, arborescence et affichage des états.
- **Modèle de session** : identifiants stables, appartenance des onglets et panes, arbre de splits et sélection.
- **Moteur de terminal** : rendu, entrées clavier, sélection et historique.
- **Gestionnaire de processus** : lancement des shells, communication avec les terminaux, redimensionnement et fermeture des processus associés.
- **Intégration shell** : dossier courant fiable et configuration habituelle chargée.
- **Services locaux** : dossiers de projets, presse-papiers, éditeur, explorateur et contexte Git.
- **Adaptateurs d’agents** : conversion des événements des agents en états normalisés.
- **Persistance** : préférences, état de session, historique et récupération.

Les déplacements et changements de présentation agissent sur le modèle et la visibilité, jamais sur le cycle de vie des processus. Les identifiants retrouvent les éléments ; les noms les présentent.

### Pile technique

- **Hôte :** processus C# .NET 11 sans interface, publié pour `osx-arm64` et `osx-x64` : processus, services locaux, adaptateurs d’agents et persistance, avec des messages JSON ligne à ligne sur l’entrée et la sortie standard. Fenêtre, menus, dialogues natifs, notifications et vues web appartiennent à l’application Electron qui lance l’hôte.
- **Interface :** une vue web unique (React) héberge toute l’interface et un terminal xterm.js par pane (rendu WebGL, repli DOM). Les raccourcis sont interceptés dans xterm.js, jamais par des accélérateurs de menu.
- **Pseudo-terminal :** PTY Unix, lancé par un petit lanceur qui ouvre une session et attache le terminal de contrôle ; l’arbre de processus de chaque pane (descendants du shell et processus attachés à son terminal) est arrêté à la fermeture.
- **Dossier courant :** fourni par une intégration shell non intrusive (OSC 7 et fin de commande `OSC 6973` sous zsh et bash ; sous zsh, aussi début d’exécution et hauteur de l’invite), compatible avec Oh My Zsh et starship, sans imiter WezTerm. Le statut `$?` de la dernière commande est rendu au prompt d’origine.
- **Pont hôte / interface :** relayé par le processus principal d’Electron, avec contrôle de flux : l’interface accuse réception des caractères affichés et l’hôte suspend la lecture du PTY tant que le retard est trop grand.
- **Distribution :** build autonome (hôte .NET compilé en Native AOT, Electron embarqué) publiée dans une release GitHub en deux `.dmg`, `arm64` et `x64`, signés ad hoc, sans notarisation ; mises à jour par l’application (section 13).

Les panes navigateur (section 6) sont des vues `WebContentsView` placées par le processus principal au-dessus de l’emplacement du pane, dans une partition persistante (`persist:browser`) séparée de l’interface. Le protocole DevTools collecte console et réseau. Clavier et interface restent à Tily : une page lui renvoie ses raccourcis. Tant qu’un menu, la palette, un dialogue ou une infobulle recouvre un pane navigateur, la page est remplacée par sa capture.

### Structure conceptuelle des données

| Objet | Champs conceptuels |
| --- | --- |
| Session | Version, workspaces ordonnés, workspace actif, état du panneau. |
| Workspace | Identifiant, nom, onglets ordonnés, onglet actif, état déplié. |
| Onglet | Identifiant, nom affiché, nom manuel ou automatique, arbre de splits, pane actif. |
| Nœud split | Orientation, proportion, deux enfants ; ou référence à un pane pour une feuille. |
| Pane | Identifiant, profil de shell, dossier courant, référence à l’historique ; pour un navigateur, adresse et largeur. |
| Activité | Identifiant, pane concerné, état, source, date de changement. |

Performances mesurées sur un Mac à puce Apple (version de développement) : shell prêt en 0,6 s ; 50 Mo affichés en 1,4 s (environ 36 Mo/s de bout en bout) ; 2 millions de lignes courtes en 3,3 s (environ 600 000 lignes/s) ; au repos, CPU de l’hôte nul et environ 550 Mo de mémoire au total. Critères : aucune perte ni doublon de frappe, dossier courant reçu en moins d’une seconde, aucun processus survivant à la fermeture d’un pane.

## 15. Qualité et accessibilité

- Aucune saisie perdue en repliant le panneau, dépliant un workspace, renommant un autre élément ou redimensionnant une zone.
- Sélection de texte du terminal, raccourcis de l’application et saisie inline restent distincts.
- Composition de texte prise en charge : Entrée pendant une composition ne valide pas un renommage.
- Noms accessibles, états dépliés, sélection et relation entre menus et boutons exposés.
- Focus visible, ordre clavier cohérent, aucun piège de focus.
- Rendus et écritures limités pendant les flux de sortie importants.
- Noms, chemins et sorties affichés comme des données, jamais interprétés comme du HTML.
- Données importées validées avant toute modification.
- Chemins passés comme arguments structurés aux outils locaux, espaces et caractères spéciaux compris.
- Un nom, un chemin ou un message tronqué montre son texte complet en infobulle au survol.

## 16. Matrice de recette

| ID | Scénario | Résultat attendu |
| --- | --- | --- |
| R01 | Créer Perso avec trois dossiers différents. | Aucun dossier ou projet commun imposé. |
| R02 | Créer puis renommer un workspace inline : Entrée, clic extérieur, Échap, nom vide. | Nom synchronisé, annulation correcte, aucun formulaire modal. |
| R02a | Créer un workspace depuis un dossier, ouvrir un onglet, changer de dossier. | Workspace nommé d’après le dossier, onglet d’après son dossier initial ; les noms manuels priment. |
| R03 | Clic gauche sur « + ». | zsh s’ouvre aussitôt dans le dossier actif. |
| R04 | Clic droit ou Maj + F10 sur « + », choisir bash au clavier. | Menu accessible, bash réellement lancé. |
| R05 | Renommer un onglet par double-clic, puis changer son contexte. | Nom manuel conservé dans la barre et le panneau. |
| R06 | Réordonner ou transférer un onglet avec un processus et plusieurs panes. | Ordre mis à jour sans relance des processus ni perte de disposition. |
| R07 | Déplier et replier plusieurs workspaces, cliquer un onglet enfant. | Groupes indépendants, bon onglet atteint. |
| R08 | Replier le panneau avec une commande non soumise, puis le rouvrir. | Pleine largeur ; saisie et largeur conservées. |
| R09 | Créer des splits imbriqués, les redimensionner, changer de pane au clavier. | Dossiers hérités, navigation spatiale, disposition cohérente. |
| R10 | Ctrl + P : filtrage, flèches, Entrée, recherche sans résultat, Échap. | Navigation correcte, sélection visible sans bordure, aucun déclenchement accidentel. |
| R11 | Charger le vrai profil zsh, exécuter ses alias et fonctions. | Comportement identique à Terminal.app. |
| R12 | Changer de dossier avec `cd` puis une fonction ; ouvrir onglet et split. | Dossier courant réel hérité. |
| R13 | Outil interactif plein écran : redimensionner, touches de contrôle. | Rendu et interactions corrects. |
| R14 | Sélectionner un dossier réel dans Projets. | Workspace ouvert avec un terminal dans ce dossier. |
| R15 | Actions contextuelles depuis deux panes de dossiers différents. | Éditeur, explorateur, chemin et branche ciblent le pane actif. |
| R16 | Provoquer une attente d’agent réelle. | Workspace et onglet signalés, accès au bon pane sans focus forcé. |
| R17 | Fermer puis rouvrir l’application. | Disposition et texte restaurés, séparateur, shells neufs, aucune commande rejouée. |
| R18 | Fermer l’application avec serveur et agent actifs. | Confirmation ciblée puis arrêt forcé de tous les processus concernés. |
| R19 | Interrompre l’application après un changement de disposition. | Dernière sauvegarde exploitable, aucun fichier partiellement écrit. |
| R20 | Restaurer avec un dossier disparu ou un shell indisponible. | Message dans le pane et repli proposé, sans perte silencieuse. |
| R21 | Fermer puis rouvrir un onglet. | Onglet et texte restaurés, processus neufs. |
| R22 | Export, import, import invalide. | Préférences récupérées ; aucune modification si la validation échoue. |
| R23 | Noms longs, espaces, accents, IME, écran Retina et externe. | Interface lisible, saisie fiable, chemins bien traités. |
| R24 | Inspecter onglets, workspaces et palette. | Aucune bordure de sélection colorée ; fond et focus lisibles. |
| R25 | Deux panes zsh : raccourcis, `cd`, flux soutenu, fermeture d’un pane ; installer Tily sur une machine vierge. | Aucune perte ni doublon de frappe, dossier exact, aucun processus survivant, débit au moins égal à Terminal.app, installation fonctionnelle. |
| R26 | Ctrl + clic sur une URL, un hyperlien OSC 8, un `file:///` vers une page HTML, vers un exécutable et un autre schéma ; clic simple sur un lien. | `http`, `https` et la page HTML s’ouvrent dans leur application par défaut, avec Ctrl + clic seulement ; le clic simple sélectionne ; exécutable et autre schéma refusés avec un message. |
| R27 | Ouvrir l’explorateur, changer d’onglet et revenir, `cd`, changer de pane, double-cliquer un fichier, créer, renommer, supprimer. | Fermé par défaut, état propre à chaque onglet ; suit le pane actif ; fichier ouvert dans l’éditeur ; opérations visibles aussitôt, suppression confirmée. |
| R28 | Vue Git d’un dépôt de test : stage et diff, commit, branche et merge, conflit résolu dans le résolveur, annulation, stash, tag, cherry-pick, push, réécriture puis nouveau push. | Branches et graphe suivent chaque opération, terminal compris ; le conflit liste ses fichiers et se termine ou s’annule ; « Annuler » restaure l’état précédent ; le push refusé ne propose que `--force-with-lease`, avec confirmation. |
| R29 | Avec un worktree créé par `git worktree add`, ouvrir la vue Git puis ce worktree depuis sa section. | « Worktrees » liste dépôt principal et worktree avec leur branche ; « Ouvrir » rejoint un pane déjà dans le worktree, sinon ouvre un workspace. |
| R30 | Créer un worktree par Leader puis N (nouvelle branche), par « Créer un worktree » du menu « … » du panneau (branche existante) et depuis une branche distante, dans un projet avec ports, `package.json` et base de test. | Workspace ouvert aussitôt, `pnpm install` lancé, ports remplacés, base répliquée, chaîne de connexion réécrite. |
| R31 | Supprimer ce worktree avec un pane ouvert dedans, sans puis avec fermeture du pane. | D’abord refus, worktree intact et « Réessayer » ; puis pane fermé, dossier, base et branche supprimés, sauf la branche si « Garder la branche » est cochée. |
| R32 | Dans Claude Code puis Codex CLI, Maj + Entrée et Ctrl + Entrée ; Maj + Entrée dans zsh. | Nouvelle ligne dans le prompt de l’agent sans envoi ; dans zsh, Maj + Entrée exécute comme Entrée. |
| R33 | Note sur plusieurs lignes (Ctrl + Maj + O), autre workspace, redémarrage ; fermer tous les onglets du workspace et rouvrir le dernier (Ctrl + Maj + Z). | Note propre à chaque workspace, icône et première ligne en infobulle dans le panneau, note retrouvée après redémarrage et réouverture ; Échap rend le focus au terminal. |
| R34 | Commit distant poussé d’un autre clone : ouvrir la vue Git, la rouvrir aussitôt, passer à un autre dépôt ; décocher le fetch automatique et attendre 5 minutes ; couper le réseau. | Commit distant visible sans Fetch ; pas de nouveau fetch à la réouverture immédiate ; l’autre dépôt a le sien ; décoché : aucun fetch ; hors ligne : aucune erreur. |
| R35 | Sur une version antérieure, attendre la vérification ou « Rechercher maintenant », puis « Installer et redémarrer » avec un programme actif ; recommencer en annulant le téléchargement. | Nouveautés, progression, confirmation « Arrêter et installer » ; Tily redémarre dans la nouvelle version avec sa session ; l’annulation ne change rien et ne laisse aucun fichier partiel. |
| R36 | Fichier modifié à deux endroits et fichier non suivi : dans Unstaged, stage d’un chunk, puis d’une ligne au clavier (↓, Espace), abandon d’une plage glissée puis « Annuler » ; unstage d’une ligne dans Staged ; stage de deux lignes du fichier non suivi. | L’index ne contient que les lignes choisies, la copie de travail garde le reste ; l’abandon est confirmé et « Annuler » rétablit le fichier ; le fichier non suivi apparaît en Staged avec ses deux lignes, les autres en Unstaged. |
| R37 | Onglet à trois panes : égaliser (Leader puis `=`), échanger avec un voisin, sortir dans un nouvel onglet (Leader puis `!`) et ramener ; effacer l’historique après une longue sortie ; panes de moins de 280 px. | Parts égales, processus et texte conservés ; seul l’écran visible reste et la sortie suivante s’affiche au bon endroit ; Split et Fermer restent visibles dans les en-têtes étroits. |
| R38 | Trois commandes zsh dont une de plus de 10 s dans un onglet en arrière-plan ; copier la sortie de la dernière, Alt + PgUp / PgDn, Ctrl + clic sur `fichier.ts:12:5`. | Fin de la commande longue signalée sur l’onglet et le workspace ; sortie copiée exacte sans invite ; fichier ouvert à la ligne 12. |
| R39 | « Ouvrir un fichier du projet… » dans un dépôt avec fichiers modifiés, non suivis, ignorés, sous-module et dépôt imbriqué : Entrée, Alt + Entrée, Maj + Entrée (panneau fermé), Ctrl + Entrée ; puis hors dépôt dans un gros dossier. | Modifiés puis récents en tête, sans ignorés, supprimés, sous-module ni dépôt imbriqué ; éditeur, aperçu, arbre (ouvert, focus sur le fichier), chemin inséré ; hors dépôt, réponse en 3 s au plus et avertissement si la liste est incomplète. |
| R40 | Revert d’un commit, copie du diff d’un fichier puis `git apply` dans un clone, Ctrl + clic sur une ligne de diff, brouillon gardé en changeant de dépôt, « Commit et push » (Ctrl + Maj + Entrée) avec push refusé, « Rechercher un commit dans le graphe… », « Initialiser un dépôt Git ici ». | Chaque action aboutit ou explique son échec en français ; le commit reste fait si seul le push échoue ; commit trouvé sélectionné et centré ; nouveau dépôt affiché aussitôt. |
| R41 | Enregistrer deux états (un onglet ouvert entre les deux), fermer Tily, vider `session.json`, relancer ; puis passer `session.previous.json` en lecture seule et modifier la session. | L’avant-dernier état est restauré et le fichier fautif mis de côté (`session.corrompu-<date>.json`) ; la session s’enregistre malgré la copie impossible. |
| R42 | Hooks installés, demander à Claude Code d’ouvrir une page HTML avec `open`, sur son onglet puis depuis un autre ; cliquer un `.html` dans l’arbre, « Source », « Agrandir », suivre une ancre, un lien web, un lien vers un autre fichier, modifier le fichier, « Ouvrir dans le navigateur ». | Page dans l’aperçu de l’onglet de Claude, aussitôt ou au retour, sans navigateur ; Claude informé ; scripts actifs, ancre suivie, lien web dans le navigateur, autre fichier dans l’aperçu ; rechargement après modification ; navigateur par défaut sur demande (section 3). |
| R43 | `.json` en CRLF : « Éditer », modifier, Cmd + S ; remodifier, changer le fichier hors de Tily, Cmd + S, « Écraser », puis « Recharger » ; modification en cours puis Échap ou clic sur un autre fichier : « Annuler », « Enregistrer », « Abandonner les modifications ». | Encodage et CRLF conservés, « Modifié » disparaît ; bandeau « Le fichier a été modifié sur le disque. » sans perte, Ctrl + S refusé en français, « Écraser » écrit, « Recharger » reprend le disque ; confirmation à chaque fois : « Annuler » garde l’édition, « Enregistrer » écrit puis poursuit, « Abandonner » poursuit sans écrire (section 3). |
| R44 | Paramètres › Agents et MCP, « Serveur MCP » : « Activer » ; `claude` dans un workspace à trois panes, `/mcp`, demander la disposition ; « Désactiver » et redemander. | `~/.claude.json` déclare `tily` sans perdre ses autres clés ; Claude reçoit workspaces, onglets et panes avec dossier, branche, shell et état d’agent, son pane marqué ; après désactivation, déclaration retirée et réponse « Tily ne répond pas… » (section 11, « Pilotage par Claude Code (MCP) »). |
| R45 | Seconde instance isolée par `TILY_DATA_DIR` ; demander la disposition depuis un `claude` de chaque instance, puis hors de Tily. | Chaque agent reçoit sa propre instance ; hors de Tily, serveur `tily` connecté sans outil. |
| R46 | Depuis Claude : 50 dernières lignes d’un autre pane, commandes en échec d’un pane zsh et d’un pane bash, attente de `ready in` après `pnpm dev`, lecture d’un pane jamais affiché. | Texte exact sans séquences d’échappement ; échecs signalés pour zsh et bash ; l’attente rend la main au motif, à la fin de la commande ou à l’expiration ; erreur française pour le pane jamais affiché. |
| R47 | Depuis Claude : workspace, onglet avec `pnpm dev`, split, focus, renommage ; commande puis Ctrl + C dans un pane créé par Claude. | Éléments marqués « créé par Claude » ; l’onglet lancé est affiché et sa commande démarre ; aucune confirmation. |
| R48 | Depuis Claude : écrire dans un pane de l’utilisateur, fermer un pane occupé, supprimer un worktree ; refuser la première demande, autoriser les suivantes. | Dialogue Autoriser / Refuser citant agent, action et cible ; refus rendu à Claude en erreur française ; interface jamais figée. |
| R49 | Depuis Claude : lister les worktrees, en créer un sans base, relister, demander la suppression du dépôt principal, du worktree de Claude et du worktree créé. | Chaque worktree listé avec ses panes ; le créé s’ouvre dans un workspace « créé par Claude » ; deux premières suppressions refusées en français sans dialogue ; la troisième ouvre le dialogue de suppression, citant Claude, focus sur « Annuler » (section 11). |
| R50 | Navigateur par Leader puis U sur `localhost:5173` ; palette, menu, dialogue, infobulle ; largeur mobile, panneau replié, pane agrandi, autre onglet ; Ctrl + P et Leader puis U dans la page ; lien `_blank` ; redémarrage ; fermeture du pane. | La page suit le pane ; palette, menu, dialogue et infobulle passent au-dessus de la page figée ; Ctrl + P et le Leader agissent dans Tily ; le lien ouvre un nouveau pane navigateur ; adresse et largeur restaurées ; aucune page ne reste ouverte (section 6). |
| R51 | Se connecter dans un pane navigateur à une application Azure AD (popup, redirection), redémarrer ; ouvrir l’application dans le navigateur par défaut. | Connexion réussie sans compte de session automatique ; session retrouvée après redémarrage ; rien de partagé avec l’interface ni le navigateur par défaut (section 6). |
| R52 | Page qui écrit dans la console (journal, avertissement, erreur), lève une exception, rejette une promesse, reçoit 404 puis 500 ; recharger ; 3 000 erreurs d’un coup ; autre onglet pendant les appels. | Compteur des erreurs du chargement courant (console et réseau, sans avertissements), remis à zéro au rechargement, 3 000 erreurs comptées sans figer ; collecte en arrière-plan ; clic sur le compteur : DevTools (section 6). |
| R53 | Depuis Claude, deux navigateurs dans son onglet : console sans pane précisé ; ouvrir `localhost:5173` en onglet, mobile, capture dans `avant.png`, requêtes en échec, rechargement, console depuis le chargement ; autre onglet affiché, capture pleine page ; naviguer dans un navigateur de l’utilisateur ; `tily_read_pane` sur ce navigateur ; fermer le navigateur créé. | Première demande refusée (plusieurs navigateurs) ; onglet affiché sans focus clavier, statut et titre rendus ; outils sans pane visant ce navigateur ; capture rendue et enregistrée ; échecs et console exacts ; capture pleine page onglet masqué ; navigation après accord ; `tily_read_pane` renvoie vers les outils navigateur ; fermeture sans confirmation (section 11). |
| R54 | Page de test (texte, mot de passe, liste, case, bouton de modale) dans un navigateur créé par Claude : snapshot, saisie, option, case, validation, attente du texte de confirmation, clic sous la modale, référence inventée, touche inconnue, `document.title`. | Aucun dialogue ; formulaire rempli et envoyé ; texte d’attente rendu ; clic sous la modale refusé en nommant l’élément qui recouvre ; référence et touche refusées en français ; titre rendu (section 11). |
| R55 | Ouvrir soi-même un navigateur dans un onglet de Claude ; lui demander un clic puis une saisie ; refuser, autoriser, puis ne pas répondre à une troisième. | Dialogue avec le pane « ouvert par vous » à chaque action ; refus annoncé à Claude ; saisie faite après accord ; sans réponse en 2 minutes, rien n’est fait (section 11, « Confirmations »). |
| R56 | `pnpm dev` lançant un front Vite puis une API ; `curl http://localhost:8080` ; icône de globe de l’en-tête, front, à nouveau front ; Ctrl + C ; `python3 -m http.server` puis l’icône. | `curl` n’affiche aucune icône ; menu listant front puis API ; navigateur côte à côte sur le front, puis simplement activé ; icône retirée après Ctrl + C ; avec `http.server` seul, `localhost:8000` ouvert sans menu. |
| R57 | Dépôt GitHub, `gh` connecté : déplier « Pull requests », rechercher, filtrer par label, clic puis Maj + clic ; en-tête d’un pane sur une branche à PR ; `gh` introuvable puis actualiser. | Liste affichée d’emblée, réduite par recherche et filtres ; clic : navigateur par défaut, Maj + clic : pane navigateur ; pastille « PR #n » dans l’en-tête ; sans `gh`, erreur avec `brew install gh` (section 10). |
| R58 | Branche avec un commit d’avance, `gh` connecté : ouvrir le formulaire par le « + » de la vue Git, la palette et le menu de la branche ; changer la cible ; cocher « Pousser la branche » et créer. | Titre et description proposés, assigné à l’utilisateur ; commits recomptés au changement de cible ; PR créée et pastille « PR #n » affichée ; sans `gh`, pas de « + » (section 10). |
| R59 | Modifier une PR de son dépôt par le crayon, le clic droit et la palette ; changer titre, label, assigné, enregistrer ; rouvrir et fermer la PR. | Formulaire pré-rempli, branche source grisée, « Enregistrer » grisé sans changement ; liste rafraîchie ; « Fermer la PR » exige une seconde confirmation puis la PR quitte la liste (section 10). |
| R60 | Paramètres › Apparence : choisir une pastille, fermer sans enregistrer, puis enregistrer et relancer ; « Couleur… » sur un workspace, un onglet et un projet. | Couleur appliquée en direct, rétablie sans enregistrement, conservée après relance ; noms surlignés, workspaces du projet compris worktrees ; tout persiste. |
| R61 | `seq 1 200`, Cmd + F, `10`, Entrée et Maj + Entrée, texte absent, Échap. | Barre ouverte avec le focus, occurrences surlignées, rang sur total ; « Aucun résultat » ; Échap ferme, retire les surlignages et rend le focus (section 7). |
| R62 | Deux onglets (le second à deux panes dont un serveur) : Leader puis J « côte à côte », menu « Fusionner dans… en dessous », palette ; glisser un onglet sur les quatre bords d’un pane d’un autre onglet ; survoler un onglet 600 ms. | Onglet fusionné disparu sans entrer dans les onglets fermés, terminaux, processus et texte conservés, cible active avec le pane fusionné actif ; moitié visée surlignée ; sans autre onglet rien ne change. |
| R63 | « Créer un worktree » avec « Claude Code » et un message sur deux lignes (apostrophe, guillemets, `$HOME`), Ctrl + Entrée ; puis `tily_create_worktree` avec `prompt`. | `claude` démarre dans le premier pane avec le message sur une ligne, caractères inertes, `pnpm install` dans un pane en dessous, pane de Claude actif ; message de plus de 4 000 caractères refusé en français. |
| R64 | `echo alpha` et `echo beta` dans deux onglets, Cmd + Maj + F, `alpha`, Alt + C, Entrée ; `(` avec Alt + R. | Ligne listée avec workspace, onglet, dossier, et totaux ; `Alpha` ne correspond plus avec la casse ; Entrée rejoint le pane et sélectionne la ligne ; « Expression invalide » (section 7). |
| R65 | Raccourcis clavier : assigner Ctrl + T puis Ctrl + C ; Notes de version : déplier une version, puis rouvrir sans réseau. | Ctrl + T accepté avec un avertissement nommant ses usages ; Ctrl + C refusé comme réservé ; versions avec date, lien GitHub et « Installée » ; hors ligne, erreur et « Réessayer » (section 13). |
| R66 | Déplier « Activité » en bas du panneau, `yes > /dev/null` dans un onglet, `claude` dans un autre. | Total CPU et mémoire visible même replié ; une ligne par onglet ; le CPU de `yes` monte, `claude` sous « Agent » (section 4, WS-10). |
| R67 | Loupe de l’en-tête du panneau : nom d’onglet, dossier, branche, mot d’une note, texte absent, Entrée, Échap ; caractère tapé sur une ligne du panneau. | Seuls les éléments correspondants (parents grisés) ; « Aucun résultat. » ; Entrée ouvre le premier et ferme le filtre ; Échap vide puis ferme ; un caractère ouvre le filtre ; glisser-déposer inactif pendant le filtre (section 4). |
| R68 | Dépôt relié à GitHub ou GitLab, deux branches sur `origin` : glisser l’une sur l’autre dans le graphe ; glisser une branche locale sur la courante. | « Créer une PR/MR de « a » vers « b »… » ouvre le formulaire avec source et cible ; sur la courante : merge, rebase et MR/PR si la cible est sur `origin`. |
| R69 | Maintenir Option sur la fenêtre : « Trier par ordre alphabétique », « Tout replier », « Tout déplier » ; relâcher ; Option + flèche. | Tri par nom (« b2 » avant « b10 »), tout replié puis déplié ; boutons habituels au relâchement ; Option + flèche n’affiche pas ces boutons. |
| R70 | Pane navigateur jouant un son, masqué 30 s puis réaffiché ; CPU avec panes masqués ; `tily_layout` depuis un paquet de `scripts/build-mac.sh`. | Son coupé après 30 s, rétabli au réaffichage ; Tily presque inactif au repos ; l’outil MCP répond (`tily-mcp` natif). |
| R71 | Conflit de merge texte ouvert depuis « Conflits » : cocher lignes et blocs des deux côtés, éditer le résultat, enregistrer ; recommencer avec une modification au terminal ; conflit binaire. | Colonnes alignées au défilement ; enregistrement refusé tant qu’un conflit reste ; confirmation si le fichier a changé ; binaire : « Garder la version courante » ou « entrante » ; fichier indexé dans `git status`, passage au conflit suivant. |
| R72 | Onglet à deux panes dont un processus actif : glisser l’en-tête d’un pane sur le bord d’un pane d’un autre onglet, sur la barre d’onglets, sur l’autre pane de son onglet ; glisser le pane seul d’un onglet. | Sortie et processus conservés ; zone visée surlignée ; le pane seul déplace son onglet ; onglet vidé retiré ; aucun pane dupliqué ni perdu. |
| R73 | `claude` ou `vim` dans un onglet : le détacher, écrire, le rattacher ; fermer une fenêtre détachée ; détacher un workspace et quitter Tily ; détacher l’unique onglet ou un onglet navigateur. | Processus ininterrompu, écran restitué, saisie dans les deux fenêtres ; fermeture : onglets rattachés ; tentatives interdites refusées avec un message ; à la sortie, onglets rattachés avant l’enregistrement ; `session.json` n’est jamais écrit par une fenêtre détachée. |
| R74 | Paramètres › Terminaux, « Serveurs .NET » : cocher « Non persistants », enregistrer, nouveau terminal, `dotnet build` puis `ps aux \| grep -E 'MSBuild\|VBCSCompiler'`. | Aucun MSBuild ni VBCSCompiler après le build ; `echo $MSBUILDDISABLENODEREUSE` affiche 1 ; décoché, les processus restent. |
| R75 | Cloner un dépôt avec « Claude Code » coché et un message, Ctrl + Entrée. | Dépôt cloné, `claude` démarre avec ce message ; sans message, `claude` seul. |
| R76 | Deux versions derrière la dernière release, ouvrir « Mise à jour x.y.z ». | Versions depuis l’installée, de la plus récente à la plus ancienne, la plus récente dépliée. |
| R77 | Modifier sans enregistrer un fichier dans l’aperçu de l’onglet A, passer à B, revenir à A. | B sans aperçu ; A retrouve l’aperçu avec la modification. |
| R78 | Page HTML dans l’aperçu : bouton « Copier » puis collage au terminal ; envoi d’un formulaire ; `confirm`. | Texte copié, formulaire envoyé, dialogue affiché. |
| R79 | Détacher l’onglet d’un `claude` qui travaille, attendre la fin de sa tâche. | Aucune notification « Terminé » au détachement ; une seule à la fin. |
| R80 | Survoler un workspace et cliquer « + » ; clic droit sur le « + » d’un autre, « Navigateur ». | Onglet zsh dans le workspace survolé, devenu actif ; menu des shells et « Navigateur », pane navigateur ouvert dans l’autre workspace. |
| R81 | Paramètres › Notifications : effet de fin « Anneau de validation », bouton de test, fin réelle d’un agent ; puis « Aucun ». | Test joué sans enregistrer ; effet joué une fois à la fin, sauf après Échap ; rien avec « Aucun ». |
| R82 | Deux onglets du même dossier, Paramètres ; `claude` en attente dans un onglet. | Chemin entier en couleur neutre dans chaque en-tête de pane, actif compris ; pastille grise sur l’onglet sans agent ; Paramètres centrés verticalement, rubrique active avec barre d’accent ; la barre de titre propose la palette et « Rejoindre l’agent en attente suivant » avec un compteur masqué à 0. |
| R83 | Tily lancé depuis le Dock, une version derrière : attendre la vérification, puis quitter ; relancer. Recommencer avec « Installer et redémarrer ». | « Redémarrer pour x.y.z » sans clic ; à la relance, nouvelle version. « Installer et redémarrer » rouvre seul la nouvelle version. |
| R84 | « Rechercher dans les fichiers du projet… » : texte présent dans un fichier suivi, un fichier non suivi, un fichier ignoré et un fichier binaire ; options casse, mot entier, expression (valide puis invalide) ; hors dépôt ; Entrée sur un résultat. | Fichiers suivis et non suivis trouvés, ni ignoré ni binaire ; options appliquées ; « Expression régulière invalide » ; hors dépôt, dossiers exclus ignorés ; l’éditeur s’ouvre à la ligne du résultat ; une frappe rapide ne montre que les résultats de la dernière saisie. |
| R85 | Page de test d’un pane navigateur ouvert par l’utilisateur : demande de caméra, de géolocalisation, de notifications, lecture du presse-papiers, puis téléchargement d’un fichier déjà présent dans Téléchargements ; même page dans un pane ouvert par un agent. | Permissions refusées sauf l’écriture dans le presse-papiers ; fichier enregistré sans dialogue sous « nom (1).ext » avec notification ; aucun téléchargement dans le pane de l’agent. |
| R86 | Historique : cliquer un commit avec fichiers texte, binaire, renommé ; basculer Liste / Arbre ; cliquer un parent puis un commit de merge ; saisir un sujet de plus de 72 caractères dans le message de commit. | Compteurs +/− par fichier (aucun pour le binaire) et total cohérent ; arbre avec dossiers fusionnés, choix conservé d’un commit à l’autre ; le parent cliqué est sélectionné dans le graphe ; compteur « n/72 » orangé au-delà de 72. |
