import { defaultLocale, isLocale, locales, type Locale } from "@/lib/i18n";

export type PublicMessageKey =
  | "brandTagline"
  | "eyebrow"
  | "titlePrimary"
  | "titleAccent"
  | "description"
  | "getStarted"
  | "signIn";

export type TranslationStatus = "reviewed" | "fallback";

export const englishMessages: Record<PublicMessageKey, string> = {
  brandTagline: "Social growth services",
  eyebrow: "Built for resellers",
  titlePrimary: "Social growth",
  titleAccent: "made simpler.",
  description: "Run your services, orders, wallet, and customer support from one clear, professional workspace.",
  getStarted: "Get started",
  signIn: "Sign in",
};

const messages: Record<Locale, Record<PublicMessageKey, string>> = {
  en: englishMessages,
  hi: {
    brandTagline: "सोशल ग्रोथ सेवाएँ",
    eyebrow: "रीसेलर्स के लिए बनाया गया",
    titlePrimary: "सोशल ग्रोथ",
    titleAccent: "अब और आसान।",
    description: "एक स्पष्ट, पेशेवर वर्कस्पेस से अपनी सेवाएँ, ऑर्डर, वॉलेट और ग्राहक सहायता संभालें।",
    getStarted: "शुरू करें",
    signIn: "साइन इन",
  },
  es: {
    brandTagline: "Servicios de crecimiento en redes sociales",
    eyebrow: "Diseñado para revendedores",
    titlePrimary: "Crecimiento social",
    titleAccent: "más sencillo.",
    description: "Gestiona tus servicios, pedidos, saldo y atención al cliente desde un espacio de trabajo claro y profesional.",
    getStarted: "Comenzar",
    signIn: "Iniciar sesión",
  },
  fr: {
    brandTagline: "Services de croissance sur les réseaux sociaux",
    eyebrow: "Conçu pour les revendeurs",
    titlePrimary: "La croissance sociale",
    titleAccent: "en toute simplicité.",
    description: "Gérez vos services, commandes, portefeuille et assistance client depuis un espace de travail clair et professionnel.",
    getStarted: "Commencer",
    signIn: "Se connecter",
  },
  de: {
    brandTagline: "Social-Media-Wachstumsdienste",
    eyebrow: "Für Wiederverkäufer entwickelt",
    titlePrimary: "Social-Media-Wachstum",
    titleAccent: "ganz einfach.",
    description: "Verwalte Services, Bestellungen, Guthaben und Kundensupport an einem übersichtlichen, professionellen Ort.",
    getStarted: "Jetzt starten",
    signIn: "Anmelden",
  },
  ar: {
    brandTagline: "خدمات نمو وسائل التواصل الاجتماعي",
    eyebrow: "مصمم لمُعيدي البيع",
    titlePrimary: "النمو على وسائل التواصل",
    titleAccent: "أصبح أسهل.",
    description: "أدر خدماتك وطلباتك ومحفظتك ودعم العملاء من مساحة عمل احترافية وواضحة.",
    getStarted: "ابدأ الآن",
    signIn: "تسجيل الدخول",
  },
  pt: {
    brandTagline: "Serviços de crescimento nas redes sociais",
    eyebrow: "Feito para revendedores",
    titlePrimary: "Crescimento social",
    titleAccent: "de forma simples.",
    description: "Gerencie serviços, pedidos, carteira e suporte ao cliente em um espaço de trabalho claro e profissional.",
    getStarted: "Começar",
    signIn: "Entrar",
  },
  ru: {
    brandTagline: "Услуги для продвижения в соцсетях",
    eyebrow: "Для реселлеров",
    titlePrimary: "Продвижение в соцсетях",
    titleAccent: "стало проще.",
    description: "Управляйте услугами, заказами, балансом и поддержкой клиентов в удобном профессиональном кабинете.",
    getStarted: "Начать",
    signIn: "Войти",
  },
  zh: {
    brandTagline: "社交媒体增长服务",
    eyebrow: "专为转售商打造",
    titlePrimary: "社交媒体增长",
    titleAccent: "轻松实现。",
    description: "在清晰专业的工作空间中管理服务、订单、钱包和客户支持。",
    getStarted: "立即开始",
    signIn: "登录",
  },
  ja: {
    brandTagline: "ソーシャルメディア成長サービス",
    eyebrow: "リセラー向けに設計",
    titlePrimary: "ソーシャルメディアの成長を",
    titleAccent: "もっと簡単に。",
    description: "サービス、注文、ウォレット、カスタマーサポートを、わかりやすくプロフェッショナルなワークスペースで管理できます。",
    getStarted: "今すぐ始める",
    signIn: "ログイン",
  },
  id: {
    brandTagline: "Layanan pertumbuhan media sosial",
    eyebrow: "Dirancang untuk reseller",
    titlePrimary: "Pertumbuhan sosial",
    titleAccent: "jadi lebih mudah.",
    description: "Kelola layanan, pesanan, saldo, dan dukungan pelanggan dari satu ruang kerja yang jelas dan profesional.",
    getStarted: "Mulai",
    signIn: "Masuk",
  },
  tr: {
    brandTagline: "Sosyal medya büyüme hizmetleri",
    eyebrow: "Bayiler için tasarlandı",
    titlePrimary: "Sosyal medya büyümesi",
    titleAccent: "artık daha kolay.",
    description: "Hizmetlerinizi, siparişlerinizi, bakiyenizi ve müşteri desteğini tek bir sade ve profesyonel çalışma alanından yönetin.",
    getStarted: "Başlayın",
    signIn: "Giriş yap",
  },
};

export const translationStatus: Record<Locale, TranslationStatus> = {
  en: "reviewed",
  hi: "fallback",
  es: "fallback",
  fr: "fallback",
  de: "fallback",
  ar: "fallback",
  pt: "fallback",
  ru: "fallback",
  zh: "fallback",
  ja: "fallback",
  id: "fallback",
  tr: "fallback",
};

export function getPublicMessage(locale: string, key: PublicMessageKey): string {
  if (!isLocale(locale) || locale === defaultLocale) return englishMessages[key];
  return messages[locale][key];
}

export function isReviewedLocale(locale: string): locale is Locale {
  return isLocale(locale) && translationStatus[locale] === "reviewed";
}

export function incompleteLocales() {
  return locales.filter((locale) => translationStatus[locale] !== "reviewed");
}
