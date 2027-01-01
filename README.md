# Day Reminder

App web pour organiser ses journées : tâches et rappels, projets avec une grille de l'année, points, bilans, argent, anniversaires, flashcards, messages programmés et photos. En français, anglais et arabe.

Pour l'essayer sans compte ni base : ouvrir l'adresse de l'app avec `?demo` à la fin.

## Mise en route

Projet Supabase : `fcleluicsvlphoiommfw`. Tout ce qui est ajouté commence par `dr_` ou `dr-`, les autres apps de la base ne sont pas touchées.

### 1. Créer les tables (2 minutes)

1. Ouvrir l'[éditeur SQL](https://supabase.com/dashboard/project/fcleluicsvlphoiommfw/sql/new).
2. Coller tout le contenu de `supabase/01-schema.sql`, puis « Run ».

Supabase peut demander une confirmation parce que le script contient `drop policy` : il ne remplace que les règles de cette app.

Faire ensuite la même chose avec `supabase/03-flashcards-messages.sql` (flashcards et messages programmés), puis avec `supabase/04-audio.sql` (voix enregistrée sur les cartes).

### 2. Autoriser l'adresse de l'app

Dans [Authentication > URL Configuration](https://supabase.com/dashboard/project/fcleluicsvlphoiommfw/auth/url-configuration), **ajouter** l'adresse de l'app aux « Redirect URLs ». Ne pas changer « Site URL » : une autre app peut s'en servir.

### 3. Notifications quand l'app est fermée

1. Dans [Edge Functions](https://supabase.com/dashboard/project/fcleluicsvlphoiommfw/functions), créer une fonction nommée exactement `dr-push` avec l'éditeur, et y coller `supabase/functions/dr-push/index.ts`.
2. Dans les réglages de cette fonction, désactiver la vérification du JWT : la fonction vérifie elle-même un code secret.
3. Dans l'éditeur SQL, lancer `supabase/02-notifications.sql`.
4. Dans l'app : Réglages > Activer les notifications. Sur iPhone, ajouter d'abord l'app à l'écran d'accueil.

Sans cette étape, les rappels ne s'affichent que lorsque l'app est ouverte.

### 4. Connexion avec Google

Si Google est déjà activé dans ce projet Supabase pour une autre app, il n'y a rien à faire. Sinon :

1. Dans [Google Cloud](https://console.cloud.google.com/apis/credentials), créer un identifiant OAuth de type « Application Web » avec l'URI de redirection `https://fcleluicsvlphoiommfw.supabase.co/auth/v1/callback`.
2. Coller l'identifiant et le secret dans [Authentication > Providers > Google](https://supabase.com/dashboard/project/fcleluicsvlphoiommfw/auth/providers).

Le bouton Google de l'app s'active tout seul ensuite.

### 5. Créer les comptes

Ce projet Supabase demande de confirmer chaque adresse par mail. L'envoi de mails fourni par défaut par Supabase n'écrit qu'aux membres de l'équipe du projet : ton frère ne recevrait donc rien. Deux solutions qui ne changent rien aux autres apps :

- créer son compte dans [Authentication > Users](https://supabase.com/dashboard/project/fcleluicsvlphoiommfw/auth/users), « Add user », en cochant « Auto Confirm User » ;
- ou activer Google (étape 4).

Si un service d'envoi de mails (SMTP) est déjà configuré dans le projet, l'inscription depuis l'app fonctionne directement.

## Bon à savoir

- Les comptes Supabase sont communs à tout le projet : une personne déjà inscrite dans une autre app de cette base se connecte ici avec le même mot de passe.
- Chaque personne ne voit que ses propres données.
- Points : 1, 2 ou 3 selon l'effort de la tâche, et +5 à chaque tranche de 10 jours d'affilée avec au moins une tâche faite.

## Code

Pas d'étape de compilation : les fichiers sont servis tels quels (GitHub Pages, par exemple).

- `npm test` : tests des règles de points, de répétition, de bilans et de rappels.
- `node tools/build-push.mjs` : à relancer après un changement de `js/logic.js`, `js/reminders.js` ou de la fonction, puis recoller `index.ts` dans Supabase.
