export const DEFAULT_FAQS_TR = [
  {
    id: 1,
    question: 'TUFAN Elektromobil Takımı nedir?',
    answer:
      'TUFAN Elektromobil, Akdeniz Üniversitesi bünyesinde yerli ve milli elektrikli araç teknolojileri geliştirmek, TEKNOFEST ve Uluslararası Efficiency Challenge yarışlarında üniversitemizi temsil etmek amacıyla kurulmuş disiplinler arası bir mühendislik takımıdır.',
  },
  {
    id: 2,
    question: 'Takıma hangi bölümlerden öğrenciler katılabilir?',
    answer:
      'Elektrik-Elektronik, Makine, Bilgisayar, Mekatronik Mühendisliği başta olmak üzere tasarım, medya ve iletişim alanlarında kendini geliştirmek isteyen tüm Akdeniz Üniversitesi öğrencileri alım dönemlerinde başvurabilir.',
  },
  {
    id: 3,
    question: 'Yeni dönem üye başvuruları ne zaman açılıyor?',
    answer:
      'Takım alımlarımız akademik yıl başlarında ve dönemlik ihtiyaçlara göre duyurulmaktadır. Güncel başvuru tarihleri için Instagram hesabımızı (@tufanelektromobil) takip edebilir veya bizimle doğrudan iletişime geçebilirsiniz.',
  },
  {
    id: 4,
    question: 'Takıma sponsor veya destekçi olmak için ne yapmalıyız?',
    answer:
      'Malzeme, üretim, yazılım veya maddi sponsorluk iş birlikleri için akdenizefficiency@gmail.com adresinden ya da LinkedIn sayfamız üzerinden bize ulaşabilirsiniz. Sponsorluk dosyamızı memnuniyetle paylaşırız.',
  },
  {
    id: 5,
    question: 'Laboratuvarınız nerede bulunuyor?',
    answer:
      'Çalışmalarımızı Akdeniz Üniversitesi Mühendislik Fakültesi Laboratuvarları (Konyaaltı / Antalya) bünyesinde yürütüyoruz. İletişim bölümündeki harita bağlantısından konumumuza doğrudan ulaşabilirsiniz.',
  },
];

export const DEFAULT_FAQS_EN = [
  {
    id: 1,
    question: 'What is the TUFAN Electric Vehicle Team?',
    answer:
      'TUFAN Electric Vehicle Team is an interdisciplinary engineering team at Akdeniz University dedicated to developing domestic electric vehicle technologies and representing our university at TEKNOFEST and the International Efficiency Challenge.',
  },
  {
    id: 2,
    question: 'Which university departments can join the team?',
    answer:
      'Students from Electrical & Electronics, Mechanical, Computer, and Mechatronics Engineering—as well as students passionate about design, media, and communications—can apply during our recruitment periods.',
  },
  {
    id: 3,
    question: 'When do new member applications open?',
    answer:
      'Recruitment periods are announced at the beginning of each academic year and as team needs arise. Follow our Instagram (@tufanelektromobil) or contact us directly for upcoming dates.',
  },
  {
    id: 4,
    question: 'How can we become a sponsor or supporter?',
    answer:
      'For hardware, manufacturing, software, or financial sponsorship collaborations, reach us at akdenizefficiency@gmail.com or via LinkedIn. We will gladly share our sponsorship dossier.',
  },
  {
    id: 5,
    question: 'Where is your laboratory located?',
    answer:
      'We work at the Akdeniz University Faculty of Engineering Laboratories in Konyaaltı, Antalya. You can open exact directions from the map card in the Contact section below.',
  },
];

export function normalizeFaqList(items) {
  if (!Array.isArray(items)) return [];
  return items
    .filter(item => item && typeof item.question === 'string' && item.question.trim())
    .map((item, idx) => ({
      id: item.id ?? idx + 1,
      question: item.question.trim(),
      answer: typeof item.answer === 'string' ? item.answer.trim() : '',
    }));
}

