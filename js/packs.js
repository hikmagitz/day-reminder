// Paquets prêts à l'emploi : phrases de tous les jours en arabe syrien (Damas).
// Une ligne : français | anglais | arabe | prononciation | réponse (facultatif).
// Prononciation : 3 = ع, 7 = ح, 2 = coup de glotte (le ق se dit souvent comme ça à Damas).
const PACKS = [
  { id: 'welcome', color: 2, name: ['Syrien : accueillir des invités', 'Syrian: welcoming guests'], lines: `
Bienvenue !|Welcome!|أهلا وسهلا|ahla w sahla|أهلين، ahlen
Entre, je t’en prie (à un homme)|Come in, please (to a man)|تفضّل|tfaddal
Entre, je t’en prie (à une femme)|Come in, please (to a woman)|تفضّلي|tfaddali
Entrez, je vous en prie (à plusieurs)|Come in, please (to several people)|تفضّلوا|tfaddalo
Vous illuminez la maison (à des invités qui arrivent)|You light up the house (to arriving guests)|نوّرتونا|nawwartouna
Asseyez-vous, mettez-vous à l’aise|Sit down, make yourselves comfortable|ارتاحوا|rta7o
Fais comme chez toi (à un homme)|Make yourself at home (to a man)|البيت بيتك|el-bet betak
Tu nous as manqué (à un homme)|We missed you (to a man)|اشتقنالك|chta2nalak
Qu’est-ce que tu bois ? (à un homme)|What will you drink? (to a man)|شو بتشرب؟|chou btechrab?
Tu veux du thé ou du café ? (à un homme)|Would you like tea or coffee? (to a man)|بدك شاي ولا قهوة؟|baddak chay wella 2ahwe?
Bon appétit|Enjoy your meal|صحتين|sa7ten|على قلبك، 3ala 2albak
Reste encore un peu (à un homme)|Stay a little longer (to a man)|خليك شوي|khallik chway
Il est encore tôt ! (quand un invité veut partir)|It’s still early! (when a guest wants to leave)|لسا بكير|lessa bakkir` },
  { id: 'greet', color: 1, name: ['Syrien : saluer', 'Syrian: greetings'], lines: `
Salut / Bonjour (à tout moment)|Hello (any time)|مرحبا|mar7aba|أهلين، ahlen
Que la paix soit sur vous|Peace be upon you|السلام عليكم|es-salamou 3alaykom|وعليكم السلام، w 3alaykom es-salam
Bonjour (le matin)|Good morning|صباح الخير|saba7 el-kher|صباح النور، saba7 en-nour
Bonsoir|Good evening|مسا الخير|masa l-kher|مسا النور، masa n-nour
Comment vas-tu ? (à un homme)|How are you? (to a man)|كيفك؟|kifak?
Comment vas-tu ? (à une femme)|How are you? (to a woman)|كيفك؟|kifek?
Comment allez-vous ? (à plusieurs)|How are you? (to several people)|كيفكن؟|kifkon?
Quelles sont les nouvelles ? (à un homme)|What’s new? (to a man)|شو أخبارك؟|chou akhbarak?
Ça va bien, Dieu merci|I’m well, thank God|منيح، الحمد لله|mni7, el-7amdella
Comment va ta famille ? (à un homme)|How is your family? (to a man)|كيف أهلك؟|kif ahlak?
Comment tu t’appelles ? (à un homme)|What’s your name? (to a man)|شو اسمك؟|chou esmak?
Je m’appelle…|My name is…|اسمي…|esmi…
Enchanté|Nice to meet you|تشرّفنا|tcharrafna
Au revoir|Goodbye|مع السلامة|ma3 es-salame|الله معك، alla ma3ak
Bonne nuit (à un homme)|Good night (to a man)|تصبح على خير|tesba7 3ala kher|وإنت من أهله، w enta men ahlo` },
  { id: 'thank', color: 3, name: ['Syrien : remercier', 'Syrian: saying thank you'], lines: `
Merci beaucoup|Thank you very much|شكرا كتير|choukran ktir
Merci (pour un repas, un cadeau, un service)|Thank you (for a meal, a gift, a favour)|يسلموا|yeslamo
Merci, que tes mains soient bénies (à un homme)|Thank you, bless your hands (to a man)|يسلموا إيديك|yeslamo idek|الله يسلمك، alla ysallmak
Bon courage / Merci pour ton travail (à un homme)|Well done, thanks for your hard work (to a man)|يعطيك العافية|ya3tik el-3afye|الله يعافيك، alla y3afik
De rien|You’re welcome|عفوا|3afwan
Mais non, c’est normal ! (quand on te remercie)|Oh, don’t mention it! (when someone thanks you)|ولو!|walaw!
S’il te plaît (à un homme)|Please (to a man)|لو سمحت|law sama7t
Que Dieu te garde (merci chaleureux, à un homme)|God keep you (a warm thank you, to a man)|الله يخليك|alla ykhallik
Le repas est très bon|The food is very good|الأكل طيب كتير|el-akl tayyeb ktir
Que ta table soit toujours garnie (l’invité, après le repas)|May your table always be full (the guest, after the meal)|سفرة دايمة|sefra dayme|صحتين، sa7ten
On t’a donné du travail (l’invité, à un homme)|We’ve put you to trouble (the guest, to a man)|غلّبناك معنا|ghallabnak ma3na|ولو!، walaw!
Désolé (dit par un homme)|Sorry (said by a man)|آسف|asef` },
  { id: 'talk', color: 7, name: ['Syrien : discuter', 'Syrian: small talk'], lines: `
Qu’est-ce que tu fais aujourd’hui ? (à un homme)|What are you doing today? (to a man)|شو عم تعمل اليوم؟|chou 3am ta3mel el-yom?
D’où viens-tu ? (à un homme)|Where are you from? (to a man)|من وين إنت؟|men wen enta?
Où habites-tu ? (à un homme)|Where do you live? (to a man)|وين ساكن؟|wen saken?
Comment va le travail ?|How is work?|كيف الشغل؟|kif ech-cheghel?
Il fait beau aujourd’hui|The weather is nice today|الطقس حلو اليوم|et-ta2s 7elo el-yom
Il fait très froid aujourd’hui|It’s very cold today|اليوم برد كتير|el-yom bard ktir
Il fait très chaud aujourd’hui|It’s very hot today|اليوم شوب كتير|el-yom chob ktir
Je suis un peu fatigué (dit par un homme)|I’m a bit tired (said by a man)|أنا تعبان شوي|ana ta3ban chway
Vraiment ?|Really?|عنجد؟|3anjad?
Bien sûr|Of course|أكيد|akid
Ce n’est pas grave|No problem|مو مشكلة|mou mechkle
Je n’ai pas compris|I didn’t understand|ما فهمت|ma fhemt
Parle doucement, s’il te plaît (à un homme)|Speak slowly, please (to a man)|احكي شوي شوي، لو سمحت|e7ki chway chway, law sama7t
J’apprends l’arabe|I’m learning Arabic|عم إتعلم عربي|3am et3allam 3arabi
Tu as besoin de quelque chose ? (avant de partir, à un homme)|Do you need anything? (before leaving, to a man)|بدك شي؟|baddak chi?|سلامتك، salamtak` },
  { id: 'wish', color: 4, name: ['Syrien : les bons souhaits', 'Syrian: good wishes'], lines: `
Félicitations|Congratulations|مبروك|mabrouk|الله يبارك فيك، alla ybarek fik
Après une douche ou une coupe de cheveux|After a shower or a haircut|نعيما|na3iman|الله ينعم عليك، alla yen3am 3alek
Bon rétablissement (à un homme)|Get well soon (to a man)|سلامتك|salamtak|الله يسلمك، alla ysallmak
Content que tu sois bien arrivé|Glad you arrived safely|الحمد لله عالسلامة|el-7amdella 3as-salame|الله يسلمك، alla ysallmak
Bonne fête / Joyeux anniversaire (à un homme)|Happy holiday / Happy birthday (to a man)|كل عام وإنت بخير|kel 3am w enta bkher|وإنت بخير، w enta bkher
Si Dieu le veut|God willing|إن شاء الله|nchalla` },
];

// Un paquet syrien se reconnaît à son nom, que l'app ne laisse pas modifier.
const NAMES = new Set(PACKS.flatMap((p) => p.name));
export const isSyrian = (deck) => NAMES.has(deck.name) || isOwnPack(deck);

// Au dos d'une carte : l'arabe, la prononciation, puis la réponse après une flèche.
export const joinPhrase = ({ arabic, latin, reply }) => [arabic, latin, reply && `↩ ${reply}`].filter(Boolean).join('\n');
export function splitPhrase(back) {
  const [main, reply = ''] = back.split(/\n?↩ ?/);
  const [arabic, ...latin] = main.split('\n');
  return { arabic, latin: latin.join(' '), reply };
}

const english = (latin) => latin.replace(/ch/g, 'sh').replace(/ou/g, 'u');
// Paquet créé quand la personne écrit ses propres phrases.
const OWN = ['Syrien : mes phrases', 'Syrian: my phrases'];
export const ownPackName = (lang) => OWN[lang === 'en' ? 1 : 0];
export const isOwnPack = (deck) => OWN.includes(deck.name);

const PER_DAY = 5; // cinq nouvelles phrases par jour, pour ne pas tout recevoir d'un coup

// Paquets dans la langue de l'app. L'explication est en français quand l'app est en arabe.
export function readyPacks(lang) {
  const en = lang === 'en';
  return PACKS.map((p) => ({
    id: p.id,
    color: p.color,
    names: p.name,
    name: p.name[en ? 1 : 0],
    cards: p.lines.trim().split('\n').map((line, i) => {
      const [fr, eng, ar, latin, reply] = line.split('|');
      const say = (x) => (en ? english(x) : x);
      const answer = reply && reply.split('، ');
      return {
        front: en ? eng : fr,
        back: joinPhrase({ arabic: ar, latin: say(latin), reply: answer ? `${answer[0]}\n${say(answer[1])}` : '' }),
        wait: Math.floor(i / PER_DAY),
      };
    }),
  }));
}
