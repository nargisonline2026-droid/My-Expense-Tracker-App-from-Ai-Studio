import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

// the translations
// (tip move them in a JSON file and import them,
// or even better, manage them separated from your code: https://react.i18next.com/guides/multiple-translation-files)
const resources = {
  en: {
    translation: {
      "Dashboard": "Dashboard",
      "Transactions": "Transactions",
      "Goals": "Goals",
      "Settings": "Settings",
      "Language": "Language",
      "Select Language": "Select Language",
      "Google Drive": "Google Drive",
      "Data Backup": "Data Backup",
      "Push Notifications": "Push Notifications",
      "Language updated to": "Language updated to",
      "English (Default)": "English (Default)",
      "Bengali": "Bengali",
      "Spanish": "Spanish",
      "French": "French",
      "German": "German",
      "Hindi": "Hindi",
      "Arabic": "Arabic",
      "App Setting": "App Setting",
      "Appearance": "Appearance",
      "Currency": "Currency",
      "Notifications": "Notifications",
      "Profile": "Profile",
      "Account Center": "Account Center"
    }
  },
  bn: {
    translation: {
      "Dashboard": "ড্যাশবোর্ড",
      "Transactions": "লেনদেন",
      "Goals": "লক্ষ্য",
      "Settings": "সেটিংস",
      "Language": "ভাষা",
      "Select Language": "ভাষা নির্বাচন করুন",
      "Google Drive": "গুগল ড্রাইভ",
      "Data Backup": "ডেটা ব্যাকআপ",
      "Push Notifications": "পুশ বিজ্ঞপ্তি",
      "Language updated to": "ভাষা পরিবর্তন করা হয়েছে:",
      "English (Default)": "ইংরেজি (ডিফল্ট)",
      "Bengali": "বাংলা",
      "Spanish": "স্প্যানিশ",
      "French": "ফরাসি",
      "German": "জার্মান",
      "Hindi": "হিন্দি",
      "Arabic": "আরবি",
      "App Setting": "অ্যাপ সেটিং",
      "Appearance": "চেহারা",
      "Currency": "মুদ্রা",
      "Notifications": "বিজ্ঞপ্তি",
      "Profile": "প্রোফাইল",
      "Account Center": "অ্যাকাউন্ট সেন্টার"
    }
  },
  es: {
    translation: {
      "Dashboard": "Panel",
      "Transactions": "Transacciones",
      "Goals": "Objetivos",
      "Settings": "Configuraciones",
      "Language": "Idioma",
      "Select Language": "Seleccionar Idioma",
      "Google Drive": "Google Drive",
      "Data Backup": "Copia de seguridad",
      "Push Notifications": "Notificaciones Push",
      "Language updated to": "Idioma actualizado a",
      "English (Default)": "Inglés (Predeterminado)",
      "Bengali": "Bengalí",
      "Spanish": "Español",
      "French": "Francés",
      "German": "Alemán",
      "Hindi": "Hindi",
      "Arabic": "Árabe",
      "App Setting": "Configuración",
      "Appearance": "Apariencia",
      "Currency": "Moneda",
      "Notifications": "Notificaciones",
      "Profile": "Perfil",
      "Account Center": "Centro de cuentas"
    }
  },
  hi: {
    translation: {
      "Dashboard": "डैशबोर्ड",
      "Transactions": "लेन-देन",
      "Goals": "लक्ष्य",
      "Settings": "समायोजन",
      "Language": "भाषा",
      "Select Language": "भाषा चुनें",
      "Google Drive": "गूगल ड्राइव",
      "Data Backup": "डेटा बैकअप",
      "Push Notifications": "पुश सूचनाएं",
      "Language updated to": "भाषा को अपडेट किया गया",
      "English (Default)": "अंग्रेज़ी",
      "Bengali": "बंगाली",
      "Spanish": "स्पैनिश",
      "French": "फ्रेंच",
      "German": "जर्मन",
      "Hindi": "हिन्दी",
      "Arabic": "अरबी",
      "App Setting": "ऐप सेटिंग",
      "Appearance": "दिखावट",
      "Currency": "मुद्रा",
      "Notifications": "सूचनाएं",
      "Profile": "प्रोफ़ाइल",
      "Account Center": "खाता केंद्र"
    }
  },
  fr: {
    translation: {
      "Dashboard": "Tableau de bord",
      "Transactions": "Transactions",
      "Goals": "Objectifs",
      "Settings": "Paramètres",
      "Language": "Langue",
      "Select Language": "Choisir la langue",
      "Google Drive": "Google Drive",
      "Data Backup": "Sauvegarde de données",
      "Push Notifications": "Notifications push",
      "Language updated to": "Langue mise à jour en",
      "English (Default)": "Anglais (Par défaut)",
      "Bengali": "Bengali",
      "Spanish": "Espagnol",
      "French": "Français",
      "German": "Allemand",
      "Hindi": "Hindi",
      "Arabic": "Arabe",
      "App Setting": "Paramètres",
      "Appearance": "Apparence",
      "Currency": "Devise",
      "Notifications": "Notifications",
      "Profile": "Profil",
      "Account Center": "Centre de compte"
    }
  },
  de: {
    translation: {
      "Dashboard": "Dashboard",
      "Transactions": "Transaktionen",
      "Goals": "Ziele",
      "Settings": "Einstellungen",
      "Language": "Sprache",
      "Select Language": "Sprache auswählen",
      "Google Drive": "Google Drive",
      "Data Backup": "Datensicherung",
      "Push Notifications": "Push-Benachrichtigungen",
      "Language updated to": "Sprache aktualisiert auf",
      "English (Default)": "Englisch (Standard)",
      "Bengali": "Bengalisch",
      "Spanish": "Spanisch",
      "French": "Französisch",
      "German": "Deutsch",
      "Hindi": "Hindi",
      "Arabic": "Arabisch",
      "App Setting": "App-Einstellung",
      "Appearance": "Erscheinungsbild",
      "Currency": "Währung",
      "Notifications": "Benachrichtigungen",
      "Profile": "Profil",
      "Account Center": "Konto-Center"
    }
  },
  ar: {
    translation: {
      "Dashboard": "لوحة القيادة",
      "Transactions": "المعاملات",
      "Goals": "الأهداف",
      "Settings": "الإعدادات",
      "Language": "لغة",
      "Select Language": "اختر اللغة",
      "Google Drive": "جوجل درايف",
      "Data Backup": "نسخ احتياطي للبيانات",
      "Push Notifications": "دفع الإشعارات",
      "Language updated to": "تم تحديث اللغة إلى",
      "English (Default)": "الإنجليزية (الافتراضي)",
      "Bengali": "البنغالية",
      "Spanish": "الإسبانية",
      "French": "الفرنسية",
      "German": "الألمانية",
      "Hindi": "الهندية",
      "Arabic": "العربية",
      "App Setting": "إعداد التطبيق",
      "Appearance": "المظهر",
      "Currency": "عملة",
      "Notifications": "إشعارات",
      "Profile": "الملف الشخصي",
      "Account Center": "مركز الحساب"
    }
  }
};

let initialLanguage = 'en';
try {
  const settingsStr = localStorage.getItem('myexpense_settings');
  if (settingsStr) {
    const settings = JSON.parse(settingsStr);
    if (settings.language) {
      initialLanguage = settings.language;
    }
  }
} catch (e) {}

i18n
  .use(initReactI18next) // passes i18n down to react-i18next
  .init({
    resources,
    lng: initialLanguage, // language to use, more information here: https://www.i18next.com/overview/configuration-options#languages-namespaces-resources
    fallbackLng: "en",
    interpolation: {
      escapeValue: false // react already safes from xss
    }
  });

export default i18n;
