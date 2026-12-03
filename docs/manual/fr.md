# Manuel de Mosaiq Studio

Mosaiq Studio réunit vos listes de diffusion en un seul endroit : les personnes de votre équipe, club, classe ou clientèle, rassemblées dans des listes nommées. De là, elles vont dans Outlook, Thunderbird et toute autre appli de messagerie, et y restent à jour d’elles-mêmes. Ce manuel parcourt d’abord la fenêtre, puis ce que vous faites le plus souvent.

## La fenêtre

- **La barre de gauche** passe d’une page à l’autre : **Listes**, **Tous les contacts** et **Applis de messagerie**. Les **Paramètres** sont en bas. Le bouton du haut masque les noms des pages pour gagner de la place.
- **Listes** montre vos listes à gauche et la liste ouverte à droite : son nom, sa description, le champ pour ajouter des adresses et le tableau de toutes ses personnes.
- **Tous les contacts** montre chaque personne une seule fois, quelles que soient ses listes.
- **Applis de messagerie** connecte Outlook, Thunderbird et d’autres applis de messagerie.
- **La barre du bas** compte vos listes et adresses, indique quand les applis de messagerie ont été mises à jour pour la dernière fois et propose Annuler et Rétablir.

## Listes

Créez une liste avec `Ctrl+N` ou le **+** au-dessus de vos listes, puis tapez son nom. Sous le nom, vous pouvez noter à quoi sert la liste. Le cercle coloré à côté du nom choisit la couleur de la liste, qui devient aussi la couleur de sa catégorie dans Outlook.

Un clic droit sur une liste (ou **…** en haut à droite) permet de la renommer, la dupliquer, la fusionner dans une autre, la comparer à une autre, voir son historique, vérifier ses adresses ou la supprimer. La suppression demande confirmation, et `Ctrl+Z` fait revenir la liste.

Le bouton à flèches au-dessus des listes les trie : par ordre de création, par nom, par taille ou par dernière modification.

## Ajouter des adresses

Cliquez dans le champ au-dessus du tableau (`Ctrl+L`), tapez ou collez, puis appuyez sur `Enter`. Toutes les formes fonctionnent :

- `anna@firma.de, ben@firma.de` et des listes séparées par `;` ou des retours à la ligne
- `Anna Schmidt <anna@firma.de>` et `"Müller, Ben" <ben@firma.de>`
- des lignes entières copiées depuis Excel, ou les lignes d’adresses d’un e-mail

Les noms sont conservés, les adresses déjà présentes sont ignorées et celles qui ne peuvent pas être justes sont marquées en rouge. Une personne présente dans plusieurs listes est un seul contact : corrigez son nom ou son adresse une fois, et cela change partout.

## Importer

**Importer…** sous les listes (`Ctrl+I`), ou un fichier déposé sur la fenêtre, lit Excel (`.xlsx`, `.xls`, `.ods`), CSV, vCard, LDIF et les fichiers texte. La boîte d’import devine quelle colonne contient l’adresse, le nom, l’entreprise, etc. ; chaque choix peut être modifié avant l’import. Les adresses vont dans une nouvelle liste, une liste existante ou une liste par valeur d’une colonne, par exemple une liste par service.

Le même menu permet de reprendre les groupes de contacts que vous avez déjà dans **Outlook** ou les listes de diffusion de **Thunderbird** : cochez les groupes voulus, et chacun devient une liste.

## Les personnes et leurs informations

Cliquez sur le crayon en fin de ligne (ou clic droit › **Détails…**) pour voir et modifier le nom, l’adresse, l’entreprise, le service, le téléphone et les notes d’une personne. Un double-clic sur un nom ou une adresse les modifie directement dans le tableau.

Quand des personnes ont une entreprise ou un service, le tableau affiche une colonne **Entreprise**. **Filtrer** au-dessus du tableau le réduit à une entreprise ou un service, et la recherche trouve noms, adresses et toutes les informations.

## Listes intelligentes

Une liste intelligente se remplit toute seule. Créez-en une avec le bouton ✦ au-dessus de vos listes et choisissez :

- les listes d’où viennent ses personnes, et si elles doivent être dans **l’une** ou dans **toutes** (aucune choisie : tout le monde),
- les listes dont les personnes restent dehors,
- des conditions comme *Entreprise est Nordwind* ou *Domaine est gmx.de*.

Pendant que vous choisissez, le nombre de personnes correspondantes s’affiche. Ensuite, la liste intelligente suit chaque changement d’elle-même et va dans vos applis de messagerie comme toute autre liste. **En faire une liste ordinaire** dans son menu garde les personnes qu’elle a maintenant.

## Écrire à une liste

**Écrire un e-mail** ouvre un nouvel e-mail dans votre appli de messagerie avec toute la liste, en **Cci** pour que personne ne voie les autres (ou en **À** ; à choisir dans **Paramètres › Écrire des e-mails**). `Ctrl+Enter` fait de même. La flèche à côté du bouton propose les deux, et **Copier toutes les adresses** (`Ctrl+Shift+C`) les place dans le presse-papiers pour les coller où vous voulez. Sélectionnez d’abord des lignes pour n’écrire qu’à elles.

## Désabonnés

Quand quelqu’un demande à être retiré de vos listes, faites un clic droit sur cette personne et choisissez **Désabonner de toutes les listes**. Elle quitte chaque liste et reste écartée chaque fois qu’elle est de nouveau tapée, collée ou importée. **Tous les contacts › Désabonnés** les montre tous, accepte des domaines entiers comme `@example.com` et permet de réautoriser quelqu’un.

## Annuler, historique et sauvegardes

Chaque changement s’annule avec `Ctrl+Z` et se rétablit avec `Ctrl+Y`, aussi avec les flèches en bas à droite.

Chaque liste garde un **historique** : qui est arrivé, qui est parti, quand et par quelle action. **Revenir à avant** rend la liste telle qu’elle était avant un changement, même avec des personnes qui ont depuis quitté toutes les listes.

Vos listes sont enregistrées à chaque changement. La version précédente et une copie par jour pendant deux semaines sont gardées comme sauvegardes dans le dossier indiqué dans **Paramètres › Listes et adresses**.

## Vérifier les adresses

**Vérifier** au-dessus du tableau passe en revue les adresses de la liste (dans **Tous les contacts**, toutes) :

- les adresses qui ne peuvent pas être justes,
- les domaines qui semblent mal saisis, comme `gmial.com`, avec la correction à un clic,
- si vous choisissez **Consulter**, les domaines qui n’existent pas ou ne reçoivent pas d’e-mails. Seuls les noms de domaine sont demandés, au serveur de noms de votre réseau.

## Outlook

Activez **Outlook** dans **Applis de messagerie**. Chaque liste devient un groupe de contacts et chaque personne un contact, dans un dossier de contacts appelé *Mosaiq Studio*. Quelques secondes après chaque changement, Outlook est mis à jour. Tapez le nom d’une liste dans **À** et Outlook ajoute tout le monde.

- **Compte** choisit la boîte aux lettres ou le fichier de données où vont les listes. Le nouvel Outlook ne propose une liste que si vous écrivez depuis le compte où elle se trouve : avec **Tous les comptes**, les listes vont dans chaque compte configuré et sont là quel que soit le compte d’envoi.
- **Placer les listes** choisit entre leur propre dossier, les groupes dans Contacts avec les personnes dans *Mosaiq Studio*, ou tout dans Contacts. Pour le nouvel Outlook, Outlook sur le web et Teams, choisissez l’une des deux dernières options : ils n’utilisent que les listes de contacts du dossier Contacts principal.
- **Catégories aux couleurs des listes** donne à chaque groupe et à ses personnes une catégorie au nom de la liste.

Cela fonctionne avec l’Outlook classique. Avec une boîte Exchange ou Microsoft 365, le nouvel Outlook et Outlook sur le web montrent les mêmes groupes. Outlook peut demander une fois si Mosaiq Studio peut y accéder : choisissez *Autoriser*.

## Thunderbird

Activez **Thunderbird** et cochez les profils à utiliser. Mosaiq Studio ajoute un carnet d’adresses appelé *Mosaiq Studio* avec une liste de diffusion par liste. Il est en lecture seule dans Thunderbird, vos listes ne se modifient donc qu’ici. Thunderbird le lit au démarrage : les changements faits pendant qu’il est ouvert apparaissent après son prochain démarrage.

## Carnet d’adresses en direct

Le **carnet d’adresses en direct** (CardDAV) partage vos listes avec les applis de messagerie de ce PC compatibles CardDAV, comme Thunderbird, eM Client, Evolution, ou Outlook avec le complément CalDav Synchronizer. Activez-le, puis ajoutez-le une fois dans l’appli avec l’adresse, le nom d’utilisateur et le mot de passe affichés sur la carte. Ensuite, l’appli suit chaque changement d’elle-même.

Le carnet n’est accessible que depuis ce PC, demande le mot de passe et est en lecture seule. Thunderbird montre les personnes mais pas les groupes : activez **Aussi un carnet d’adresses par liste** pour voir chaque liste comme un carnet à part.

## Toute autre appli de messagerie

**Exporter…** écrit vos listes pour n’importe quelle autre appli :

| Format | Pour |
| --- | --- |
| Excel | Une feuille par liste |
| CSV | Tout tableur ou base de données |
| CSV Google Contacts | Gmail : chaque liste devient un libellé |
| CSV Outlook | Le nouvel Outlook et Outlook.com : chaque liste devient une catégorie |
| vCard 3.0 / 4.0 | Apple Mail, iCloud, eM Client, Mailbird et d’autres, avec les groupes |
| LDIF | Thunderbird sur un autre PC, Evolution |

La page **Applis de messagerie** explique pour chaque appli où importer le fichier.

## Paramètres

Les **Paramètres** (`Ctrl+,`) ont une recherche en haut à gauche et ces sections :

- **Apparence** : thème, couleur d’accent, langue, taille du contenu de la fenêtre, noms des pages et moins d’animations.
- **Listes et adresses** : l’ordre des listes, l’ouverture de la dernière liste, la confirmation avant suppression, le signalement des fautes de frappe et l’emplacement de vos listes.
- **Écrire des e-mails** : Cci ou À, le séparateur des adresses copiées et un objet pour les nouveaux e-mails.
- **Applis de messagerie** : le délai avant synchronisation et le signalement des synchronisations échouées.
- **Import et export** : la date dans le nom des fichiers exportés.
- **Mises à jour et aide** : les nouvelles versions, ce manuel, les raccourcis clavier et la réinitialisation des réglages.

## Raccourcis clavier

| Touche | Ce qu’elle fait |
| --- | --- |
| `Ctrl+1` … `Ctrl+3` | Aller à Listes, Tous les contacts ou Applis de messagerie |
| `Ctrl+N` | Nouvelle liste |
| `Ctrl+I` | Importer depuis un fichier |
| `Ctrl+L` | Ajouter des adresses à la liste ouverte |
| `Ctrl+F` | Rechercher dans la liste |
| `Ctrl+Shift+F` | Trouver une liste |
| `Ctrl+Enter` | Écrire un e-mail à la liste |
| `Ctrl+Shift+C` | Copier toutes les adresses |
| `F2` | Renommer la liste |
| `Del` | Retirer les adresses sélectionnées |
| `Ctrl+Z` / `Ctrl+Y` | Annuler / rétablir |
| `Ctrl+,` | Paramètres |
| `F1` | Ce manuel |

## Vos données

Tout reste sur ce PC, dans le dossier indiqué dans **Paramètres › Listes et adresses**. Rien n’est envoyé en ligne. Mosaiq Studio ne se connecte que pour chercher des mises à jour et, si vous le demandez, pour consulter les domaines des adresses. Les mises à jour viennent des versions du projet sur GitHub et sont signées, si bien que seules les vraies s’installent.
