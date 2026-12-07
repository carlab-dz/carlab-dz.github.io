/* ==========================================================================
   CARLAB — RÉGLAGES DU SITE
   C'est le SEUL fichier à modifier. Remplissez les "" vides, enregistrez,
   puis remettez le dossier en ligne (voir LISEZ-MOI.md).
   ========================================================================== */
window.CARLAB = {

  /* ---------- Coordonnées ---------- */
  phoneDisplay: "0670 41 84 13",          // affiché sur le site
  phoneIntl:    "+213670418413",          // utilisé pour le bouton « Appeler »
  whatsapp:     "213670418413",           // numéro WhatsApp, sans + ni 0 au début
  email:        "contactpro.carlab@gmail.com",
  instagram:    "https://www.instagram.com/carlab_dz_/",
  instagramHandle: "@carlab_dz_",
  address:      "Cité 11 Décembre 1960 n°43, Kartala, Baba Hassen, Alger",
  mapsQuery:    "Carlab Baba Hassen Alger",   // ce que Google Maps recherche
  googleReviewsUrl: "https://www.google.com/maps/place/Carlab+dz/@36.6981726,2.9799087,17z/data=!4m8!3m7!1s0x128e53d38b7f7fa9:0x2e3b087e66925b64!8m2!3d36.6981726!4d2.9799087!9m1!1b1!16s%2Fg%2F11ygkqfk7p?hl=fr",   // fiche Google « Carlab dz », ouverte directement sur l'onglet Avis (5,0 · 18 avis le 2026-11-30)
  hours:        "Sam – jeu · 9h – 18h · fermé le vendredi",   // = fiche Google (mis à jour le 2026-11-25)

  /* ---------- Réception des demandes de devis ---------- */
  // 1) Google Sheets + e-mail + Google Agenda : l'URL du script « Carlab devis » (compte contactpro.carlab, LISEZ-MOI étape 2)
  sheetsWebhook: "https://script.google.com/macros/s/AKfycbyqn29t8vhBJn4OJAUipSD6AaAdo3DNTTXcUVAi330EZgllRossAE7eqmXbmhIZZg0yPQ/exec",
  // 2) Netlify Forms : seulement si le site est hébergé sur Netlify. Le site est sur Cloudflare Pages → false.
  netlifyForms: false,
  // Quoi qu'il arrive, le client peut toujours envoyer sa demande sur WhatsApp en un clic.

  /* ---------- Agenda du devis (étape « Créneau ») ----------
     Les créneaux déjà pris sont lus dans votre Google Agenda (par le script Google de l'étape 2).
     Gardez ces valeurs identiques à AGENDA dans integrations/google-apps-script.gs.
     closedDays : 0 = dimanche … 5 = vendredi … 6 = samedi                         */
  agenda: {
    open: "09:00",          // premier créneau
    close: "18:00",         // fermeture (le dernier créneau finit à cette heure)
    slotMinutes: 60,        // durée d'un créneau
    closedDays: [5],        // fermé le vendredi
    daysAhead: 14,          // jours proposés
    minNoticeHours: 2       // délai minimum avant un rendez-vous
  },

  /* ---------- Règle de prix PPF ----------
     Masque avant + 2 pare-chocs : le pare-chocs avant est déjà dans le masque → les 2 pare-chocs comptent à 50 %.
     (0.5 = 50 %, 0.6 = 60 %…). Avec « Voiture complète », masque et pare-chocs sont « Inclus ». */
  ppfPareChocsAvecMasque: 0.5,

  /* ---------- Publicité & statistiques (laisser "" si pas utilisé) ---------- */
  metaPixelId:   "1704307924393799",   // Facebook / Instagram Ads — pixel « Carlab site » (portefeuille Carlab BM 2, compte pub Carlab 1)
  ga4Id:         "G-FBRDYLR23B",   // Google Analytics 4 — compte « Carlab », propriété « Carlab site » (compte Google contactpro.carlab)
  tiktokPixelId: "",   // TikTok Ads — ex. "C1ABCDEF..."

  /* ---------- Pages spéciales pour les pubs ----------
     Lien de pub : https://VOTRE-SITE/?s=ppf  → titre + devis adaptés au PPF.
     Valeurs possibles : ppf, fume, ceramique, covering, polissage, interieur
     title = la question du visiteur, accent = la réponse, tab = titre de l'onglet du navigateur.
     \u00a0 = espace insécable (garde le « ? » collé au dernier mot).                    */
  variants: {
    ppf: {
      eyebrow: "Film de protection PPF · Baba Hassen",
      tab: "Film PPF à Alger",
      title: "Vous voulez protéger votre peinture d'origine ?",
      accent: "Vous êtes au bon endroit.",
      sub: "Un film transparent qui encaisse gravillons, rayures et UV à la place de votre vernis. Une portière repeinte, c'est 10 à 50 millions de moins à la revente : le PPF garde votre peinture d'origine.",
      service: "ppf"
    },
    fume: {
      eyebrow: "Vitres teintées · Baba Hassen",
      tab: "Vitres teintées à Alger",
      title: "Vous cherchez un fumé posé dans les règles\u00a0?",
      accent: "Vous êtes au bon endroit.",
      sub: "Moins de chaleur, moins d'UV, plus de discrétion. Posé sans bulles ni décoloration, selon les normes en vigueur. Essayez votre teinte sur le simulateur, on s'occupe du reste.",
      service: "fume"
    },
    ceramique: {
      eyebrow: "Protection céramique · Baba Hassen",
      tab: "Protection céramique à Alger",
      title: "Vous voulez une brillance qui dure des années\u00a0?",
      accent: "Vous êtes au bon endroit.",
      sub: "Une couche dure et ultra-brillante : l'eau perle, la saleté glisse, et chaque lavage devient un jeu d'enfant. Formules 3 ou 5 ans.",
      service: "ceramique"
    },
    covering: {
      eyebrow: "Covering · Baba Hassen",
      tab: "Covering à Alger",
      title: "Envie d'une autre couleur, sans repeindre\u00a0?",
      accent: "Vous êtes au bon endroit.",
      sub: "Brillant, satiné, mat ou texturé : un nouveau look, réversible, qui protège aussi votre peinture d'origine.",
      service: "covering"
    },
    polissage: {
      eyebrow: "Correction du vernis · Baba Hassen",
      tab: "Polissage et correction du vernis à Alger",
      title: "Micro-rayures, hologrammes, vernis terne\u00a0?",
      accent: "Vous êtes au bon endroit.",
      sub: "Micro-rayures, hologrammes et traces de lavage effacés par polissage et lustrage, à la main, dans notre atelier.",
      service: "polissage"
    },
    interieur: {
      eyebrow: "Detailing intérieur · Baba Hassen",
      tab: "Nettoyage intérieur à Alger",
      title: "Taches, odeurs, sièges fatigués\u00a0?",
      accent: "Vous êtes au bon endroit.",
      sub: "Nettoyage complet à la vapeur, antibactérien, désodorisation et protection des surfaces.",
      service: "interieur"
    }
  }
};
