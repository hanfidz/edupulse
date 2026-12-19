import React, { createContext, useContext, useEffect, useState } from 'react';

export type Lang = 'en' | 'ms' | 'ar';

const TRANSLATIONS: Record<Lang, Record<string, string>> = {
  en: {
    'nav.home': 'Home',
    'nav.features': 'Features',
    'nav.about': 'About',
    'nav.login': 'Login',
    'nav.getStarted': 'Get Started',
    'nav.dashboard': 'Dashboard',
    'nav.academics': 'Academic Tracker',
    'nav.assignments': 'Assignments',
    'nav.timetable': 'Timetable',
    'nav.attendance': 'Attendance',
    'nav.study': 'Study Timer',
    'nav.finance': 'Personal Finance',
    'nav.transactions': 'Transactions',
    'nav.savings': 'Savings Goals',
    'nav.notifications': 'Notifications',
    'nav.settings': 'Profile & Settings',
    'nav.logout': 'Log Out',
    'hero.badge': 'Study Smart. Stay Organized. Spend Wisely.',
    'hero.title': 'Your Academic Life & Student Finances, Finally in One Place.',
    'hero.subtitle':
      'EduPulse helps university and college students track subjects, deadlines, timetables, attendance, Pomodoro study sessions, and daily safe-to-spend budgets without clutter.',
    'hero.ctaPrimary': 'Get Started Free',
    'hero.ctaSecondary': 'Sign In to Account',
    'dash.welcome': 'Welcome back',
    'dash.subjects': 'Subjects',
    'dash.assignments': 'Assignments',
    'dash.balance': 'Total Balance',
    'dash.safeToSpend': 'Daily Safe-to-Spend',
    'dash.recommendedToday': 'Recommended today',
    'fin.title': 'Personal Finance & Daily Budget',
    'fin.subtitle': 'Based on your monthly allowance/pocket money, see how much is safe to spend each day.',
    'fin.safeDaily': 'Safe to Spend Today',
    'fin.perDay': 'per day',
    'fin.daysLeft': 'days left this month',
    'fin.spentToday': 'Spent today',
    'fin.quickAllowance': 'Quick Add Monthly Allowance / Pocket Money',
    'fin.allowancePlaceholder': 'e.g. 600.00',
    'fin.addAllowanceBtn': 'Add Pocket Money',
    'fin.totalBalance': 'Total Pocket / Account Balance',
    'fin.monthlyIncome': 'Received This Month',
    'fin.monthlyExpense': 'Spent This Month',
    'fin.reservedSavings': 'Reserved Savings',
    'fin.fixedExpenses': 'Upcoming Fixed Bills',
    'fin.accounts': 'Your Wallets & Accounts',
    'fin.addAccount': 'Add Wallet / Account',
    'fin.formulaNote': 'Calculation: (Total Balance − Reserved Savings − Upcoming Fixed Bills) ÷ Remaining Days',
  },
  ms: {
    'nav.home': 'Utama',
    'nav.features': 'Ciri-ciri',
    'nav.about': 'Tentang',
    'nav.login': 'Log Masuk',
    'nav.getStarted': 'Mula Sekarang',
    'nav.dashboard': 'Papan Pemuka',
    'nav.academics': 'Penjejak Akademik',
    'nav.assignments': 'Tugasan',
    'nav.timetable': 'Jadual Waktu',
    'nav.attendance': 'Kehadiran',
    'nav.study': 'Pemasa Belajar',
    'nav.finance': 'Kewangan Peribadi',
    'nav.transactions': 'Sejarah Transaksi',
    'nav.savings': 'Matlamat Simpanan',
    'nav.notifications': 'Notifikasi',
    'nav.settings': 'Profil & Tetapan',
    'nav.logout': 'Log Keluar',
    'hero.badge': 'Belajar Bijak. Kekal Teratur. Belanja Berhemah.',
    'hero.title': 'Kehidupan Akademik & Kewangan Pelajar Anda, Kini di Satu Tempat.',
    'hero.subtitle':
      'EduPulse membantu pelajar universiti dan kolej menjejak subjek, tarikh akhir tugasan, jadual kelas, kehadiran, sesi Pomodoro, dan bajet harian selamat dibelanjakan.',
    'hero.ctaPrimary': 'Daftar Percuma',
    'hero.ctaSecondary': 'Log Masuk Akaun',
    'dash.welcome': 'Selamat kembali',
    'dash.subjects': 'Subjek',
    'dash.assignments': 'Tugasan',
    'dash.balance': 'Jumlah Baki',
    'dash.safeToSpend': 'Selamat Belanja Harian',
    'dash.recommendedToday': 'Cadangan hari ini',
    'fin.title': 'Kewangan Peribadi & Bajet Harian',
    'fin.subtitle': 'Berdasarkan elaun atau duit poket bulanan anda, lihat anggaran selamat untuk dibelanjakan setiap hari.',
    'fin.safeDaily': 'Selamat Belanja Hari Ini',
    'fin.perDay': 'sehari',
    'fin.daysLeft': 'hari lagi bulan ini',
    'fin.spentToday': 'Dibelanja hari ini',
    'fin.quickAllowance': 'Tambah Cepat Elaun / Duit Poket Bulanan',
    'fin.allowancePlaceholder': 'cth. 600.00',
    'fin.addAllowanceBtn': 'Tambah Duit Poket',
    'fin.totalBalance': 'Jumlah Baki Poket / Akaun',
    'fin.monthlyIncome': 'Diterima Bulan Ini',
    'fin.monthlyExpense': 'Dibelanja Bulan Ini',
    'fin.reservedSavings': 'Simpanan Dikhaskan',
    'fin.fixedExpenses': 'Bil Tetap Akan Datang',
    'fin.accounts': 'Dompet & Akaun Anda',
    'fin.addAccount': 'Tambah Dompet / Akaun',
    'fin.formulaNote': 'Kiraan: (Jumlah Baki − Simpanan Dikhaskan − Bil Tetap) ÷ Baki Hari Bulan Ini',
  },
  ar: {
    'nav.home': 'الرئيسية',
    'nav.features': 'المميزات',
    'nav.about': 'حول',
    'nav.login': 'تسجيل الدخول',
    'nav.getStarted': 'ابدأ الآن',
    'nav.dashboard': 'لوحة التحكم',
    'nav.academics': 'المتابعة الأكاديمية',
    'nav.assignments': 'الواجبات',
    'nav.timetable': 'الجدول الدراسي',
    'nav.attendance': 'الحضور',
    'nav.study': 'مؤقت الدراسة',
    'nav.finance': 'المالية الشخصية',
    'nav.transactions': 'سجل المعاملات',
    'nav.savings': 'أهداف الادخار',
    'nav.notifications': 'الإشعارات',
    'nav.settings': 'الملف الشخصي والإعدادات',
    'nav.logout': 'تسجيل الخروج',
    'hero.badge': 'ادرس بذكاء. نظّم وقتك. أنفق بحكمة.',
    'hero.title': 'حياتك الأكاديمية وميزانيتك الطلابية، أخيراً في مكان واحد.',
    'hero.subtitle':
      'يساعدك EduPulse على متابعة المواد الدراسية، المواعيد النهائية، الجدول الأسبوعي، الحضور، جلسات البومودورو، والميزانية اليومية الآمنة للإنفاق بكل سهولة.',
    'hero.ctaPrimary': 'ابدأ مجاناً',
    'hero.ctaSecondary': 'تسجيل الدخول',
    'dash.welcome': 'مرحباً بعودتك',
    'dash.subjects': 'المواد',
    'dash.assignments': 'الواجبات',
    'dash.balance': 'إجمالي الرصيد',
    'dash.safeToSpend': 'الإنفاق اليومي الآمن',
    'dash.recommendedToday': 'الموصى به اليوم',
    'fin.title': 'المالية الشخصية والميزانية اليومية',
    'fin.subtitle': 'بناءً على مصروفك أو دخلك الشهري، تعرّف على المبلغ الآمن للإنفاق يومياً.',
    'fin.safeDaily': 'المبلغ الآمن للإنفاق اليوم',
    'fin.perDay': 'يومياً',
    'fin.daysLeft': 'أيام متبقية هذا الشهر',
    'fin.spentToday': 'المصروف اليوم',
    'fin.quickAllowance': 'إضافة سريعة للمصروف أو الدخل الشهري',
    'fin.allowancePlaceholder': 'مثال: 600.00',
    'fin.addAllowanceBtn': 'إضافة المصروف',
    'fin.totalBalance': 'إجمالي رصيد الحسابات',
    'fin.monthlyIncome': 'المستلم هذا الشهر',
    'fin.monthlyExpense': 'المصروف هذا الشهر',
    'fin.reservedSavings': 'المدخرات المحجوزة',
    'fin.fixedExpenses': 'الفواتير الثابتة القادمة',
    'fin.accounts': 'المحافظ والحسابات',
    'fin.addAccount': 'إضافة محفظة / حساب',
    'fin.formulaNote': 'الحساب: (إجمالي الرصيد − المدخرات المحجوزة − الفواتير الثابتة) ÷ الأيام المتبقية',
  },
};

interface LanguageContextValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    const saved = localStorage.getItem('edupulse_lang');
    return saved === 'ms' || saved === 'ar' || saved === 'en' ? saved : 'en';
  });

  useEffect(() => {
    localStorage.setItem('edupulse_lang', lang);
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  const setLang = (l: Lang) => setLangState(l);
  const t = (key: string) => TRANSLATIONS[lang][key] ?? TRANSLATIONS.en[key] ?? key;

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used inside LanguageProvider');
  return ctx;
}
