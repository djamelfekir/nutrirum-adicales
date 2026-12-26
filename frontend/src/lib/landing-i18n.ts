import { Locale } from "./i18n";

export interface LandingSlide {
  src: string;
  title: string;
  caption: string;
  badge: string;
}

export interface LandingCopy {
  navHome: string;
  navCalculator: string;
  navCtaLoggedOut: string;
  navCtaLoggedIn: string;
  heroBadge: string;
  heroTitle: string;
  heroSubtitle: string;
  heroCtaPrimary: string;
  heroCtaSecondary: string;
  heroStats: Array<{ value: string; label: string }>;
  marqueeItems: string[];
  carouselEyebrow: string;
  carouselTitle: string;
  carouselSubtitle: string;
  prevSlide: string;
  nextSlide: string;
  slides: LandingSlide[];
  eduEyebrow: string;
  eduTitle: string;
  eduSubtitle: string;
  eduCards: Array<{ title: string; description: string }>;
  finalCtaTitle: string;
  finalCtaSubtitle: string;
  finalCtaButton: string;
  footerCopyright: string;
  footerTagline: string;
}

export const LANDING_COPY: Record<Locale, LandingCopy> = {
  fr: {
    navHome: "Accueil",
    navCalculator: "Calculateur de Ration",
    navCtaLoggedOut: "Connexion",
    navCtaLoggedIn: "Accéder à l'application",
    heroBadge: "SARL ADICALES Algérie · Nutrition Ruminants",
    heroTitle: "Optimisez la nutrition de vos ruminants avec précision.",
    heroSubtitle:
      "NutriRum by ADICALES — Formulation de rations équilibrées au moindre coût.",
    heroCtaPrimary: "Lancer le calcul de ration",
    heroCtaSecondary: "Découvrir ADICALES",
    heroStats: [
      { value: "INRA / FEDNA", label: "Double référentiel scientifique" },
      { value: "+15% à +25%", label: "Performance laitière & GMQ" },
      { value: "DZD_NONE", label: "Optimisation locale en temps réel" },
    ],
    marqueeItems: [
      "SARL ADICALES — Expert en nutrition animale, prémix & additifs en Algérie",
      "Une ration équilibrée = +15% à +25% de performance laitière et de GMQ",
      "Réduisez vos coûts alimentaires grâce à l'optimisation linéaire au moindre coût",
      "Respect strict des besoins INRA (UF, PDI, Matière Sèche, Minéraux & Vitamines)",
      "Prévention de l'acidose et amélioration de la fertilité du troupeau",
    ],
    carouselEyebrow: "Solutions & Expertise",
    carouselTitle: "La nutrition de précision au service de votre élevage",
    carouselSubtitle:
      "Des matières premières jusqu'à la ration finale distribuée à l'auge.",
    prevSlide: "Slide précédente",
    nextSlide: "Slide suivante",
    slides: [
      {
        src: "/landing/slide-1.jpg",
        badge: "Leader Additifs & Prémix",
        title: "SARL ADICALES",
        caption: "Leader dans la fabrication d'additifs alimentaires, formulation de précision & prémix minéralo-vitaminés.",
      },
      {
        src: "/landing/slide-2.jpg",
        badge: "Vaches Laitières",
        title: "Optimisation Laitière",
        caption: "Maximiser la production sans gaspillage énergétique.",
      },
      {
        src: "/landing/slide-3.jpg",
        badge: "Bovins & Ovins",
        title: "Engraissement Bovin & Ovin",
        caption: "Atteindre vos objectifs de poids au moindre coût/kg.",
      },
      {
        src: "/landing/slide-4.jpg",
        badge: "Terrain & Digital",
        title: "Accompagnement Technique",
        caption: "Des outils digitaux au service des éleveurs et nutritionnistes.",
      },
    ],
    eduEyebrow: "Pédagogie & Performance",
    eduTitle: "Pourquoi calculer une ration équilibrée ?",
    eduSubtitle:
      "Chaque kilo de matière sèche compte. Un bon équilibre protège la santé du troupeau et votre marge.",
    eduCards: [
      {
        title: "Maîtrise des coûts",
        description:
          "Éviter le surdosage de concentrés chers et formuler la ration la plus économique possible.",
      },
      {
        title: "Santé & Bien-être",
        description:
          "Équilibre fibres / énergie pour limiter l'acidose et les troubles métaboliques du rumen.",
      },
      {
        title: "Meilleure rentabilité",
        description:
          "Conversion optimale de la matière sèche en litres de lait ou en gain de poids (GMQ).",
      },
      {
        title: "Méthode scientifique",
        description:
          "Calculs basés sur les références nutritionnelles INRA / FEDNA et adaptables aux matières premières locales (DZD).",
      },
    ],
    finalCtaTitle: "Prêt à formuler votre prochaine ration ?",
    finalCtaSubtitle:
      "Créez votre compte gratuitement et testez NutriRum by ADICALES sur PC et mobile Android.",
    finalCtaButton: "Accéder à NutriRum",
    footerCopyright: "© SARL ADICALES Algérie — www.adicales.com",
    footerTagline: "Aditivos Cálcicos España · Nutrition Ruminants",
  },
  ar: {
    navHome: "الرئيسية",
    navCalculator: "حاسبة العليقة",
    navCtaLoggedOut: "تسجيل الدخول",
    navCtaLoggedIn: "الدخول إلى التطبيق",
    heroBadge: "SARL ADICALES الجزائر · تغذية المجترات",
    heroTitle: "حسّن تغذية مجتراتك بدقة علمية عالية.",
    heroSubtitle: "NutriRum by ADICALES — تركيبة علائق متوازنة بأقل تكلفة.",
    heroCtaPrimary: "ابدأ حساب العليقة",
    heroCtaSecondary: "اكتشف ADICALES",
    heroStats: [
      { value: "INRA / FEDNA", label: "مرجع علمي مزدوج" },
      { value: "+15% إلى +25%", label: "تحسن في الأداء والإنتاج" },
      { value: "DZD_NONE", label: "تحسين محلي مباشر في الوقت الفعلي" },
    ],
    marqueeItems: [
      "SARL ADICALES — خبرة في التغذية الحيوانية، المركزات والإضافات بالجزائر",
      "عليقة متوازنة = +15% إلى +25% من إنتاج الحليب ومعدل النمو اليومي",
      "قلّص تكاليف التغذية بفضل التحسين الرياضي بأقل تكلفة",
      "احترام دقيق لاحتياجات INRA (الطاقة، البروتين، المادة الجافة، المعادن والفيتامينات)",
      "الوقاية من الحُماض وتحسين خصوبة وصحة القطيع",
    ],
    carouselEyebrow: "الحلول والخبرة",
    carouselTitle: "تغذية دقيقة في خدمة مشروعك الفلاحي",
    carouselSubtitle: "من المواد الأولية المحلية إلى العليقة النهائية الموزعة للقطيع.",
    prevSlide: "الشريحة السابقة",
    nextSlide: "الشريحة التالية",
    slides: [
      {
        src: "/landing/slide-1.jpg",
        badge: "رائد الإضافات والمركزات",
        title: "SARL ADICALES",
        caption: "شركتنا رائدة في تصنيع الإضافات الغذائية، التركيبات الدقيقة والمركزات المعدنية والفيتامينات.",
      },
      {
        src: "/landing/slide-2.jpg",
        badge: "أبقار حلوب",
        title: "تحسين إنتاج الحليب",
        caption: "تعظيم الإدرار بدون هدر في الطاقة أو التكاليف.",
      },
      {
        src: "/landing/slide-3.jpg",
        badge: "أبقار وأغنام",
        title: "تسمين الأبقار والأغنام",
        caption: "بلوغ أهداف الوزن المطلوبة بأقل تكلفة للكيلوغرام.",
      },
      {
        src: "/landing/slide-4.jpg",
        badge: "ميداني ورقمي",
        title: "مرافقة تقنية مستمرة",
        caption: "أدوات رقمية حديثة في خدمة المربين وأخصائيي التغذية.",
      },
    ],
    eduEyebrow: "أهمية التوازن الغذائي",
    eduTitle: "لماذا يجب حساب عليقة متوازنة؟",
    eduSubtitle: "كل كيلوغرام من المادة الجافة يصنع الفرق في صحة القطيع وفي أرباحك.",
    eduCards: [
      {
        title: "التحكم في التكاليف",
        description: "تجنب الإفراط في الأعلاف المركزة المكلفة وتحضير العليقة الأكثر اقتصاداً.",
      },
      {
        title: "الصحة والرفاهية",
        description: "توازن الألياف والطاقة للحد من الحُماض والاضطرابات الأيضية للكرش.",
      },
      {
        title: "مردودية أفضل",
        description: "تحويل أمثل للمادة الجافة إلى حليب أو زيادة في الوزن اليومي.",
      },
      {
        title: "منهج علمي دقيق",
        description: "حسابات مبنية على مراجع INRA / FEDNA ومتكيفة مع المواد الأولية المحلية (دج).",
      },
    ],
    finalCtaTitle: "هل أنت مستعد لحساب عليقتك القادمة؟",
    finalCtaSubtitle: "أنشئ حسابك مجاناً وجرب NutriRum by ADICALES على الحاسوب وهاتف أندرويد.",
    finalCtaButton: "الدخول إلى NutriRum",
    footerCopyright: "© SARL ADICALES Algérie — www.adicales.com",
    footerTagline: "Aditivos Cálcicos España · تغذية المجترات",
  },
  es: {
    navHome: "Inicio",
    navCalculator: "Calculadora de Ración",
    navCtaLoggedOut: "Iniciar sesión",
    navCtaLoggedIn: "Acceder a la aplicación",
    heroBadge: "SARL ADICALES Argelia · Nutrición de Rumiantes",
    heroTitle: "Optimice la nutrición de sus rumiantes con precisión.",
    heroSubtitle: "NutriRum by ADICALES — Formulación de raciones equilibradas al mínimo coste.",
    heroCtaPrimary: "Iniciar cálculo de ración",
    heroCtaSecondary: "Descubrir ADICALES",
    heroStats: [
      { value: "INRA / FEDNA", label: "Doble referencia científica" },
      { value: "+15% a +25%", label: "Mejor eficiencia alimentaria" },
      { value: "DZD_NONE", label: "Optimización local en tiempo real" },
    ],
    marqueeItems: [
      "SARL ADICALES — Experto en nutrición animal, premix y aditivos en Argelia",
      "Una ración equilibrada = +15% a +25% de rendimiento lácteo y GMD",
      "Reduzca sus costes alimentarios con optimización lineal al mínimo coste",
      "Cumplimiento estricto de necesidades INRA / FEDNA (Energía, Proteína, MS, Minerales)",
      "Prevención de la acidosis y mejora de la fertilidad del rebaño",
    ],
    carouselEyebrow: "Soluciones y Experiencia",
    carouselTitle: "Nutrición de precisión al servicio de su explotación",
    carouselSubtitle: "Desde las materias primas locales hasta la ración final en pesebre.",
    prevSlide: "Diapositiva anterior",
    nextSlide: "Siguiente diapositiva",
    slides: [
      {
        src: "/landing/slide-1.jpg",
        badge: "Líder en Aditivos y Premix",
        title: "SARL ADICALES",
        caption: "Líder en la fabricación de aditivos alimentarios, formulación de precisión y premix mineralo-vitamínicos.",
      },
      {
        src: "/landing/slide-2.jpg",
        badge: "Vacuno Lechero",
        title: "Optimización Lechera",
        caption: "Maximizar la producción sin desperdicio energético.",
      },
      {
        src: "/landing/slide-3.jpg",
        badge: "Vacuno y Ovino",
        title: "Cebo Bovino y Ovino",
        caption: "Alcanzar sus objetivos de peso al menor coste/kg.",
      },
      {
        src: "/landing/slide-4.jpg",
        badge: "Campo y Digital",
        title: "Acompañamiento Técnico",
        caption: "Herramientas digitales para ganaderos y nutrólogos.",
      },
    ],
    eduEyebrow: "Formación y Rentabilidad",
    eduTitle: "¿Por qué calcular una ración equilibrada?",
    eduSubtitle: "Cada kilo de materia seca cuenta para la salud del ganado y su margen.",
    eduCards: [
      {
        title: "Control de costes",
        description: "Evitar la sobredosificación de concentrados caros y formular al mínimo coste.",
      },
      {
        title: "Salud y bienestar",
        description: "Equilibrio fibra / energía para reducir acidosis y trastornos metabólicos.",
      },
      {
        title: "Mayor rentabilidad",
        description: "Conversión óptima de la materia seca en leche o ganancia diaria de peso.",
      },
      {
        title: "Método científico",
        description: "Cálculos basados en normas INRA / FEDNA adaptables a materias primas locales (DZD).",
      },
    ],
    finalCtaTitle: "¿Listo para formular su próxima ración?",
    finalCtaSubtitle: "Cree su cuenta gratuita y pruebe NutriRum by ADICALES en PC y Android.",
    finalCtaButton: "Acceder a NutriRum",
    footerCopyright: "© SARL ADICALES Algérie — www.adicales.com",
    footerTagline: "Aditivos Cálcicos España · Nutrición de Rumiantes",
  },
  en: {
    navHome: "Home",
    navCalculator: "Ration Calculator",
    navCtaLoggedOut: "Sign in",
    navCtaLoggedIn: "Open application",
    heroBadge: "SARL ADICALES Algeria · Ruminant Nutrition",
    heroTitle: "Optimize your ruminant nutrition with precision.",
    heroSubtitle: "NutriRum by ADICALES — Least-cost balanced ration formulation.",
    heroCtaPrimary: "Start ration calculation",
    heroCtaSecondary: "Discover ADICALES",
    heroStats: [
      { value: "INRA / FEDNA", label: "Dual scientific standard" },
      { value: "+15% to +25%", label: "Higher feed performance" },
      { value: "DZD_NONE", label: "Real-time local optimization" },
    ],
    marqueeItems: [
      "SARL ADICALES — Expert in animal nutrition, premixes & additives in Algeria",
      "A balanced ration = +15% to +25% milk yield and daily weight gain",
      "Lower your feed costs with least-cost linear optimization",
      "Strict compliance with INRA / FEDNA requirements (Energy, Protein, DM, Minerals)",
      "Acidosis prevention and improved herd fertility",
    ],
    carouselEyebrow: "Solutions & Expertise",
    carouselTitle: "Precision nutrition built for modern livestock farms",
    carouselSubtitle: "From local raw materials right to the final ration delivered at the bunk.",
    prevSlide: "Previous slide",
    nextSlide: "Next slide",
    slides: [
      {
        src: "/landing/slide-1.jpg",
        badge: "Leader in Additives & Premix",
        title: "SARL ADICALES",
        caption: "Leading manufacturer of feed additives, precision formulation & mineral-vitamin premixes.",
      },
      {
        src: "/landing/slide-2.jpg",
        badge: "Dairy Cattle",
        title: "Dairy Optimization",
        caption: "Maximize milk production without wasting energy.",
      },
      {
        src: "/landing/slide-3.jpg",
        badge: "Beef & Sheep",
        title: "Beef & Sheep Fattening",
        caption: "Hit your target weight gains at the lowest cost per kg.",
      },
      {
        src: "/landing/slide-4.jpg",
        badge: "Field & Digital",
        title: "Technical Support",
        caption: "Digital tools empowering farmers and nutritionists.",
      },
    ],
    eduEyebrow: "Why It Matters",
    eduTitle: "Why formulate a balanced ration?",
    eduSubtitle: "Every kilogram of dry matter impacts herd health and farm profitability.",
    eduCards: [
      {
        title: "Cost control",
        description: "Avoid overfeeding expensive concentrates and formulate the most economical ration.",
      },
      {
        title: "Health & welfare",
        description: "Balance fiber and energy to prevent acidosis and metabolic disorders.",
      },
      {
        title: "Better profitability",
        description: "Optimal conversion of dry matter into milk liters or daily weight gain.",
      },
      {
        title: "Scientific method",
        description: "Calculations grounded in INRA / FEDNA references adapted to local feeds (DZD).",
      },
    ],
    finalCtaTitle: "Ready to formulate your next ration?",
    finalCtaSubtitle: "Create your free account and use NutriRum by ADICALES on desktop and Android.",
    finalCtaButton: "Open NutriRum",
    footerCopyright: "© SARL ADICALES Algérie — www.adicales.com",
    footerTagline: "Aditivos Cálcicos España · Ruminant Nutrition",
  },
};
