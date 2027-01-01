export const LANGS = { fr: 'Français', en: 'English', ar: 'العربية' };
let lang = 'fr';

// clé: [français, anglais, arabe]
const T = {
  app: ['Day Reminder', 'Day Reminder', 'Day Reminder'],
  
  home: ['Accueil', 'Home', 'الرئيسية'], planning: ['Planning', 'Schedule', 'الجدول'], projects: ['Projets', 'Projects', 'المشاريع'],
  reports: ['Bilans', 'Reports', 'التقارير'], money: ['Argent', 'Money', 'المال'], memories: ['Messages', 'Messages', 'الرسائل'],
  birthdays: ['Anniversaires', 'Birthdays', 'أعياد الميلاد'], settings: ['Réglages', 'Settings', 'الإعدادات'], menu: ['Menu', 'Menu', 'القائمة'],
  loading: ['Chargement…', 'Loading…', 'جارٍ التحميل…'],

  signIn: ['Se connecter', 'Sign in', 'تسجيل الدخول'], signUp: ['Créer mon compte', 'Create my account', 'إنشاء حساب'], signOut: ['Se déconnecter', 'Sign out', 'تسجيل الخروج'],
  email: ['Adresse mail', 'Email', 'البريد الإلكتروني'], password: ['Mot de passe', 'Password', 'كلمة المرور'], passwordHint: ['8 caractères au minimum', 'At least 8 characters', '8 أحرف على الأقل'],
  showPassword: ['Afficher le mot de passe', 'Show password', 'إظهار كلمة المرور'],
  firstName: ['Prénom', 'First name', 'الاسم'], google: ['Continuer avec Google', 'Continue with Google', 'المتابعة باستخدام Google'], or: ['ou', 'or', 'أو'],
  googleOff: ['La connexion Google n’est pas encore activée.', 'Google sign-in isn’t turned on yet.', 'تسجيل الدخول عبر Google غير مفعّل بعد.'],
  noAccount: ['Pas encore de compte ?', 'No account yet?', 'ليس لديك حساب؟'], hasAccount: ['Déjà un compte ?', 'Already have an account?', 'لديك حساب؟'],
  forgot: ['Mot de passe oublié ?', 'Forgot your password?', 'نسيت كلمة المرور؟'], sendReset: ['Recevoir un lien', 'Email me a link', 'أرسل لي رابطًا'],
  resetSent: ['Si un compte existe avec cette adresse, un lien vient d’être envoyé.', 'If that address has an account, a link is on its way.', 'إذا كان هناك حساب بهذا العنوان، فقد أُرسل الرابط.'],
  confirmSent: ['Regarde tes mails pour confirmer ton adresse, puis connecte-toi.', 'Check your email to confirm your address, then sign in.', 'تحقّق من بريدك لتأكيد العنوان ثم سجّل الدخول.'],
  newPassword: ['Nouveau mot de passe', 'New password', 'كلمة مرور جديدة'], back: ['Retour', 'Back', 'رجوع'],
  errCredentials: ['Mot de passe incorrect, ou aucun compte avec cette adresse.', 'Wrong password, or no account with that email.', 'كلمة المرور غير صحيحة، أو لا يوجد حساب بهذا البريد.'],
  errUnconfirmed: ['Confirme d’abord ton adresse avec le mail reçu.', 'Confirm your address first, using the email we sent.', 'أكّد عنوانك أولاً من الرسالة المرسلة.'],
  errWeak: ['Choisis un mot de passe plus solide.', 'Choose a stronger password.', 'اختر كلمة مرور أقوى.'],
  errExists: ['Un compte existe déjà avec cette adresse. Connecte-toi.', 'That address already has an account. Sign in instead.', 'يوجد حساب بهذا العنوان. سجّل الدخول.'],
  errRate: ['Trop d’essais. Réessaie dans quelques minutes.', 'Too many attempts. Try again in a few minutes.', 'محاولات كثيرة. أعد المحاولة بعد دقائق.'],
  errGeneric: ['Ça n’a pas marché. Vérifie ta connexion et réessaie.', 'That didn’t work. Check your connection and try again.', 'لم تنجح العملية. تحقّق من الاتصال وأعد المحاولة.'],
  setupTitle: ['La base n’est pas encore prête', 'The database isn’t ready yet', 'قاعدة البيانات غير جاهزة بعد'],
  setupBody: ['Il faut lancer le fichier supabase/01-schema.sql dans l’éditeur SQL de Supabase, puis recharger cette page.', 'Run supabase/01-schema.sql in the Supabase SQL editor, then reload this page.', 'شغّل الملف supabase/01-schema.sql في محرّر SQL في Supabase ثم أعد تحميل الصفحة.'],
  loadError: ['Impossible de charger tes données', 'Your data couldn’t be loaded', 'تعذّر تحميل بياناتك'], retry: ['Réessayer', 'Try again', 'إعادة المحاولة'],

  hello: ['Bonjour {name}', 'Hello {name}', 'مرحبًا {name}'], today: ['Aujourd’hui', 'Today', 'اليوم'],
  addWord: ['Ajouter un message', 'Add a message', 'أضف رسالة'], addPhoto: ['Ajouter une photo', 'Add a photo', 'أضف صورة'],
  
  noPhotoYet: ['Un dessin ou un cadeau ? Garde-le ici.', 'A drawing or a gift? Keep it here.', 'رسمة أو هدية؟ احتفظ بها هنا.'],
  todayTasks: ['À faire aujourd’hui', 'To do today', 'مهام اليوم'], noTasksToday: ['Rien de prévu aujourd’hui.', 'Nothing planned today.', 'لا شيء مخطط اليوم.'],
  allDone: ['Tout est fait pour aujourd’hui. Bravo !', 'All done for today. Well done!', 'أُنجز كل شيء اليوم. أحسنت!'],
  points: ['Points', 'Points', 'النقاط'], streak: ['Jours d’affilée', 'Days in a row', 'أيام متتالية'], best: ['Record', 'Best', 'أفضل سلسلة'],
  streakLeft: ['Encore {n} j. pour gagner +5 points', '{n} more d. to earn +5 points', 'بقي {n} ي. لكسب \u200e+5 نقاط'],
  streakWon: ['Bonus gagné : +5 points !', 'Bonus earned: +5 points!', 'ربحت المكافأة: \u200e+5 نقاط!'],
  upcoming: ['Prochains anniversaires', 'Upcoming birthdays', 'أعياد الميلاد القادمة'],
  recapReady: ['Ton bilan de {month} est prêt', 'Your {month} recap is ready', 'ملخص {month} جاهز'], seeRecap: ['Voir le bilan', 'See the recap', 'عرض الملخص'],

  addTask: ['Ajouter une tâche', 'Add a task', 'أضف مهمة'], editTask: ['Modifier la tâche', 'Edit task', 'تعديل المهمة'], title: ['Titre', 'Title', 'العنوان'],
  project: ['Projet', 'Project', 'المشروع'], noProject: ['Sans projet', 'No project', 'بدون مشروع'], date: ['Date', 'Date', 'التاريخ'], from: ['À partir du', 'Starting', 'ابتداءً من'], time: ['Heure', 'Time', 'الوقت'],
  duration: ['Durée (min)', 'Length (min)', 'المدة (دقيقة)'], repeat: ['Répéter', 'Repeat', 'التكرار'], repeat_none: ['Une seule fois', 'Just once', 'مرة واحدة'], repeat_daily: ['Tous les jours', 'Every day', 'كل يوم'],
  repeat_weekly: ['Certains jours de la semaine', 'Some days of the week', 'أيام معينة من الأسبوع'], repeat_monthly: ['Tous les mois', 'Every month', 'كل شهر'],
  days: ['Jours', 'Days', 'الأيام'], until: ['Jusqu’au (facultatif)', 'Until (optional)', 'حتى (اختياري)'], reminder: ['Rappel', 'Reminder', 'التذكير'],
  remind_none: ['Aucun', 'None', 'بدون'], remind_0: ['À l’heure dite', 'At that time', 'في الموعد'], remind_10: ['10 min avant', '10 min before', 'قبل 10 دقائق'], remind_30: ['30 min avant', '30 min before', 'قبل 30 دقيقة'],
  remind_60: ['1 h avant', '1 h before', 'قبل ساعة'], remind_1440: ['La veille', 'The day before', 'قبل يوم'], remindNeedsTime: ['Choisis une heure pour avoir un rappel.', 'Pick a time to get a reminder.', 'اختر وقتًا لتفعيل التذكير.'],
  effort: ['Effort', 'Effort', 'الجهد'], effort_1: ['Facile', 'Easy', 'سهل'], effort_2: ['Moyen', 'Medium', 'متوسط'], effort_3: ['Difficile', 'Hard', 'صعب'], pts: ['{n} pt', '{n} pt', '{n} ن'],
  notes: ['Notes', 'Notes', 'ملاحظات'], save: ['Enregistrer', 'Save', 'حفظ'], cancel: ['Annuler', 'Cancel', 'إلغاء'], delete: ['Supprimer', 'Delete', 'حذف'], confirmDelete: ['Confirmer la suppression', 'Confirm deletion', 'تأكيد الحذف'], close: ['Fermer', 'Close', 'إغلاق'], edit: ['Modifier', 'Edit', 'تعديل'],
  saved: ['Enregistré', 'Saved', 'تم الحفظ'], deleted: ['Supprimé', 'Deleted', 'تم الحذف'], pickDay: ['Choisis au moins un jour.', 'Pick at least one day.', 'اختر يومًا واحدًا على الأقل.'],
  futureTask: ['Tu pourras la cocher le jour venu.', 'You can tick it off when the day comes.', 'يمكنك إنجازها عندما يحين اليوم.'],
  prev: ['Précédent', 'Previous', 'السابق'], next: ['Suivant', 'Next', 'التالي'], free: ['Libre', 'Free', 'فارغ'], markDone: ['Cocher : {title}', 'Mark done: {title}', 'إنجاز: {title}'],

  addProject: ['Ajouter un projet', 'Add a project', 'أضف مشروعًا'], editProject: ['Modifier le projet', 'Edit project', 'تعديل المشروع'], name: ['Nom', 'Name', 'الاسم'], color: ['Couleur', 'Color', 'اللون'],
  noProjects: ['Crée un projet, relie-lui des tâches, et regarde l’année se remplir case par case.', 'Create a project, link tasks to it, and watch the year fill up square by square.', 'أنشئ مشروعًا واربط به مهامًا وشاهد السنة تمتلئ مربعًا بعد مربع.'],
  gridSummary: ['{name} en {year} : tâches faites {n}, jours actifs {d}', '{name} in {year}: tasks done {n}, active days {d}', '{name} في {year}: مهام منجزة {n}، أيام نشطة {d}'],
  tasksDone: ['Tâches faites', 'Tasks done', 'مهام منجزة'], activeDays: ['Jours actifs', 'Active days', 'أيام نشطة'], less: ['Moins', 'Less', 'أقل'], moreLegend: ['Plus', 'More', 'أكثر'],
  archive: ['Archiver', 'Archive', 'أرشفة'], unarchive: ['Réactiver', 'Restore', 'استعادة'], archived: ['Projets archivés', 'Archived projects', 'مشاريع مؤرشفة'], nothingDay: ['Rien de coché ce jour-là.', 'Nothing ticked off that day.', 'لم يُنجز شيء في ذلك اليوم.'], tapDay: ['Touche une case pour voir le jour.', 'Tap a square to see that day.', 'اضغط على مربع لعرض اليوم.'],

  week: ['Semaine', 'Week', 'أسبوع'], month: ['Mois', 'Month', 'شهر'], year: ['Année', 'Year', 'سنة'], completion: ['Réussite', 'Completion', 'نسبة الإنجاز'], planned: ['sur {n} prévues', 'of {n} planned', 'من {n} مخططة'],
  bestStreak: ['Meilleure série (jours)', 'Best streak (days)', 'أطول سلسلة (أيام)'], vsPrev: ['{n} par rapport à avant', '{n} vs. previous', '{n} مقارنة بالسابق'], donePerDay: ['Tâches faites par jour', 'Tasks done per day', 'المهام المنجزة يوميًا'], donePerMonth: ['Tâches faites par mois', 'Tasks done per month', 'المهام المنجزة شهريًا'],
  byProject: ['Tâches faites par projet', 'Tasks done by project', 'المهام المنجزة حسب المشروع'], byCategory: ['Dépenses par catégorie', 'Spending by category', 'المصاريف حسب الفئة'], table: ['Voir les chiffres', 'See the numbers', 'عرض الأرقام'],
  noReport: ['Pas encore de tâche cochée sur cette période.', 'No tasks ticked off in this period yet.', 'لا مهام منجزة في هذه الفترة بعد.'],

  spent: ['Dépensé', 'Spent', 'المصروف'], earned: ['Reçu', 'Received', 'المقبوض'], balance: ['Solde du mois', 'Month balance', 'رصيد الشهر'], budget: ['Budget du mois', 'Monthly budget', 'ميزانية الشهر'], setBudget: ['Fixer un budget', 'Set a budget', 'تحديد ميزانية'],
  budgetLeft: ['Reste {n}', '{n} left', 'المتبقي {n}'], budgetOver: ['Dépassé de {n}', 'Over by {n}', 'تجاوز بمقدار {n}'], addTx: ['Ajouter une opération', 'Add a transaction', 'أضف عملية'], editTx: ['Modifier l’opération', 'Edit transaction', 'تعديل العملية'],
  expense: ['Dépense', 'Expense', 'مصروف'], income: ['Revenu', 'Income', 'دخل'], amount: ['Montant', 'Amount', 'المبلغ'], category: ['Catégorie', 'Category', 'الفئة'], noTx: ['Aucune opération ce mois-ci.', 'No transactions this month.', 'لا عمليات هذا الشهر.'], budgetHint: ['Laisse vide pour ne pas avoir de budget.', 'Leave empty for no budget.', 'اتركه فارغًا لعدم تحديد ميزانية.'],
  cat_food: ['Courses et repas', 'Food', 'الطعام'], cat_home: ['Logement', 'Housing', 'السكن'], cat_transport: ['Transport', 'Transport', 'النقل'], cat_health: ['Santé', 'Health', 'الصحة'], cat_study: ['Études', 'Studies', 'الدراسة'], cat_fun: ['Loisirs', 'Leisure', 'الترفيه'],
  cat_clothes: ['Vêtements', 'Clothes', 'الملابس'], cat_gifts: ['Cadeaux et dons', 'Gifts and giving', 'هدايا وتبرعات'], cat_bills: ['Abonnements et factures', 'Bills', 'الفواتير'], cat_salary: ['Salaire', 'Salary', 'الراتب'], cat_help: ['Aide et bourse', 'Support and grants', 'منح ومساعدات'], cat_other: ['Autre', 'Other', 'أخرى'],

  words: ['Messages sur l’accueil', 'Home page messages', 'رسائل الصفحة الرئيسية'], photos: ['Dessins et cadeaux', 'Drawings and gifts', 'رسومات وهدايا'], drawing: ['Dessin', 'Drawing', 'رسمة'], gift: ['Cadeau', 'Gift', 'هدية'],
  wordBody: ['Message', 'Message', 'الرسالة'], author: ['De la part de (facultatif)', 'From (optional)', 'من (اختياري)'], caption: ['Légende', 'Caption', 'وصف'], photo: ['Photo', 'Photo', 'الصورة'], editWord: ['Modifier le message', 'Edit message', 'تعديل الرسالة'],
  photoError: ['Cette image ne peut pas être lue. Essaie une photo JPG ou PNG.', 'That image can’t be read. Try a JPG or PNG photo.', 'تعذّرت قراءة الصورة. جرّب صورة JPG أو PNG.'],

  addBirthday: ['Ajouter un anniversaire', 'Add a birthday', 'أضف عيد ميلاد'], editBirthday: ['Modifier l’anniversaire', 'Edit birthday', 'تعديل عيد الميلاد'], day: ['Jour', 'Day', 'اليوم'], birthYear: ['Année (facultatif)', 'Year (optional)', 'السنة (اختياري)'],
  remindBefore: ['Me prévenir avant', 'Remind me ahead', 'ذكّرني قبل'], remindDay0: ['Le jour même seulement', 'Only on the day', 'في اليوم نفسه فقط'], nDays: ['{n} jours avant', '{n} days before', 'قبل {n} أيام'], dayBefore: ['La veille', 'The day before', 'قبل يوم'], noteGift: ['Note, idée de cadeau', 'Note, gift idea', 'ملاحظة أو فكرة هدية'],
  noBirthdays: ['Ajoute les anniversaires à ne pas oublier.', 'Add the birthdays you don’t want to forget.', 'أضف أعياد الميلاد التي لا تريد نسيانها.'], turns: ['Aura {n} ans', 'Turns {n}', 'سيبلغ {n}'],

  language: ['Langue', 'Language', 'اللغة'], theme: ['Apparence', 'Appearance', 'المظهر'], theme_auto: ['Comme l’appareil', 'Match device', 'مثل الجهاز'], theme_light: ['Clair', 'Light', 'فاتح'], theme_dark: ['Sombre', 'Dark', 'داكن'], currency: ['Monnaie', 'Currency', 'العملة'],
  notifications: ['Notifications', 'Notifications', 'الإشعارات'], morning: ['Résumé du matin', 'Morning summary', 'ملخص الصباح'], morningHint: ['Tes messages et tes tâches du jour. Vide pour ne pas le recevoir.', 'Your messages and today’s tasks. Leave empty to turn it off.', 'رسائلك ومهام اليوم. اتركه فارغًا لإيقافه.'],
  notifOn: ['Activer les notifications', 'Turn on notifications', 'تفعيل الإشعارات'], notifPush: ['Activées sur cet appareil, même quand l’app est fermée.', 'On for this device, even when the app is closed.', 'مفعّلة على هذا الجهاز حتى عند إغلاق التطبيق.'],
  notifLocal: ['Activées, mais seulement quand l’app est ouverte.', 'On, but only while the app is open.', 'مفعّلة، لكن فقط عندما يكون التطبيق مفتوحًا.'], notifRetry: ['Activer aussi quand l’app est fermée', 'Also turn on when the app is closed', 'تفعيلها أيضًا عند إغلاق التطبيق'],
  notifBlocked: ['Les notifications sont bloquées. Autorise-les pour ce site dans les réglages du navigateur.', 'Notifications are blocked. Allow them for this site in your browser settings.', 'الإشعارات محظورة. اسمح بها لهذا الموقع من إعدادات المتصفح.'],
  notifUnsupported: ['Sur iPhone : touche Partager, puis « Sur l’écran d’accueil », et ouvre l’app depuis son icône.', 'On iPhone: tap Share, then “Add to Home Screen”, and open the app from its icon.', 'على iPhone: اضغط مشاركة ثم «إضافة إلى الشاشة الرئيسية» وافتح التطبيق من أيقونته.'], notifOff: ['Désactiver sur cet appareil', 'Turn off on this device', 'إيقافها على هذا الجهاز'],
  account: ['Compte', 'Account', 'الحساب'], demoBanner: ['Démonstration : les exemples restent sur cet appareil.', 'Demo: the examples stay on this device.', 'نسخة تجريبية: الأمثلة تبقى على هذا الجهاز.'],
  noMessages: ['Aucun message pour le moment.', 'No messages yet.', 'لا رسائل بعد.'], moment: ['Moment', 'Time of day', 'وقت العرض'], moment_all: ['Toute la journée', 'All day', 'طوال اليوم'], moment_morning: ['Le matin (6 h à 12 h)', 'Morning (6:00 to 12:00)', 'صباحًا (6:00 إلى 12:00)'],
  moment_noon: ['L’après-midi (12 h à 18 h)', 'Afternoon (12:00 to 18:00)', 'بعد الظهر (12:00 إلى 18:00)'], moment_evening: ['Le soir (18 h à minuit)', 'Evening (18:00 to midnight)', 'مساءً (18:00 إلى منتصف الليل)'], moment_custom: ['Choisir les heures', 'Choose the hours', 'اختيار الساعات'],
  fromTime: ['De', 'From', 'من'], toTime: ['À', 'To', 'إلى'], shownNow: ['Affiché en ce moment', 'Showing now', 'معروضة الآن'],
  outdated: ['Pour utiliser cette page, lance le fichier supabase/03-flashcards-messages.sql dans l’éditeur SQL de Supabase, puis recharge l’app.', 'To use this page, run supabase/03-flashcards-messages.sql in the Supabase SQL editor, then reload the app.', 'لاستخدام هذه الصفحة شغّل الملف supabase/03-flashcards-messages.sql في محرّر SQL في Supabase ثم أعد تحميل التطبيق.'],

  cards: ['Flashcards', 'Flashcards', 'البطاقات'], addDeck: ['Ajouter un paquet', 'Add a deck', 'أضف مجموعة'], editDeck: ['Modifier le paquet', 'Edit deck', 'تعديل المجموعة'], noDecks: ['Crée un paquet, par exemple « Anglais », puis ajoute tes cartes.', 'Create a deck, such as “English”, then add your cards.', 'أنشئ مجموعة، مثل «الإنجليزية»، ثم أضف بطاقاتك.'],
  addCard: ['Ajouter une carte', 'Add a card', 'أضف بطاقة'], editCard: ['Modifier la carte', 'Edit card', 'تعديل البطاقة'], front: ['Question', 'Question', 'السؤال'], back2: ['Réponse', 'Answer', 'الجواب'], cardAdded: ['Carte ajoutée. Tu peux écrire la suivante.', 'Card added. You can write the next one.', 'أُضيفت البطاقة. يمكنك كتابة التالية.'],
  cardCount: ['Cartes : {n}', 'Cards: {n}', 'البطاقات: {n}'], dueCount: ['À revoir : {n}', 'Due: {n}', 'للمراجعة: {n}'], study: ['Réviser', 'Study', 'مراجعة'], practice: ['Tout revoir', 'Practise all', 'مراجعة الكل'], showCards: ['Voir les cartes', 'See the cards', 'عرض البطاقات'], noCards: ['Ce paquet est vide.', 'This deck is empty.', 'هذه المجموعة فارغة.'],
  syrian: ['Syrien', 'Syrian', 'السوري'], syrianTitle: ['Parler syrien', 'Speak Syrian', 'تكلّم السوري'],
  phraseCount: ['Phrases : {n}', 'Phrases: {n}', 'العبارات: {n}'], readyHint: ['Touche un thème pour lire ses phrases. Dans tes révisions, 5 nouvelles arrivent par jour et par thème. Prononciation : \u20663 = ع\u2069, \u20667 = ح\u2069, 2 = petite coupure dans la gorge. La flèche ↩ montre la réponse habituelle.', 'Tap a topic to read its phrases. In your reviews, 5 new ones arrive a day per topic. Pronunciation: \u20663 = ع\u2069, \u20667 = ح\u2069, 2 = a small catch in the throat. The arrow ↩ shows the usual reply.', 'المس موضوعًا لقراءة عباراته. في مراجعاتك تصل 5 عبارات جديدة يوميًا لكل موضوع. السهم ↩ يدل على الرد المعتاد.'], addReady: ['Ajouter à mes révisions', 'Add to my reviews', 'أضف إلى مراجعاتي'],
  addPhrase: ['Ajouter une phrase', 'Add a phrase', 'أضف عبارة'], editPhrase: ['Modifier la phrase', 'Edit phrase', 'تعديل العبارة'], phraseAdded: ['Phrase ajoutée. Tu peux écrire la suivante.', 'Phrase added. You can write the next one.', 'أُضيفت العبارة. يمكنك كتابة التالية.'], showPhrases: ['Voir et modifier les phrases', 'See and edit the phrases', 'عرض العبارات وتعديلها'],
  meaning: ['Sens', 'Meaning', 'المعنى'], inArabic: ['En arabe', 'In Arabic', 'بالعربية'], latin: ['Prononciation (facultatif)', 'Pronunciation (optional)', 'النطق (اختياري)'], reply: ['Réponse habituelle (facultatif)', 'Usual reply (optional)', 'الرد المعتاد (اختياري)'], deck: ['Paquet', 'Deck', 'المجموعة'],
  voice: ['Voix', 'Voice', 'الصوت'], record: ['Enregistrer la voix', 'Record voice', 'تسجيل الصوت'], reRecord: ['Réenregistrer', 'Record again', 'إعادة التسجيل'], stopRec: ['Arrêter ({n} s sur {max})', 'Stop ({n} s of {max})', 'إيقاف ({n} من {max} ث)'], listen: ['Écouter', 'Listen', 'استماع'], deleteVoice: ['Supprimer la voix', 'Delete voice', 'حذف الصوت'],
  voiceAfter: ['Pour ajouter la voix, enregistre la phrase puis ouvre-la dans la liste.', 'To add a voice, save the phrase, then open it from the list.', 'لإضافة الصوت احفظ العبارة ثم افتحها من القائمة.'], micBlocked: ['Le micro n’est pas accessible. Autorise-le pour ce site dans le navigateur.', 'The microphone isn’t available. Allow it for this site in your browser.', 'الميكروفون غير متاح. اسمح به لهذا الموقع في المتصفح.'], micUnsupported: ['Ce navigateur ne permet pas d’enregistrer la voix.', 'This browser can’t record voice.', 'هذا المتصفح لا يدعم تسجيل الصوت.'], playError: ['Impossible de lire cet enregistrement.', 'This recording can’t be played.', 'تعذّر تشغيل هذا التسجيل.'],
  audioOutdated: ['Pour enregistrer la voix, lance d’abord le fichier supabase/04-audio.sql dans Supabase, puis recharge l’app.', 'To record voice, first run supabase/04-audio.sql in Supabase, then reload the app.', 'لتسجيل الصوت شغّل أولاً الملف supabase/04-audio.sql في Supabase ثم أعد تحميل التطبيق.'],
  showAnswer: ['Voir la réponse', 'Show answer', 'عرض الجواب'], again: ['À revoir', 'Again', 'مرة أخرى'], known: ['Je savais', 'I knew it', 'عرفتها'], left: ['Restantes : {n}', 'Left: {n}', 'المتبقية: {n}'], studyDone: ['Révision terminée !', 'Review finished!', 'انتهت المراجعة!'], practiceNote: ['Entraînement libre : les dates de révision ne changent pas.', 'Free practice: review dates don’t change.', 'تدريب حر: مواعيد المراجعة لا تتغير.'], nextReview: ['Prochaine fois : {d}', 'Next: {d}', 'المرة القادمة: {d}'], deckDelete: ['Supprimer un paquet supprime aussi ses cartes.', 'Deleting a deck also deletes its cards.', 'حذف المجموعة يحذف بطاقاتها أيضًا.'],
};
const COL = { fr: 0, en: 1, ar: 2 };

export const getLang = () => lang;
export function setLang(next) {
  lang = LANGS[next] ? next : 'fr';
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
}
export function t(key, vars = {}) {
  return T[key][COL[lang]].replace(/\{(\w+)\}/g, (_, k) => vars[k]);
}

export const locale = () => ({ fr: 'fr-FR', en: 'en-GB', ar: 'ar-u-nu-latn' })[lang];
const DATE = {
  long: { weekday: 'long', day: 'numeric', month: 'long' }, full: { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }, short: { day: 'numeric', month: 'short' },
  weekday: { weekday: 'short' }, letter: { weekday: 'narrow' }, month: { month: 'long' }, monthShort: { month: 'short' }, letterMonth: { month: 'narrow' }, monthYear: { month: 'long', year: 'numeric' }, year: { year: 'numeric' }, num: { day: 'numeric' },
};
export const fmtDate = (day, style = 'long') => new Intl.DateTimeFormat(locale(), { ...DATE[style], timeZone: 'UTC' }).format(new Date(day + 'T00:00:00Z'));
export const fmtNum = (n, opts) => new Intl.NumberFormat(locale(), opts).format(n);
// Le signe reste à gauche du nombre, même dans une phrase en arabe.
export const fmtSigned = (n) => `\u2066${new Intl.NumberFormat(locale(), { signDisplay: 'exceptZero' }).format(n)}\u2069`;
export const fmtMoney = (n, currency, opts) => fmtNum(n, { ...opts, style: 'currency', currency, maximumFractionDigits: 2, minimumFractionDigits: Number.isInteger(n) ? 0 : 2 });
export const fmtInDays = (n) => new Intl.RelativeTimeFormat(locale(), { numeric: 'auto' }).format(n, 'day');
export const fmtTime = (time) => time.slice(0, 5);
