import { useCallback, useEffect, useRef, useState } from 'react';
import './App.css';
import roadIcon from './assets/icons/road.png';
import dodanSignIcon from './assets/icons/dodan-sign.png';
import holeSignIcon from './assets/icons/hole-sign.png';
import previewIcon from './assets/icons/preview.png';
import AuthPanel from './AuthPanel';
import { getCurrentSession, SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, type AuthSession } from './supabaseClient';
import { castHazardVote, createHazard, deleteOwnHazard, loadCommunityData, uploadHazardPhoto, type CommunityHazard, type CommunityProfile, type HazardVote } from './dodanApi';
import beep1 from './sounds/beep1.mp3';
import beep2 from './sounds/beep2.mp3';
import beep3 from './sounds/beep3.mp3';
import beep4 from './sounds/beep4.mp3';
import beep5 from './sounds/beep5.mp3';
import beep6 from './sounds/beep6.mp3';
import beep7 from './sounds/beep7.mp3';
import beep8 from './sounds/beep8.mp3';
import beep9 from './sounds/beep9.mp3';
import beep10 from './sounds/beep10.mp3';
import beep11 from './sounds/beep11.mp3';

const DB_NAME = 'DodanSounds';
const STORE_NAME = 'sounds';

const openSoundDB = (): Promise<IDBDatabase> =>
  new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

const saveSoundToDB = async (id: string, hazardId: string, file: File) => {
  const db = await openSoundDB();

  return new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite');

    transaction.objectStore(STORE_NAME).put({
      id,
      hazardId,
      name: file.name,
      file,
    });

    transaction.oncomplete = () => {
      db.close();
      resolve();
    };

    transaction.onerror = () => {
      db.close();
      reject(transaction.error);
    };
  });
};

const loadSoundsFromDB = async () => {
  const db = await openSoundDB();

  return new Promise<
    { id: string; hazardId: string; name: string; file: File }[]
  >((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readonly');
    const request = transaction.objectStore(STORE_NAME).getAll();

    request.onsuccess = () => {
      db.close();
      resolve(request.result);
    };

    request.onerror = () => {
      db.close();
      reject(request.error);
    };
  });
};

const deleteSoundFromDB = async (id: string) => {
  const db = await openSoundDB();

  return new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite');

    transaction.objectStore(STORE_NAME).delete(id);

    transaction.oncomplete = () => {
      db.close();
      resolve();
    };

    transaction.onerror = () => {
      db.close();
      reject(transaction.error);
    };
  });
};

const hazards = [
  { id: 'dodan', defaultSound: 'sound1' },
  { id: 'hole', defaultSound: 'sound2' },
];

type RoadHazard = {
  id: string;
  type: string;
  latitude: number;
  longitude: number;
};

const soundFiles = [
  beep1,
  beep2,
  beep3,
  beep4,
  beep5,
  beep6,
  beep7,
  beep8,
  beep9,
  beep10,
  beep11,
];

const translations = {
  en: {
    subtitle: 'Your road. Your rules. Your safety.',
    settings: 'SOUND SETTINGS',
    volume: 'Volume',
    sound: 'Notification sound',
    report: 'REPORT A DODAN OR HOLE',
    communityButton: 'COMMUNITY REPORTS',
    start: 'START DRIVING',
    heroTag: "TUNISIAN ROAD SAFETY COMPANION",
    eyebrow: "01 / PERSONALIZE",
    gpsTitle: "GPS LOCATION",
    gpsDescription: "",
    googleMapsLink: "Google Maps link or coordinates (optional)",
    applyMapsLink: "Use link location",
    resolvingMapsLink: "Resolving link...",
    invalidMapsLink: "Could not read coordinates from that Google Maps link. Try copying the full place link.",
    drivingActive: "DODAN IS MONITORING",
    drivingReady: "GPS monitoring is active. Audio alerts only.",
    stop: "STOP DRIVING",
    displayNameSave: "Save display name",
    displayNameSaved: "Display name updated.",
    displayNamePlaceholder: "Your display name",
    stopGps: "Stop GPS tracking",
    latitude: "Latitude",
    longitude: "Longitude",
    accuracy: "GPS accuracy",
    audioOnlyMonitoring: "Monitoring is active. Dodan alerts you with sound only.",
    waiting: "Waiting for your location...",
    accuracyWarning: "GPS accuracy is currently too low for reliable warnings. Waiting until accuracy is within",
    testData: "(community reports)",
    enableSounds: "Enable automatic warning sounds",
    soundsEnabled: "Warning sounds enabled",
    soundsEnabledText: "Automatic warning sounds are enabled. Warnings use each hazard's selected sound.",
    soundsDisabledText: "Automatic warning sounds are currently disabled.",
    metres: "metres",
    upload: "Upload",
    record: "Record a sound",
    stopRecording: "Stop recording",
    remove: "Remove",
    tone: "Tone",
    soundSettings: "SOUND SETTINGS",
    reportComing: "Report Dodans and holes to the community.",
    reportTitle: "REPORT A ROAD HAZARD",
    reportTypeLabel: "Hazard type",
    reportLocation: "Hazard location",
    useCurrentLocation: "Use my current location",
    description: "Description (optional)",
    descriptionPlaceholder: "Describe the hazard or add useful details...",
    submitReport: "Submit report",
    savingReport: "Submitting report...",
    signInRequired: "Sign in to report, confirm or remove a hazard.",
    communityActionFailed: "The community action failed. Please try again.",
    severity: "Severity",
    low: "Low",
    medium: "Medium",
    high: "High",
    optionalPhoto: "Photo (optional)",
    choosePhoto: "Choose a photo",
    removePhoto: "Remove photo",
    reportPhotoAlt: "Reported hazard",
    reportedBy: "Reported by",
    communityMember: "Community member",
    state: "State",
    confirmed: "Confirmed",
    unconfirmed: "Unconfirmed",
    votedExists: "You confirmed this",
    votedGone: "You voted to remove this",
    reputation: "REP", 
    cancelReport: "Cancel",
    deleteReport: "Delete",
    confirmExists: "Confirm it exists",
    markGone: "No longer there",
    verificationCounts: "Local votes on this device",
    yourVoteExists: "Your vote: exists",
    yourVoteGone: "Your vote: no longer there",
    savedReports: "COMMUNITY HAZARDS",
    noReports: "No community hazards have been reported yet.",
    reportSaved: "Report submitted to the Dodan community.",
    reportLocationReady: "Current location added.",
    reportLocationFailed: "Could not get your location. Check location permission or enter coordinates manually.",
    invalidReportLocation: "Enter valid latitude and longitude before saving.",
    drivingComing: "Driving mode will be added in Stage 3.",
    previewSound: "Preview selected sound",
    language: "Language",
    min: "min",
    gpsUnsupported: "This browser does not support GPS location.",
    gpsInvalid: "The GPS returned an invalid location. Please try again.",
    gpsDenied: "Location permission was denied. Allow location access in your browser settings.",
    gpsUnavailable: "Your location is currently unavailable. Check your device location settings and try again.",
    gpsTimeout: "GPS took too long to respond. Try again somewhere with a clearer view of the sky.",
    gpsFailed: "GPS could not get your location. Please try again.",
    gpsStartFailed: "GPS could not be started. Check browser permissions and try again.",
    soundSaveFailed: "Could not save this sound. Please try again.",
    recordUnsupported: "Audio recording is not supported in this browser.",
    recordFailed: "Could not start recording. Please allow microphone access and try again.",
    soundDeleteFailed: "Could not delete this sound. Please try again.",
    footer: 'Drive safely. Let Dodan handle the alerts.',
    privacy: 'Privacy policy',
    names: ['Dodan', 'Hole'],
    sounds: {
      donkey: 'Donkey',
      beep: 'Beep',
      bell: 'Classic bell',
      silent: 'Silent',
    },
  },
  fr: {
    subtitle: 'Votre route. Vos règles. Votre sécurité.',
    settings: 'RÉGLAGES SONORES',
    volume: 'Volume',
    sound: 'Son de notification',
    report: 'SIGNALER UN DODAN OU UN TROU',
    communityButton: 'SIGNALEMENTS COMMUNAUTAIRES',
    start: 'COMMENCER À CONDUIRE',
    heroTag: "VOTRE COMPAGNON DE SÉCURITÉ ROUTIÈRE",
    eyebrow: "01 / PERSONNALISATION",
    gpsTitle: "POSITION GPS",
    gpsDescription: "",
    googleMapsLink: "Lien Google Maps ou coordonnées (facultatif)",
    applyMapsLink: "Utiliser le lieu du lien",
    resolvingMapsLink: "Résolution du lien...",
    invalidMapsLink: "Impossible de lire les coordonnées de ce lien Google Maps. Copiez le lien complet du lieu.",
    drivingActive: "DODAN SURVEILLE VOTRE POSITION",
    drivingReady: "Le suivi GPS est actif. Alertes sonores uniquement.",
    stop: "ARRÊTER",
    displayNameSave: "Enregistrer le nom",
    displayNameSaved: "Nom affiché mis à jour.",
    displayNamePlaceholder: "Votre nom affiché",
    stopGps: "Arrêter le suivi GPS",
    latitude: "Latitude",
    longitude: "Longitude",
    accuracy: "Précision GPS",
    audioOnlyMonitoring: "La surveillance est active. Dodan vous avertit uniquement par le son.",
    waiting: "En attente de votre position...",
    accuracyWarning: "La précision GPS est actuellement insuffisante pour des alertes fiables. Attente d'une précision inférieure ou égale à",
    testData: "(signalements de la communauté)",
    enableSounds: "Activer les alertes sonores automatiques",
    soundsEnabled: "Alertes sonores activées",
    soundsEnabledText: "Les alertes sonores automatiques sont activées. Chaque danger utilise le son sélectionné.",
    soundsDisabledText: "Les alertes sonores automatiques sont actuellement désactivées.",
    metres: "mètres",
    upload: "Importer",
    record: "Enregistrer un son",
    stopRecording: "Arrêter l'enregistrement",
    remove: "Supprimer",
    tone: "Son",
    soundSettings: "RÉGLAGES SONORES",
    reportComing: "Signalez les dos-d'âne dangereux et les nids-de-poule.",
    reportTitle: "SIGNALER UN DANGER ROUTIER",
    reportTypeLabel: "Type de danger",
    reportLocation: "Emplacement du danger",
    useCurrentLocation: "Utiliser ma position actuelle",
    description: "Description (facultative)",
    descriptionPlaceholder: "Décrivez le danger ou ajoutez des précisions utiles...",
    submitReport: "Envoyer le signalement",
    savingReport: "Envoi du signalement...",
    signInRequired: "Connectez-vous pour signaler, confirmer ou retirer un danger.",
    communityActionFailed: "L'action communautaire a échoué. Veuillez réessayer.",
    severity: "Gravité",
    low: "Faible",
    medium: "Moyenne",
    high: "Élevée",
    optionalPhoto: "Photo (facultative)",
    choosePhoto: "Choisir une photo",
    removePhoto: "Supprimer la photo",
    reportPhotoAlt: "Danger signalé",
    reportedBy: "Signalé par",
    communityMember: "Membre de la communauté",
    state: "État",
    confirmed: "Confirmé",
    unconfirmed: "Non confirmé",
    votedExists: "Vous avez confirmé ce danger",
    votedGone: "Vous avez voté pour son retrait",
    reputation: "RÉPUTATION", 
    cancelReport: "Annuler",
    deleteReport: "Supprimer",
    confirmExists: "Confirmer que le danger existe",
    markGone: "Le danger n'existe plus",
    verificationCounts: "Votes locaux sur cet appareil",
    yourVoteExists: "Votre vote : existe",
    yourVoteGone: "Votre vote : n'existe plus",
    savedReports: "DANGERS DE LA COMMUNAUTÉ",
    noReports: "Aucun danger n'a encore été signalé.",
    reportSaved: "Signalement envoyé à la communauté Dodan.",
    reportLocationReady: "Position actuelle ajoutée.",
    reportLocationFailed: "Impossible d'obtenir votre position. Vérifiez l'autorisation ou saisissez les coordonnées manuellement.",
    invalidReportLocation: "Saisissez une latitude et une longitude valides avant l'enregistrement.",
    drivingComing: "Le mode conduite sera ajouté à l'étape 3.",
    previewSound: "Écouter le son sélectionné",
    language: "Langue",
    min: "min",
    gpsUnsupported: "Ce navigateur ne prend pas en charge la géolocalisation GPS.",
    gpsInvalid: "Le GPS a renvoyé une position invalide. Veuillez réessayer.",
    gpsDenied: "L'autorisation de localisation a été refusée. Autorisez l'accès à la position dans les paramètres du navigateur.",
    gpsUnavailable: "Votre position est actuellement indisponible. Vérifiez les paramètres de localisation de votre appareil.",
    gpsTimeout: "Le GPS a mis trop de temps à répondre. Réessayez dans un endroit avec une meilleure visibilité du ciel.",
    gpsFailed: "Le GPS n'a pas pu obtenir votre position. Veuillez réessayer.",
    gpsStartFailed: "Impossible de démarrer le GPS. Vérifiez les autorisations du navigateur.",
    soundSaveFailed: "Impossible d'enregistrer ce son. Veuillez réessayer.",
    recordUnsupported: "L'enregistrement audio n'est pas pris en charge par ce navigateur.",
    recordFailed: "Impossible de démarrer l'enregistrement. Autorisez l'accès au microphone puis réessayez.",
    soundDeleteFailed: "Impossible de supprimer ce son. Veuillez réessayer.",
    footer: 'Conduisez prudemment. Dodan se charge du reste.',
    privacy: 'Politique de confidentialité',
    names: ['Dodan', 'Trou'],
    sounds: {
      donkey: 'Âne',
      beep: 'Bip',
      bell: 'Cloche classique',
      silent: 'Silencieux',
    },
  },
  ar: {
    subtitle: 'طريقك. قواعدك. وسلامتك.',
    settings: 'إعدادات الأصوات',
    volume: 'مستوى الصوت',
    sound: 'صوت التنبيه',
    report: 'الإبلاغ عن مطب أو حفرة',
    communityButton: 'بلاغات المجتمع',
    start: 'ابدأ القيادة',
    heroTag: "رفيقك للسلامة على الطرقات في تونس",
    eyebrow: "01 / التخصيص",
    gpsTitle: "الموقع عبر GPS",
    gpsDescription: "",
    googleMapsLink: "رابط Google Maps أو الإحداثيات (اختياري)",
    applyMapsLink: "استخدام موقع الرابط",
    resolvingMapsLink: "جارٍ تحديد الموقع...",
    invalidMapsLink: "تعذّر استخراج الإحداثيات من رابط Google Maps. انسخ رابط المكان كاملًا.",
    drivingActive: "دودان يراقب موقعك",
    drivingReady: "تتبّع GPS نشط. التنبيهات صوتية فقط.",
    stop: "إيقاف القيادة",
    displayNameSave: "حفظ الاسم الظاهر",
    displayNameSaved: "تم تحديث الاسم الظاهر.",
    displayNamePlaceholder: "اسمك الظاهر",
    stopGps: "إيقاف تتبّع GPS",
    latitude: "خط العرض",
    longitude: "خط الطول",
    accuracy: "دقة GPS",
    audioOnlyMonitoring: "المراقبة مفعّلة. ينبهك دودان بالصوت فقط.",
    waiting: "في انتظار تحديد موقعك...",
    accuracyWarning: "دقة GPS الحالية غير كافية لإطلاق تنبيهات موثوقة. في انتظار تحسن الدقة إلى",
    testData: "(بلاغات المجتمع)",
    enableSounds: "تفعيل التنبيهات الصوتية التلقائية",
    soundsEnabled: "التنبيهات الصوتية مفعّلة",
    soundsEnabledText: "التنبيهات الصوتية التلقائية مفعّلة. يستخدم كل خطر الصوت الذي اخترته له.",
    soundsDisabledText: "التنبيهات الصوتية التلقائية معطّلة حاليًا.",
    metres: "متر",
    upload: "تحميل",
    record: "تسجيل صوت",
    stopRecording: "إيقاف التسجيل",
    remove: "حذف",
    tone: "نغمة",
    soundSettings: "إعدادات الأصوات",
    reportComing: "أبلغ المجتمع عن المطبات والحفر.",
    reportTitle: "الإبلاغ عن خطر على الطريق",
    reportTypeLabel: "نوع الخطر",
    reportLocation: "موقع الخطر",
    useCurrentLocation: "استخدم موقعي الحالي",
    description: "الوصف (اختياري)",
    descriptionPlaceholder: "صف الخطر أو أضف تفاصيل مفيدة...",
    submitReport: "إرسال البلاغ",
    savingReport: "جارٍ إرسال البلاغ...",
    signInRequired: "سجّل الدخول للإبلاغ عن خطر أو تأكيده أو التصويت لإزالته.",
    communityActionFailed: "تعذّر تنفيذ العملية. حاول مجددًا.",
    severity: "درجة الخطورة",
    low: "منخفضة",
    medium: "متوسطة",
    high: "مرتفعة",
    optionalPhoto: "صورة (اختيارية)",
    choosePhoto: "اختر صورة",
    removePhoto: "إزالة الصورة",
    reportPhotoAlt: "الخطر المُبلّغ عنه",
    reportedBy: "أبلغ عنه",
    communityMember: "عضو المجتمع",
    state: "الحالة",
    confirmed: "مؤكد",
    unconfirmed: "غير مؤكد",
    votedExists: "أكدت وجود هذا الخطر",
    votedGone: "صوّت لإزالة هذا الخطر",
    reputation: "السمعة", 
    cancelReport: "إلغاء",
    deleteReport: "حذف",
    confirmExists: "أؤكد أن الخطر موجود",
    markGone: "الخطر لم يعد موجودًا",
    verificationCounts: "أصوات محلية على هذا الجهاز",
    yourVoteExists: "تصويتك: الخطر موجود",
    yourVoteGone: "تصويتك: الخطر لم يعد موجودًا",
    savedReports: "أخطار المجتمع",
    noReports: "لم يتم الإبلاغ عن أي خطر بعد.",
    reportSaved: "تم إرسال البلاغ إلى مجتمع دودان.",
    reportLocationReady: "تمت إضافة الموقع الحالي.",
    reportLocationFailed: "تعذّر تحديد موقعك. تحقق من إذن الموقع أو أدخل الإحداثيات يدويًا.",
    invalidReportLocation: "أدخل خط عرض وخط طول صالحين قبل الحفظ.",
    drivingComing: "سيُضاف وضع القيادة في المرحلة الثالثة.",
    previewSound: "معاينة الصوت المختار",
    language: "اللغة",
    min: "دقيقة",
    gpsUnsupported: "هذا المتصفح لا يدعم تحديد الموقع عبر GPS.",
    gpsInvalid: "أعاد GPS موقعًا غير صالح. حاول مجددًا.",
    gpsDenied: "تم رفض إذن تحديد الموقع. اسمح بالوصول إلى الموقع من إعدادات المتصفح.",
    gpsUnavailable: "موقعك غير متاح حاليًا. تحقق من إعدادات الموقع في جهازك.",
    gpsTimeout: "استغرق GPS وقتًا طويلًا للاستجابة. حاول في مكان تكون فيه السماء أكثر انكشافًا.",
    gpsFailed: "تعذّر على GPS تحديد موقعك. حاول مجددًا.",
    gpsStartFailed: "تعذّر تشغيل GPS. تحقق من أذونات المتصفح.",
    soundSaveFailed: "تعذّر حفظ هذا الصوت. حاول مجددًا.",
    recordUnsupported: "هذا المتصفح لا يدعم تسجيل الصوت.",
    recordFailed: "تعذّر بدء التسجيل. اسمح باستخدام الميكروفون ثم حاول مجددًا.",
    soundDeleteFailed: "تعذّر حذف هذا الصوت. حاول مجددًا.",
    footer: 'قد بأمان، ودع دودان يتولى التنبيهات.',
    privacy: 'سياسة الخصوصية',
    names: ['دودان', 'حفرة'],
    sounds: {
      donkey: 'نهيق الحمار',
      beep: 'بيب',
      bell: 'جرس',
      silent: 'صامت',
    },
  },
};

type Language = keyof typeof translations;
type SoundId = `sound${number}` | `custom-${string}`;

type CustomSound = {
  id: `custom-${string}`;
  name: string;
  url: string;
};

function HazardIcon({ type }: { type: string }) {
  return (
    <img
      className="hazard-drawing"
      src={type === 'dodan' ? dodanSignIcon : holeSignIcon}
      alt=""
      aria-hidden="true"
    />
  );
}

function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const earthRadius = 6371000;

  const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) ** 2;

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return earthRadius * c;
}


function App() {
  const [language, setLanguage] = useState<Language>(() => {
    const saved = localStorage.getItem('dodan-language');
    return saved === 'fr' || saved === 'ar' ? saved : 'en';
  });

  useEffect(() => {
    localStorage.setItem('dodan-language', language);
  }, [language]);
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [isCommunityOpen, setIsCommunityOpen] = useState(false);
  const [reportType, setReportType] = useState<'dodan' | 'hole'>('dodan');
  const [reportLatitude, setReportLatitude] = useState('');
  const [reportLongitude, setReportLongitude] = useState('');
  const [reportMapsLink, setReportMapsLink] = useState('');
  const [isResolvingMapsLink, setIsResolvingMapsLink] = useState(false);
  const [reportDescription, setReportDescription] = useState('');
  const [reportSeverity, setReportSeverity] = useState(2);
  const [reportPhoto, setReportPhoto] = useState<File | null>(null);
  const [reportPhotoPreviewUrl, setReportPhotoPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!reportPhoto) {
      setReportPhotoPreviewUrl(null);
      return;
    }

    const previewUrl = URL.createObjectURL(reportPhoto);
    setReportPhotoPreviewUrl(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [reportPhoto]);

  const [reportStatus, setReportStatus] = useState('');
  const [communityError, setCommunityError] = useState('');
  const [session, setSession] = useState<AuthSession | null>(() => getCurrentSession());
  const [localReports, setLocalReports] = useState<CommunityHazard[]>([]);
  const [communityVotes, setCommunityVotes] = useState<HazardVote[]>([]);
  const [communityProfiles, setCommunityProfiles] = useState<CommunityProfile[]>([]);

  const refreshCommunityData = useCallback(async () => {
    if (!session) {
      setLocalReports([]);
      setCommunityVotes([]);
      setCommunityProfiles([]);
      return;
    }
    const data = await loadCommunityData();
    setLocalReports(data.hazards);
    setCommunityVotes(data.votes);
    setCommunityProfiles(data.profiles);
  }, [session]);

  useEffect(() => {
    const handleAuthChange = (event: Event) => {
      const detail = (event as CustomEvent<AuthSession | null>).detail;
      setSession(detail);
    };
    window.addEventListener('dodan-auth-change', handleAuthChange);
    return () => window.removeEventListener('dodan-auth-change', handleAuthChange);
  }, []);

  useEffect(() => {
    let active = true;
    if (!session) {
      setLocalReports([]);
      setCommunityVotes([]);
      setCommunityProfiles([]);
      return () => { active = false; };
    }
    const refresh = async () => {
      try {
        const data = await loadCommunityData();
        if (!active) return;
        setLocalReports(data.hazards);
        setCommunityVotes(data.votes);
        setCommunityProfiles(data.profiles);
        setCommunityError('');
      } catch (error) {
        if (active) setCommunityError(error instanceof Error ? error.message : 'Could not load community reports.');
      }
    };
    void refresh();
    const interval = window.setInterval(refresh, 20000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [session]);

  const [gpsPosition, setGpsPosition] = useState<GeolocationPosition | null>(
    null
  );

  const warningDistance = 50;
  const maximumGpsAccuracy = 30;

  const [hazardDistances, setHazardDistances] = useState<
    Record<string, number>
  >({});

  const [warningAudioUnlocked, setWarningAudioUnlocked] = useState(false);

  const lastWarningLevelsRef = useRef<Record<string, number>>({});
  const pendingWarningLevelsRef = useRef<Record<string, number>>({});

  const reportedHazards: RoadHazard[] = localReports.map((report) => ({
    id: report.id,
    type: report.hazard_type,
    latitude: report.latitude,
    longitude: report.longitude,
  }));

  const allKnownHazards = reportedHazards;

  const activeDistances = allKnownHazards.map((hazard) => ({
    hazard,
    distance: hazardDistances[hazard.id] ?? null,
  }));

  const [gpsError, setGpsError] = useState('');
  const [isGpsTracking, setIsGpsTracking] = useState(false);
  const gpsWatchIdRef = useRef<number | null>(null);

  const [recordingHazardId, setRecordingHazardId] = useState<string | null>(
    null
  );

  const [sounds, setSounds] = useState<Record<string, SoundId>>(
    Object.fromEntries(
      hazards.map((h) => {
        const savedSound = localStorage.getItem(`dodan-sound-${h.id}`) as SoundId | null;
        return [
          h.id,
          savedSound === 'sound12' ? h.defaultSound : savedSound || h.defaultSound,
        ];
      })
    ) as Record<string, SoundId>
  );

  useEffect(() => {
    Object.entries(sounds).forEach(([hazardId, soundId]) => {
      localStorage.setItem(`dodan-sound-${hazardId}`, soundId);
    });
  }, [sounds]);

  const [volumes, setVolumes] = useState<Record<string, number>>(() =>
    Object.fromEntries(
      hazards.map((hazard) => {
        const saved = Number(localStorage.getItem(`dodan-volume-${hazard.id}`));
        return [hazard.id, Number.isFinite(saved) && saved >= 1 && saved <= 100 ? saved : 75];
      })
    )
  );

  useEffect(() => {
    Object.entries(volumes).forEach(([hazardId, volume]) => {
      localStorage.setItem(`dodan-volume-${hazardId}`, String(volume));
    });
  }, [volumes]);

  const [customSounds, setCustomSounds] = useState<
    Record<string, CustomSound[]>
  >({});

  useEffect(() => {
    const restoreSounds = async () => {
      try {
        const savedSounds = await loadSoundsFromDB();
        const restoredSounds: Record<string, CustomSound[]> = {};

        for (const sound of savedSounds) {
          const url = URL.createObjectURL(sound.file);

          const restoredSound: CustomSound = {
            id: sound.id as `custom-${string}`,
            name: sound.name,
            url,
          };

          if (!restoredSounds[sound.hazardId]) {
            restoredSounds[sound.hazardId] = [];
          }

          restoredSounds[sound.hazardId].push(restoredSound);
        }

        setCustomSounds(restoredSounds);
      } catch (error) {
        console.error('Could not restore sounds:', error);
      }
    };

    void restoreSounds();
  }, []);

  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordingStreamRef = useRef<MediaStream | null>(null);
  const recordingChunksRef = useRef<Blob[]>([]);
  const recordingStartingRef = useRef(false);

  const handleSoundUpload = async (hazardId: string, file: File) => {
    const newSound: CustomSound = {
      id: `custom-${Date.now()}` as `custom-${string}`,
      name: file.name,
      url: URL.createObjectURL(file),
    };

    try {
      await saveSoundToDB(newSound.id, hazardId, file);

      setCustomSounds((previous) => ({
        ...previous,
        [hazardId]: [...(previous[hazardId] || []), newSound],
      }));

      setSounds((previous) => ({
        ...previous,
        [hazardId]: newSound.id,
      }));
    } catch (error) {
      URL.revokeObjectURL(newSound.url);
      console.error('Could not save sound:', error);
      alert(t.soundSaveFailed);
    }
  };

  const startRecording = async (hazardId: string) => {
    if (
      recordingStartingRef.current ||
      recordingHazardId ||
      recorderRef.current
    ) {
      return;
    }

    recordingStartingRef.current = true;

    if (
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      recordingStartingRef.current = false;
      alert(t.recordUnsupported);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recordingStreamRef.current = stream;
      recordingChunksRef.current = [];

      const preferredMimeTypes = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/ogg;codecs=opus',
      ];

      const mimeType = preferredMimeTypes.find((type) =>
        MediaRecorder.isTypeSupported(type)
      );

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      recorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          recordingChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const actualType = recorder.mimeType || 'audio/webm';
        const extension = actualType.includes('ogg') ? 'ogg' : 'webm';

        const recording = new Blob(recordingChunksRef.current, {
          type: actualType,
        });

        if (recording.size > 0) {
          const file = new File(
            [recording],
            `recording-${Date.now()}.${extension}`,
            { type: actualType }
          );

          handleSoundUpload(hazardId, file);
        }

        recordingStreamRef.current
          ?.getTracks()
          .forEach((track) => track.stop());

        recordingStreamRef.current = null;
        recorderRef.current = null;
        recordingStartingRef.current = false;
        recordingChunksRef.current = [];
        setRecordingHazardId(null);
      };

      recorder.start();
      recordingStartingRef.current = false;
      setRecordingHazardId(hazardId);
    } catch (error) {
      recordingStreamRef.current?.getTracks().forEach((track) => track.stop());
      recordingStreamRef.current = null;
      recorderRef.current = null;
      recordingStartingRef.current = false;
      setRecordingHazardId(null);

      console.error('Audio recording failed:', error);

      alert(
        t.recordFailed
      );
    }
  };

  const stopRecording = () => {
    if (recorderRef.current?.state === 'recording') {
      recorderRef.current.stop();
    }
  };

  const handleSoundDelete = async (hazardId: string, sound: CustomSound) => {
    const selectedAudio = previewAudioRef.current;

    if (selectedAudio && sounds[hazardId] === sound.id) {
      selectedAudio.pause();
      selectedAudio.currentTime = 0;
      previewAudioRef.current = null;
    }

    try {
      await deleteSoundFromDB(sound.id);
      URL.revokeObjectURL(sound.url);

      setCustomSounds((previous) => ({
        ...previous,
        [hazardId]: (previous[hazardId] || []).filter(
          (item) => item.id !== sound.id
        ),
      }));

      if (sounds[hazardId] === sound.id) {
        const defaultSound = hazards.find(
          (hazard) => hazard.id === hazardId
        )?.defaultSound;

        if (defaultSound) {
          setSounds((previous) => ({
            ...previous,
            [hazardId]: defaultSound as SoundId,
          }));
        }
      }
    } catch (error) {
      console.error('Could not delete sound:', error);
      alert(t.soundDeleteFailed);
    }
  };

  const startGpsTracking = () => {
    if (!navigator.geolocation) {
      setGpsError(t.gpsUnsupported);
      setIsGpsTracking(false);
      return;
    }

    // Clear old readings so the interface never presents a previous session
    // as the user's current location.
    setGpsPosition(null);
    setHazardDistances({});
    lastWarningLevelsRef.current = {};
    setGpsError('');

    try {
      const watchId = navigator.geolocation.watchPosition(
        (position) => {
          const { latitude, longitude, accuracy } = position.coords;

          if (
            !Number.isFinite(latitude) ||
            !Number.isFinite(longitude) ||
            !Number.isFinite(accuracy)
          ) {
            setGpsError(t.gpsInvalid);
            return;
          }

          setGpsPosition(position);
          setGpsError('');
        },
        (error) => {
          const messages: Record<number, string> = {
            1: t.gpsDenied,
            2: t.gpsUnavailable,
            3: t.gpsTimeout,
          };

          setGpsError(
            messages[error.code] || t.gpsFailed
          );
          setIsGpsTracking(false);

          if (gpsWatchIdRef.current !== null) {
            navigator.geolocation.clearWatch(gpsWatchIdRef.current);
            gpsWatchIdRef.current = null;
          }
        },
        {
          enableHighAccuracy: true,
          maximumAge: 1000,
          timeout: 20000,
        }
      );

      gpsWatchIdRef.current = watchId;
      setIsGpsTracking(true);
    } catch (error) {
      console.error('Could not start GPS tracking:', error);
      setGpsError(t.gpsStartFailed);
      setIsGpsTracking(false);
    }
  };



  const stopGpsTracking = () => {
    if (gpsWatchIdRef.current !== null) {
      navigator.geolocation.clearWatch(gpsWatchIdRef.current);
      gpsWatchIdRef.current = null;
    }

    setIsGpsTracking(false);
    setGpsPosition(null);
    setHazardDistances({});
    lastWarningLevelsRef.current = {};
  };

  useEffect(() => {
    return () => {
      if (gpsWatchIdRef.current !== null) {
        navigator.geolocation.clearWatch(gpsWatchIdRef.current);
      }

      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
        previewAudioRef.current = null;
      }

      if (recordingStreamRef.current) {
        recordingStreamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const t = translations[language];

  const applyGoogleMapsLocation = async () => {
    const link = reportMapsLink.trim();
    if (!link) return;
    if (!session) {
      setReportStatus(t.signInRequired);
      return;
    }
    setIsResolvingMapsLink(true);
    setReportStatus('');
    try {
      const response = await fetch(SUPABASE_URL + '/functions/v1/resolve-maps-link', {
        method: 'POST',
        headers: {
          apikey: SUPABASE_PUBLISHABLE_KEY,
          Authorization: 'Bearer ' + session.access_token,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ url: link }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || t.invalidMapsLink);
      const latitude = Number(result.latitude);
      const longitude = Number(result.longitude);
      if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
        throw new Error(t.invalidMapsLink);
      }
      setReportLatitude(latitude.toFixed(6));
      setReportLongitude(longitude.toFixed(6));
      setReportStatus(t.reportLocationReady);
    } catch (error) {
      setReportStatus(error instanceof Error ? error.message : t.invalidMapsLink);
    } finally {
      setIsResolvingMapsLink(false);
    }
  };

  const captureReportLocation = () => {
    if (!navigator.geolocation) {
      setReportStatus(t.reportLocationFailed);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setReportLatitude(position.coords.latitude.toFixed(6));
        setReportLongitude(position.coords.longitude.toFixed(6));
        setReportStatus(t.reportLocationReady);
      },
      () => setReportStatus(t.reportLocationFailed),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  };

  const deleteLocalReport = async (reportId: string) => {
    if (!session) {
      setCommunityError(t.signInRequired);
      return;
    }
    try {
      await deleteOwnHazard(reportId, session.user.id);
      await refreshCommunityData();
    } catch (error) {
      setCommunityError(error instanceof Error ? error.message : t.communityActionFailed);
    }
  };

  const voteOnLocalReport = async (reportId: string, vote: 'exists' | 'gone') => {
    if (!session) {
      setCommunityError(t.signInRequired);
      return;
    }
    const report = localReports.find((item) => item.id === reportId);
    if (!report || report.reporter_id === session.user.id) return;
    try {
      await castHazardVote(reportId, session.user.id, vote);
      await refreshCommunityData();
    } catch (error) {
      setCommunityError(error instanceof Error ? error.message : t.communityActionFailed);
    }
  };

  const saveLocalReport = async () => {
    if (!session) {
      setReportStatus(t.signInRequired);
      return;
    }
    const latitude = Number(reportLatitude);
    const longitude = Number(reportLongitude);

    if (
      !reportLatitude.trim() ||
      !reportLongitude.trim() ||
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      setReportStatus(t.invalidReportLocation);
      return;
    }

    try {
      setReportStatus(t.savingReport);
      const photoUrl = reportPhoto ? await uploadHazardPhoto(reportPhoto, session.user.id) : null;
      await createHazard({
        userId: session.user.id,
        type: reportType,
        latitude,
        longitude,
        description: reportDescription.trim(),
        severity: reportSeverity,
        photoUrl,
      });
      setReportDescription('');
      setReportPhoto(null);
      setReportMapsLink('');
      setReportStatus('');
      setIsReportOpen(false);
      await refreshCommunityData();
    } catch (error) {
      setReportStatus(error instanceof Error ? error.message : t.communityActionFailed);
    }
  };

  const previewSound = (sound: SoundId, volume: number): Promise<boolean> => {
    const customSound = Object.values(customSounds)
      .flat()
      .find((item) => item.id === sound);

    const soundIndex = Number(sound.replace('sound', '')) - 1;
    const soundUrl = customSound?.url || soundFiles[soundIndex];

    if (!soundUrl || volume <= 0) return Promise.resolve(false);

    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
      previewAudioRef.current.currentTime = 0;
    }

    const audio = new Audio(soundUrl);
    previewAudioRef.current = audio;
    audio.volume = Math.min(1, volume / 100);

    audio.addEventListener('ended', () => {
      if (previewAudioRef.current === audio) {
        previewAudioRef.current = null;
      }
    });

    return audio.play().then(
      () => true,
      (error) => {
        if (previewAudioRef.current === audio) {
          previewAudioRef.current = null;
        }

        console.error('Audio playback failed:', error);
        return false;
      }
    );
  };

  const triggerHazardWarning = async (hazard: RoadHazard, warningLevel: number) => {
    const previousLevel = lastWarningLevelsRef.current[hazard.id] || 0;
    const pendingLevel = pendingWarningLevelsRef.current[hazard.id] || 0;

    if (warningLevel <= previousLevel || warningLevel <= pendingLevel) return;

    const hazardSettings = hazards.find((item) => item.id === hazard.type);

    if (!hazardSettings) return;

    pendingWarningLevelsRef.current[hazard.id] = warningLevel;

    const played = await previewSound(
      sounds[hazardSettings.id],
      volumes[hazardSettings.id]
    );

    if (played) {
      lastWarningLevelsRef.current[hazard.id] = Math.max(
        lastWarningLevelsRef.current[hazard.id] || 0,
        warningLevel
      );
    }

    if (pendingWarningLevelsRef.current[hazard.id] === warningLevel) {
      delete pendingWarningLevelsRef.current[hazard.id];
    }
  };

  // Calculate the distance to every road hazard.
  useEffect(() => {
    if (!gpsPosition) {
      setHazardDistances({});
      lastWarningLevelsRef.current = {};
      return;
    }

    const distances: Record<string, number> = {};

    const hazardsToMeasure = allKnownHazards;

    for (const hazard of hazardsToMeasure) {
      distances[hazard.id] = calculateDistance(
        gpsPosition.coords.latitude,
        gpsPosition.coords.longitude,
        hazard.latitude,
        hazard.longitude
      );
    }

    setHazardDistances(distances);
  }, [gpsPosition, localReports]);

  // Automatic GPS warnings require a reasonably accurate location fix.
  useEffect(() => {
    if (!warningAudioUnlocked) return;

    if (!gpsPosition || gpsPosition.coords.accuracy > maximumGpsAccuracy) {
      return;
    }

    const candidates = activeDistances
      .filter(
        (item): item is { hazard: RoadHazard; distance: number } =>
          item.distance !== null && item.distance <= warningDistance
      )
      .sort((a, b) => a.distance - b.distance);

    for (const item of candidates) {
      const warningLevel = 1;

      const previousLevel = lastWarningLevelsRef.current[item.hazard.id] || 0;

      if (warningLevel > previousLevel) {
        void triggerHazardWarning(item.hazard, warningLevel);
        break;
      }
    }
  }, [
    localReports,
    hazardDistances,
    sounds,
    volumes,
    customSounds,
    warningAudioUnlocked,
    gpsPosition,
  ]);

  // Re-arm a hazard after moving beyond 70 metres.
  useEffect(() => {
    for (const item of activeDistances) {
      if (item.distance !== null && item.distance > warningDistance + 20) {
        lastWarningLevelsRef.current[item.hazard.id] = 0;
      }
    }
  }, [localReports, hazardDistances]);

  return (
    <main className="app" dir={language === 'ar' ? 'rtl' : 'ltr'}>
      <header className="topbar">
        <div className="topbar-controls">
          <AuthPanel language={language} />
          {session && <span className="reputation-chip">{t.reputation}: {communityProfiles.find((profile) => profile.id === session.user.id)?.reputation ?? 0}</span>}
          <select
            className="language"
            value={language}
            onChange={(e) => setLanguage(e.target.value as Language)}
            aria-label={t.language}
          >
            <option value="en">EN</option>
            <option value="fr">FR</option>
            <option value="ar">عربي</option>
          </select>
        </div>
      </header>

      <section className="hero">
        <div className="hero-tag">{t.heroTag}</div>

        <h1>
          <span className={language === 'ar' ? 'arabic-slogan' : ''}>{t.subtitle}</span>
        </h1>



        <img className="road-decoration" src={roadIcon} alt="" aria-hidden="true" />
      </section>

      <section className="settings">
        <div className="section-heading">
          <div>
            <span className="eyebrow">{t.eyebrow}</span>
            <h2>{t.settings}</h2>
          </div>
          <span className="sound-icon">♫</span>
        </div>

        <div className="hazard-grid">
          {hazards.map((hazard, index) => (
            <article className="hazard-card" key={hazard.id}>
              <div className="card-top">
                <span className="card-number">0{index + 1}</span>
                <span className={`sign sign-${hazard.id}`}>
                  <HazardIcon type={hazard.id} />
                </span>
              </div>

              <h3>{t.names[index]}</h3>

              <label className="field-label" htmlFor={`sound-${hazard.id}`}>
                {t.sound}
              </label>

              <div className="sound-control">
                <select
                  id={`sound-${hazard.id}`}
                  className="sound-select"
                  value={sounds[hazard.id]}
                  onChange={(e) =>
                    setSounds({
                      ...sounds,
                      [hazard.id]: e.target.value as SoundId,
                    })
                  }
                >
                  {soundFiles.map((_, index) => (
                    <option key={index} value={`sound${index + 1}`}>
                      {t.tone} {index + 1}
                    </option>
                  ))}

                  {(customSounds[hazard.id] || []).map((sound) => (
                    <option key={sound.id} value={sound.id}>
                      {sound.name}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  className="sound-play"
                  onClick={() =>
                    previewSound(sounds[hazard.id], volumes[hazard.id])
                  }
                  aria-label={t.previewSound}
                >
                  <img src={previewIcon} alt="" aria-hidden="true" />
                </button>
              </div>

              <div className="sound-record-controls">
                <input
                  ref={(element) => {
                    fileInputRefs.current[hazard.id] = element;
                  }}
                  id={`upload-${hazard.id}`}
                  className="sound-file-input"
                  type="file"
                  accept="audio/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];

                    if (file) {
                      void handleSoundUpload(hazard.id, file);
                      e.target.value = '';
                    }
                  }}
                />

                <button
                  type="button"
                  className="sound-upload-button"
                  onClick={() => fileInputRefs.current[hazard.id]?.click()}
                >
                  {t.upload}
                </button>

                <button
                  type="button"
                  className={
                    recordingHazardId === hazard.id
                      ? 'sound-record-button is-recording'
                      : 'sound-record-button'
                  }
                  onClick={() =>
                    recordingHazardId === hazard.id
                      ? stopRecording()
                      : startRecording(hazard.id)
                  }
                  disabled={
                    recordingHazardId !== null &&
                    recordingHazardId !== hazard.id
                  }
                >
                  <span className="record-indicator" />
                  {recordingHazardId === hazard.id
                    ? t.stopRecording
                    : t.record}
                </button>
              </div>

              {(customSounds[hazard.id] || []).length > 0 && (
                <div
                  className="custom-sound-list"
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                    marginTop: '12px',
                  }}
                >
                  {(customSounds[hazard.id] || []).map((sound) => (
                    <div
                      key={sound.id}
                      className="custom-sound-item"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '10px',
                      }}
                    >
                      <span style={{ minWidth: 0, overflowWrap: 'anywhere' }}>
                        {sound.name}
                      </span>

                      <button
                        type="button"
                        className="custom-sound-delete"
                        style={{
                          flexShrink: 0,
                          border: '1px solid #f0c9c5',
                          borderRadius: '8px',
                          background: '#fff5f4',
                          color: '#b5473c',
                          padding: '6px 10px',
                          fontSize: '12px',
                          fontWeight: 600,
                          lineHeight: 1,
                          cursor: 'pointer',
                          transition: 'background 0.2s, border-color 0.2s',
                        }}
                        onClick={() => handleSoundDelete(hazard.id, sound)}
                        aria-label={`Delete ${sound.name}`}
                        title={`Delete ${sound.name}`}
                      >
                        {t.remove}
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="volume-row">
                <label htmlFor={`volume-${hazard.id}`}>{t.volume}</label>
                <span>{volumes[hazard.id]}%</span>
              </div>

              <input
                id={`volume-${hazard.id}`}
                type="range"
                min="1"
                max="100"
                value={volumes[hazard.id]}
                onChange={(e) =>
                  setVolumes({
                    ...volumes,
                    [hazard.id]: Number(e.target.value),
                  })
                }
              />
            </article>
          ))}
        </div>
      </section>

      {isGpsTracking && (
        <section className="gps-section gps-active-card" aria-live="polite">
          <div className="gps-active-heading">
            <span className="gps-live-dot" />
            <h2>{t.drivingActive}</h2>
          </div>
          <p>{t.drivingReady}</p>
          {gpsPosition ? (
            <div className="gps-stats-grid">
              <div><small>{t.latitude}</small><strong>{gpsPosition.coords.latitude.toFixed(5)}</strong></div>
              <div><small>{t.longitude}</small><strong>{gpsPosition.coords.longitude.toFixed(5)}</strong></div>
              <div><small>{t.accuracy}</small><strong>±{Math.round(gpsPosition.coords.accuracy)} {t.metres}</strong></div>
            </div>
          ) : <p>{t.waiting}</p>}
          {gpsPosition && gpsPosition.coords.accuracy > maximumGpsAccuracy && <p className="gps-error">{t.accuracyWarning} {maximumGpsAccuracy} {t.metres}.</p>}
          {gpsError && <p className="gps-error">{gpsError}</p>}
        </section>
      )}



      {isReportOpen && (
        <section className="reporting-section">
          <div className="reporting-heading">
            <div>
              <span className="eyebrow">DODAN / COMMUNITY</span>
              <h2>{t.reportTitle}</h2>
            </div>
            <button type="button" className="report-close" onClick={() => setIsReportOpen(false)} aria-label={t.cancelReport}>×</button>
          </div>

          {!session && <p className="report-status">{t.signInRequired}</p>}
          <label className="field-label" htmlFor="report-type">{t.reportTypeLabel}</label>
          <select id="report-type" className="sound-select" value={reportType} onChange={(event) => setReportType(event.target.value as 'dodan' | 'hole')}>
            <option value="dodan">{t.names[0]}</option>
            <option value="hole">{t.names[1]}</option>
          </select>

          <label className="field-label" htmlFor="report-severity">{t.severity}</label>
          <select id="report-severity" className="sound-select" value={reportSeverity} onChange={(event) => setReportSeverity(Number(event.target.value))}>
            <option value={1}>{t.low}</option>
            <option value={2}>{t.medium}</option>
            <option value={3}>{t.high}</option>
          </select>

          <label className="field-label" htmlFor="report-latitude">{t.reportLocation}</label>
          <button type="button" className="location-button" onClick={captureReportLocation}>{t.useCurrentLocation}</button>
          <label className="field-label" htmlFor="report-maps-link">{t.googleMapsLink}</label>
          <div className="maps-link-row">
            <input id="report-maps-link" className="sound-select" type="text" value={reportMapsLink} onChange={(event) => setReportMapsLink(event.target.value)} placeholder="Google Maps link or: 34.80645, 10.76201" />
            <button type="button" className="location-button" onClick={() => void applyGoogleMapsLocation()} disabled={isResolvingMapsLink}>{isResolvingMapsLink ? t.resolvingMapsLink : t.applyMapsLink}</button>
          </div>
          <div className="report-coordinates">
            <input id="report-latitude" className="sound-select" type="number" step="any" value={reportLatitude} onChange={(event) => setReportLatitude(event.target.value)} placeholder={t.latitude} />
            <input aria-label={t.longitude} className="sound-select" type="number" step="any" value={reportLongitude} onChange={(event) => setReportLongitude(event.target.value)} placeholder={t.longitude} />
          </div>

          <label className="field-label" htmlFor="report-description">{t.description}</label>
          <textarea id="report-description" className="report-description" value={reportDescription} onChange={(event) => setReportDescription(event.target.value)} placeholder={t.descriptionPlaceholder} rows={3} />

          <label className="field-label" htmlFor="report-photo">{t.optionalPhoto}</label>
          <label className="photo-upload-button" htmlFor="report-photo">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7.5h3l1.5-2h7l1.5 2h3A1.5 1.5 0 0 1 21.5 9v9A1.5 1.5 0 0 1 20 19.5H4A1.5 1.5 0 0 1 2.5 18V9A1.5 1.5 0 0 1 4 7.5Z"/><circle cx="12" cy="13" r="3.5"/></svg>
            <span>{t.choosePhoto}</span>
            <input id="report-photo" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setReportPhoto(event.target.files?.[0] || null)} />
          </label>
          {reportPhotoPreviewUrl && (
            <div className="report-photo-selection">
              <img className="report-photo-selection-image" src={reportPhotoPreviewUrl} alt={t.reportPhotoAlt} />
              <div className="report-photo-selection-details">
                <small className="photo-selected-name">{reportPhoto?.name}</small>
                <button type="button" className="report-photo-remove-button" onClick={() => {
                  setReportPhoto(null);
                  const input = document.getElementById('report-photo') as HTMLInputElement | null;
                  if (input) input.value = '';
                }}>{t.removePhoto}</button>
              </div>
            </div>
          )}

          {reportStatus && <p className="report-status" role="status">{reportStatus}</p>}
          <div className="report-form-actions">
            <button type="button" className="report-save-button" onClick={() => void saveLocalReport()} disabled={!session}>{t.submitReport}</button>
            <button type="button" className="report-cancel-button" onClick={() => { setIsReportOpen(false); setReportStatus(''); setReportPhoto(null); }}>{t.cancelReport}</button>
          </div>


        </section>
      )}

      {isCommunityOpen && (
        <section className="reporting-section">
          <div className="reporting-heading">
            <div>
              <span className="eyebrow">DODAN / COMMUNITY</span>
              <h2>{t.savedReports} ({localReports.length})</h2>
            </div>
            <button type="button" className="report-close" onClick={() => setIsCommunityOpen(false)} aria-label={t.cancelReport}>×</button>
          </div>
          <div className="local-reports">

            {communityError && <p className="report-status" role="alert">{communityError}</p>}
            {!session ? (
              <p>{t.signInRequired}</p>
            ) : localReports.length === 0 ? (
              <p>{t.noReports}</p>
            ) : (
              localReports.map((report) => {
                const myVote = communityVotes.find((vote) => vote.hazard_id === report.id && vote.voter_id === session.user.id)?.vote;
                const isReporter = report.reporter_id === session.user.id;
                const reporterName = communityProfiles.find((profile) => profile.id === report.reporter_id)?.display_name || t.communityMember;
                return (
                  <article className="local-report-card" key={report.id}>
                    <strong>{report.hazard_type === 'dodan' ? t.names[0] : t.names[1]}</strong>
                    <span>{report.latitude.toFixed(6)}, {report.longitude.toFixed(6)}</span>
                    <small>{t.reportedBy}: {reporterName}</small>
                    <small>{t.severity}: {report.severity === 1 ? t.low : report.severity === 3 ? t.high : t.medium}</small>
                    <small>{t.state}: {report.state}/5 · {report.state === 5 ? t.confirmed : t.unconfirmed}</small>
                    {report.description && <p>{report.description}</p>}
                    {report.photo_url && <img className="report-photo-preview" src={report.photo_url} alt={t.reportPhotoAlt} loading="lazy" />}
                    <small>{new Date(report.created_at).toLocaleString(language === 'ar' ? 'ar-TN' : language === 'fr' ? 'fr-TN' : 'en-GB')}</small>
                    {!isReporter && (
                      <div className="report-form-actions">
                        <button type="button" className="confirm-hazard-button" onClick={() => void voteOnLocalReport(report.id, 'exists')} disabled={myVote === 'exists'}>{myVote === 'exists' ? t.votedExists : t.confirmExists}</button>
                        <button type="button" className="hazard-gone-button" onClick={() => void voteOnLocalReport(report.id, 'gone')} disabled={myVote === 'gone'}>{myVote === 'gone' ? t.votedGone : t.markGone}</button>
                      </div>
                    )}
                    {isReporter && <button type="button" className="local-report-delete" onClick={() => void deleteLocalReport(report.id)}>{t.deleteReport}</button>}
                  </article>
                );
              })
            )}
          </div>
        </section>
      )}

      <section className="actions">
        <button
          className="report-button"
          onClick={() => { setIsReportOpen(true); setReportStatus(''); }}
        >
          <span>＋</span> {t.report}
        </button>

        <button
          className="community-button"
          aria-expanded={isCommunityOpen}
          onClick={() => setIsCommunityOpen((open) => !open)}
        >
          {t.communityButton}
        </button>

        <button
          className={isGpsTracking ? "start-button stop-driving-button" : "start-button"}
          onClick={() => {
            if (isGpsTracking) {
              stopGpsTracking();
              setWarningAudioUnlocked(false);
            } else {
              startGpsTracking();
              setWarningAudioUnlocked(true);
              lastWarningLevelsRef.current = {};
            }
          }}
        >
          <img className="monitoring-icon" src={previewIcon} alt="" aria-hidden="true" /> {isGpsTracking ? t.stop : t.start}
        </button>
      </section>

      <footer>
        {t.footer}
        <a href={`${import.meta.env.BASE_URL}privacy.html`}>{t.privacy}</a>
        <span>© DODAN 2026</span>
      </footer>
    </main>
  );
}

export default App;
