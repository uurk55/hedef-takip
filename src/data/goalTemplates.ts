// src/data/goalTemplates.ts
import { GoalCategory } from "../store/goalsStore";

export interface GoalTemplate {
  id: string;
  title: string;
  category: GoalCategory;
  description: string;
  icon: string;
  color: string;
  steps: string[];
  duration: number; // gün cinsinden
  popular?: boolean;
}

export const GOAL_TEMPLATES: GoalTemplate[] = [
  // SAĞLIK
  {
    id: "health-1",
    title: "30 Gün Spor Challenge",
    category: "Sağlık",
    description: "Her gün en az 30 dakika egzersiz yap",
    icon: "fitness",
    color: "#22d3ee",
    steps: [
      "Hafta 1: Günde 15 dk yürüyüş",
      "Hafta 2: Günde 20 dk yürüyüş + 10 şınav",
      "Hafta 3: Günde 30 dk kardiyo",
      "Hafta 4: Günde 30 dk kardiyo + güç antrenmanı",
    ],
    duration: 30,
    popular: true,
  },
  {
    id: "health-2",
    title: "Günde 2 Litre Su İç",
    category: "Sağlık",
    description: "Sağlıklı yaşam için yeterli su tüket",
    icon: "water",
    color: "#22d3ee",
    steps: [
      "Sabah kalkar kalkmaz 1 bardak su",
      "Öğle yemeğinden önce 2 bardak",
      "Akşam yemeğinden önce 2 bardak",
      "Yatmadan önce 1 bardak",
    ],
    duration: 21,
    popular: true,
  },
  {
    id: "health-3",
    title: "Erken Kalkma Alışkanlığı",
    category: "Sağlık",
    description: "Her gün saat 06:00'da uyan",
    icon: "sunny",
    color: "#22d3ee",
    steps: [
      "Hafta 1: 07:30'da uyan",
      "Hafta 2: 07:00'da uyan",
      "Hafta 3: 06:30'da uyan",
      "Hafta 4: 06:00'da uyan",
    ],
    duration: 28,
  },
  {
    id: "health-4",
    title: "Sağlıklı Beslenme",
    category: "Sağlık",
    description: "Fast food'u bırak, ev yemeklerine geç",
    icon: "nutrition",
    color: "#22d3ee",
    steps: [
      "Haftalık menü planla",
      "Market listesi hazırla",
      "Günde 5 porsiyon sebze-meyve",
      "Şekerli içecekleri bırak",
    ],
    duration: 30,
  },

  // KARİYER
  {
    id: "career-1",
    title: "Yeni Bir Dil Öğren",
    category: "Kariyer",
    description: "Günde 20 dakika dil çalış",
    icon: "language",
    color: "#4ECDC4",
    steps: [
      "Dil uygulaması indir (Duolingo vb.)",
      "Günlük 20 dk pratik yap",
      "Haftada 1 video/podcast dinle",
      "Ayda 1 native speaker ile konuş",
    ],
    duration: 90,
    popular: true,
  },
  {
    id: "career-2",
    title: "Kitap Okuma Hedefi",
    category: "Kariyer",
    description: "Ayda 2 kitap bitir",
    icon: "book",
    color: "#4ECDC4",
    steps: [
      "Okuma listesi oluştur",
      "Günde 30 sayfa oku",
      "Okuduklarını not al",
      "Kitap özeti yaz",
    ],
    duration: 30,
    popular: true,
  },
  {
    id: "career-3",
    title: "Online Kurs Tamamla",
    category: "Kariyer",
    description: "Yeni bir beceri öğren",
    icon: "school",
    color: "#4ECDC4",
    steps: [
      "Kurs seç ve kaydol",
      "Haftalık çalışma planı yap",
      "Her modülü tamamla",
      "Sertifika al",
    ],
    duration: 60,
  },
  {
    id: "career-4",
    title: "Portfolio Oluştur",
    category: "Kariyer",
    description: "Profesyonel portfolio hazırla",
    icon: "briefcase",
    color: "#4ECDC4",
    steps: [
      "En iyi 5 projeni seç",
      "Her proje için açıklama yaz",
      "Website/PDF tasarla",
      "LinkedIn'i güncelle",
    ],
    duration: 14,
  },

  // KİŞİSEL
  {
    id: "personal-1",
    title: "Meditasyon Alışkanlığı",
    category: "Kişisel",
    description: "Günde 10 dakika meditasyon yap",
    icon: "leaf",
    color: "#9B59B6",
    steps: [
      "Meditasyon uygulaması indir",
      "Sabit bir saat belirle",
      "5 dk ile başla, 10 dk'ya çık",
      "21 gün kesintisiz devam et",
    ],
    duration: 21,
    popular: true,
  },
  {
    id: "personal-2",
    title: "Günlük Tutma",
    category: "Kişisel",
    description: "Her gün düşüncelerini yaz",
    icon: "journal",
    color: "#9B59B6",
    steps: [
      "Defter veya uygulama seç",
      "Sabah veya akşam rutini belirle",
      "Günde en az 5 dakika yaz",
      "Haftalık değerlendirme yap",
    ],
    duration: 30,
  },
  {
    id: "personal-3",
    title: "Dijital Detoks",
    category: "Kişisel",
    description: "Sosyal medya kullanımını azalt",
    icon: "phone-portrait",
    color: "#9B59B6",
    steps: [
      "Ekran süresi takibi aç",
      "Bildirimleri kapat",
      "Günde max 1 saat sosyal medya",
      "Yatmadan 1 saat önce telefonu bırak",
    ],
    duration: 14,
  },

  // FİNANS
  {
    id: "finance-1",
    title: "Acil Durum Fonu",
    category: "Finans",
    description: "3 aylık giderin kadar birikim yap",
    icon: "shield-checkmark",
    color: "#F1C40F",
    steps: [
      "Aylık giderlerini hesapla",
      "Hedef tutarı belirle",
      "Otomatik tasarruf kur",
      "Her ay %10 biriktir",
    ],
    duration: 180,
    popular: true,
  },
  {
    id: "finance-2",
    title: "Bütçe Takibi",
    category: "Finans",
    description: "Harcamalarını kontrol altına al",
    icon: "calculator",
    color: "#F1C40F",
    steps: [
      "Bütçe uygulaması indir",
      "Tüm harcamaları kaydet",
      "Kategorilere ayır",
      "Haftalık değerlendirme yap",
    ],
    duration: 30,
  },
  {
    id: "finance-3",
    title: "Borçlardan Kurtul",
    category: "Finans",
    description: "Kredi kartı borçlarını kapat",
    icon: "card",
    color: "#F1C40F",
    steps: [
      "Tüm borçları listele",
      "En yüksek faizliden başla",
      "Minimum ödeme + ekstra öde",
      "Yeni borç alma",
    ],
    duration: 90,
  },
];

// Popüler şablonları getir
export function getPopularTemplates(): GoalTemplate[] {
  return GOAL_TEMPLATES.filter(t => t.popular);
}

// Kategoriye göre şablonları getir
export function getTemplatesByCategory(category: GoalCategory): GoalTemplate[] {
  return GOAL_TEMPLATES.filter(t => t.category === category);
}

// Şablon ID'sine göre getir
export function getTemplateById(id: string): GoalTemplate | undefined {
  return GOAL_TEMPLATES.find(t => t.id === id);
}
