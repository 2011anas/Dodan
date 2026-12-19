import { useEffect, useRef, useState } from 'react';
import './App.css';
import AuthPanel from './AuthPanel';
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
import wokWokWok from './sounds/wok-wok-wok.mp3';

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
  { id: 'radar', defaultSound: 'sound3' },
  { id: 'impasse', defaultSound: 'sound12' },
  { id: 'sand', defaultSound: 'sound12' },
  { id: 'custom', defaultSound: 'sound9' },
];

type RoadHazard = {
  id: string;
  type: string;
  latitude: number;
  longitude: number;
};

// Temporary test data.
// Stage 4 will replace this with hazards reported by users.
const roadHazards: RoadHazard[] = [
  {
    id: 'test-dodan',
    type: 'dodan',
    latitude: 34.8125194,
    longitude: 10.7928553,
  },
];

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
  wokWokWok,
];

const translations = {
  en: {
    subtitle: 'Your road. Your rules. Your safety.',
    settings: 'SOUND SETTINGS',
    volume: 'Volume',
    sound: 'Notification sound',
    report: 'REPORT A DANGER',
    start: 'START MONITORING',
    heroTag: "TUNISIAN ROAD SAFETY COMPANION",
    eyebrow: "01 / PERSONALIZE",
    gpsTitle: "GPS LOCATION",
    gpsDescription: "GPS tracking starts automatically when you press START MONITORING. The coordinates below show your live device location.",
    stopGps: "Stop GPS tracking",
    latitude: "Latitude",
    longitude: "Longitude",
    accuracy: "GPS accuracy",
    waiting: "Waiting for your location...",
    accuracyWarning: "GPS accuracy is currently too low for reliable warnings. Waiting until accuracy is within",
    distanceHazard: "Distance to the test hazard:",
    secondZone: "Second warning zone: 50 metres!",
    firstZone: "First warning zone: 100 metres!",
    noZone: "No warning zone reached.",
    routeTitle: "ROUTE MONITORING",
    routeDescription: "Enter your destination here. Dodan calculates a route and checks its temporary hazard data, then can open the same destination in Google Maps.",
    destination: "Destination",
    destinationPlaceholder: "e.g. Sfax city centre",
    calculating: "Calculating route...",
    calculateRoute: "Calculate and monitor route",
    routeDistance: "Route distance:",
    estimatedTime: "Estimated time:",
    hazardsFound: "Hazards found along route:",
    testData: "(saved on this device + temporary test data)",
    openMaps: "Open destination in Google Maps",
    clearRoute: "Clear route",
    useDestinationAsTestHazard: "Use destination as test hazard",
    routeNote: "Route services: OpenStreetMap search and OSRM routing. Public demo services have usage limits. Dodan does not read Google Maps' live route; it independently calculates and monitors its own route.",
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
    reportComing: "Reporting will be added in Stage 4.",
    reportTitle: "REPORT A ROAD HAZARD",
    reportTypeLabel: "Hazard type",
    reportLocation: "Hazard location",
    useCurrentLocation: "Use my current location",
    description: "Description (optional)",
    descriptionPlaceholder: "Describe the hazard or add useful details...",
    submitReport: "Save report on this device",
    cancelReport: "Cancel",
    deleteReport: "Delete",
    confirmExists: "Confirm it exists",
    markGone: "No longer there",
    verificationCounts: "Local votes on this device",
    yourVoteExists: "Your vote: exists",
    yourVoteGone: "Your vote: no longer there",
    savedReports: "SAVED LOCAL REPORTS",
    noReports: "No reports saved on this device yet.",
    reportSaved: "Report saved on this device. It is not shared with other users.",
    reportLocationReady: "Current location added.",
    reportLocationFailed: "Could not get your location. Check location permission or enter coordinates manually.",
    invalidReportLocation: "Enter valid latitude and longitude before saving.",
    drivingComing: "Driving mode will be added in Stage 3.",
    previewSound: "Preview selected sound",
    language: "Language",
    min: "min",
    routeReady: "Route ready. Dodan will monitor reported test hazards along this route and near your live position.",
    routeStopped: "Route monitoring stopped.",
    routeUpdated: "Route updated from your current location.",
    routeUpdateFailed: "Could not update the route right now. GPS hazard checks near your position remain active.",
    enterDestination: "Enter a destination first.",
    needGps: "Press START MONITORING and wait for a location fix before calculating a route.",
    findingRoute: "Finding the destination and calculating a driving route...",
    destinationNotFound: "Destination not found. Try adding the city or governorate.",
    routeUnavailable: "No driving route was found for this destination.",
    routeFailed: "Could not calculate the route. Please try again.",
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
    rerouting: "You appear to have left the planned route. Updating it from your current GPS position...",
    routingUnavailable: "The routing service is unavailable.",
    searchUnavailable: "The destination search service is unavailable.",
    rerouteUnavailable: "The rerouting service is unavailable.",
    noAlternativeRoute: "No alternative route was found.",
    footer: 'Drive safely. Let Dodan handle the alerts.',
    names: [
      'Dodan',
      'Hole',
      'Radar',
      'Impasse',
      'Sand street',
      'Custom danger',
    ],
    sounds: {
      donkey: 'Donkey',
      beep: 'Beep',
      trombone: 'Sad trombone',
      carriage: 'Old carriage',
      bell: 'Classic bell',
      silent: 'Silent',
    },
  },
  fr: {
    subtitle: 'Votre route. Vos règles. Votre sécurité.',
    settings: 'RÉGLAGES SONORES',
    volume: 'Volume',
    sound: 'Son de notification',
    report: 'SIGNALER UN DANGER',
    start: 'DÉMARRER LE SUIVI',
    heroTag: "VOTRE COMPAGNON DE SÉCURITÉ ROUTIÈRE",
    eyebrow: "01 / PERSONNALISATION",
    gpsTitle: "POSITION GPS",
    gpsDescription: "Le suivi GPS démarre automatiquement lorsque vous appuyez sur DÉMARRER LA SURVEILLANCE. Les coordonnées ci-dessous indiquent votre position en direct.",
    stopGps: "Arrêter le suivi GPS",
    latitude: "Latitude",
    longitude: "Longitude",
    accuracy: "Précision GPS",
    waiting: "En attente de votre position...",
    accuracyWarning: "La précision GPS est actuellement insuffisante pour des alertes fiables. Attente d'une précision inférieure ou égale à",
    distanceHazard: "Distance jusqu'au danger de test :",
    secondZone: "Deuxième zone d'alerte : 50 mètres !",
    firstZone: "Première zone d'alerte : 100 mètres !",
    noZone: "Aucune zone d'alerte atteinte.",
    routeTitle: "SUIVI DE L'ITINÉRAIRE",
    routeDescription: "Saisissez votre destination. Dodan calcule un itinéraire et vérifie les données temporaires sur les dangers, puis peut ouvrir cette destination dans Google Maps.",
    destination: "Destination",
    destinationPlaceholder: "Ex. : centre-ville de Sfax",
    calculating: "Calcul de l'itinéraire...",
    calculateRoute: "Calculer et suivre l'itinéraire",
    routeDistance: "Distance de l'itinéraire :",
    estimatedTime: "Durée estimée :",
    hazardsFound: "Dangers détectés sur l'itinéraire :",
    testData: "(signalements enregistrés sur cet appareil + données de test)",
    openMaps: "Ouvrir la destination dans Google Maps",
    clearRoute: "Effacer l'itinéraire",
    useDestinationAsTestHazard: "Utiliser la destination comme danger de test",
    routeNote: "Services d'itinéraire : recherche OpenStreetMap et calcul OSRM. Les services publics de démonstration ont des limites d'utilisation. Dodan ne lit pas l'itinéraire en direct de Google Maps ; il calcule et suit son propre itinéraire.",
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
    reportComing: "Le signalement sera ajouté à l'étape 4.",
    reportTitle: "SIGNALER UN DANGER ROUTIER",
    reportTypeLabel: "Type de danger",
    reportLocation: "Emplacement du danger",
    useCurrentLocation: "Utiliser ma position actuelle",
    description: "Description (facultative)",
    descriptionPlaceholder: "Décrivez le danger ou ajoutez des précisions utiles...",
    submitReport: "Enregistrer sur cet appareil",
    cancelReport: "Annuler",
    deleteReport: "Supprimer",
    confirmExists: "Confirmer que le danger existe",
    markGone: "Le danger n'existe plus",
    verificationCounts: "Votes locaux sur cet appareil",
    yourVoteExists: "Votre vote : existe",
    yourVoteGone: "Votre vote : n'existe plus",
    savedReports: "SIGNALEMENTS LOCAUX ENREGISTRÉS",
    noReports: "Aucun signalement enregistré sur cet appareil.",
    reportSaved: "Signalement enregistré sur cet appareil. Il n'est pas partagé avec les autres utilisateurs.",
    reportLocationReady: "Position actuelle ajoutée.",
    reportLocationFailed: "Impossible d'obtenir votre position. Vérifiez l'autorisation ou saisissez les coordonnées manuellement.",
    invalidReportLocation: "Saisissez une latitude et une longitude valides avant l'enregistrement.",
    drivingComing: "Le mode conduite sera ajouté à l'étape 3.",
    previewSound: "Écouter le son sélectionné",
    language: "Langue",
    min: "min",
    routeReady: "Itinéraire prêt. Dodan surveillera les dangers de test signalés sur cet itinéraire et près de votre position GPS.",
    routeStopped: "Suivi de l'itinéraire arrêté.",
    routeUpdated: "Itinéraire mis à jour depuis votre position actuelle.",
    routeUpdateFailed: "Impossible de mettre à jour l'itinéraire pour le moment. La détection GPS des dangers à proximité reste active.",
    enterDestination: "Saisissez d'abord une destination.",
    needGps: "Appuyez sur DÉMARRER LA SURVEILLANCE et attendez votre position avant de calculer un itinéraire.",
    findingRoute: "Recherche de la destination et calcul de l'itinéraire...",
    destinationNotFound: "Destination introuvable. Essayez d'ajouter la ville ou le gouvernorat.",
    routeUnavailable: "Aucun itinéraire routier trouvé pour cette destination.",
    routeFailed: "Impossible de calculer l'itinéraire. Veuillez réessayer.",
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
    rerouting: "Vous semblez avoir quitté l'itinéraire prévu. Mise à jour depuis votre position GPS actuelle...",
    routingUnavailable: "Le service de calcul d'itinéraire est indisponible.",
    searchUnavailable: "Le service de recherche de destinations est indisponible.",
    rerouteUnavailable: "Le service de recalcul d'itinéraire est indisponible.",
    noAlternativeRoute: "Aucun autre itinéraire n'a été trouvé.",
    footer: 'Conduisez prudemment. Dodan se charge du reste.',
    names: [
      'Dodan',
      'Trou',
      'Radar',
      'Impasse',
      'Rue sablonneuse',
      'Danger personnalisé',
    ],
    sounds: {
      donkey: 'Âne',
      beep: 'Bip',
      trombone: 'Trombone triste',
      carriage: 'Vieille carriole',
      bell: 'Cloche classique',
      silent: 'Silencieux',
    },
  },
  ar: {
    subtitle: 'طريقك. قواعدك. وسلامتك.',
    settings: 'إعدادات الأصوات',
    volume: 'مستوى الصوت',
    sound: 'صوت التنبيه',
    report: 'الإبلاغ عن خطر',
    start: 'ابدأ المتابعة',
    heroTag: "رفيقك للسلامة على الطرقات في تونس",
    eyebrow: "01 / التخصيص",
    gpsTitle: "الموقع عبر GPS",
    gpsDescription: "يبدأ تتبّع GPS تلقائيًا عند الضغط على زر بدء المراقبة. تعرض الإحداثيات أدناه موقع جهازك المباشر.",
    stopGps: "إيقاف تتبّع GPS",
    latitude: "خط العرض",
    longitude: "خط الطول",
    accuracy: "دقة GPS",
    waiting: "في انتظار تحديد موقعك...",
    accuracyWarning: "دقة GPS الحالية غير كافية لإطلاق تنبيهات موثوقة. في انتظار تحسن الدقة إلى",
    distanceHazard: "المسافة إلى الخطر التجريبي:",
    secondZone: "منطقة التنبيه الثانية: 50 مترًا!",
    firstZone: "منطقة التنبيه الأولى: 100 متر!",
    noZone: "لم تصل إلى أي منطقة تنبيه.",
    routeTitle: "متابعة المسار",
    routeDescription: "أدخل وجهتك هنا. يحسب دودان المسار ويتحقق من بيانات الأخطار التجريبية، ويمكنه فتح الوجهة نفسها في خرائط Google.",
    destination: "الوجهة",
    destinationPlaceholder: "مثال: وسط مدينة صفاقس",
    calculating: "جارٍ حساب المسار...",
    calculateRoute: "احسب المسار وابدأ متابعته",
    routeDistance: "مسافة المسار:",
    estimatedTime: "المدة المقدّرة:",
    hazardsFound: "الأخطار الموجودة على المسار:",
    testData: "(البلاغات المحفوظة على هذا الجهاز + بيانات تجريبية)",
    openMaps: "افتح الوجهة في خرائط Google",
    clearRoute: "إلغاء المسار",
    useDestinationAsTestHazard: "استخدم الوجهة كخطر تجريبي",
    routeNote: "خدمات المسار: البحث عبر OpenStreetMap وحساب المسار عبر OSRM. للخدمات التجريبية العامة حدود في الاستخدام. لا يقرأ دودان المسار المباشر من خرائط Google، بل يحسب مساره ويتابعه بشكل مستقل.",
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
    reportComing: "ستُضاف ميزة الإبلاغ في المرحلة الرابعة.",
    reportTitle: "الإبلاغ عن خطر على الطريق",
    reportTypeLabel: "نوع الخطر",
    reportLocation: "موقع الخطر",
    useCurrentLocation: "استخدم موقعي الحالي",
    description: "الوصف (اختياري)",
    descriptionPlaceholder: "صف الخطر أو أضف تفاصيل مفيدة...",
    submitReport: "حفظ البلاغ على هذا الجهاز",
    cancelReport: "إلغاء",
    deleteReport: "حذف",
    confirmExists: "أؤكد أن الخطر موجود",
    markGone: "الخطر لم يعد موجودًا",
    verificationCounts: "أصوات محلية على هذا الجهاز",
    yourVoteExists: "تصويتك: الخطر موجود",
    yourVoteGone: "تصويتك: الخطر لم يعد موجودًا",
    savedReports: "البلاغات المحفوظة محليًا",
    noReports: "لا توجد بلاغات محفوظة على هذا الجهاز بعد.",
    reportSaved: "تم حفظ البلاغ على هذا الجهاز. لن تتم مشاركته مع المستخدمين الآخرين.",
    reportLocationReady: "تمت إضافة الموقع الحالي.",
    reportLocationFailed: "تعذّر تحديد موقعك. تحقق من إذن الموقع أو أدخل الإحداثيات يدويًا.",
    invalidReportLocation: "أدخل خط عرض وخط طول صالحين قبل الحفظ.",
    drivingComing: "سيُضاف وضع القيادة في المرحلة الثالثة.",
    previewSound: "معاينة الصوت المختار",
    language: "اللغة",
    min: "دقيقة",
    routeReady: "المسار جاهز. سيتابع دودان أخطار الاختبار المسجّلة على هذا المسار وبالقرب من موقعك الحالي.",
    routeStopped: "تم إيقاف متابعة المسار.",
    routeUpdated: "تم تحديث المسار انطلاقًا من موقعك الحالي.",
    routeUpdateFailed: "تعذّر تحديث المسار الآن. سيستمر التحقق من الأخطار القريبة عبر GPS.",
    enterDestination: "أدخل الوجهة أولًا.",
    needGps: "اضغط على زر بدء المراقبة وانتظر تحديد موقعك قبل حساب المسار.",
    findingRoute: "جارٍ البحث عن الوجهة وحساب مسار القيادة...",
    destinationNotFound: "لم يتم العثور على الوجهة. حاول إضافة المدينة أو الولاية.",
    routeUnavailable: "لم يتم العثور على مسار للقيادة إلى هذه الوجهة.",
    routeFailed: "تعذّر حساب المسار. حاول مجددًا.",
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
    rerouting: "يبدو أنك غادرت المسار المحدد. جارٍ تحديثه انطلاقًا من موقع GPS الحالي...",
    routingUnavailable: "خدمة حساب المسارات غير متاحة حاليًا.",
    searchUnavailable: "خدمة البحث عن الوجهات غير متاحة حاليًا.",
    rerouteUnavailable: "خدمة إعادة حساب المسار غير متاحة حاليًا.",
    noAlternativeRoute: "لم يتم العثور على مسار بديل.",
    footer: 'قد بأمان، ودع دودان يتولى التنبيهات.',
    names: ['دودان', 'حفرة', 'رادار', 'طريق مسدود', 'كرين', 'خطر'],
    sounds: {
      donkey: 'نهيق الحمار',
      beep: 'بيب',
      trombone: 'زمارة',
      carriage: 'كريطة',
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

function HazardIcon({ id }: { id: string }) {
  const common = {
    viewBox: "0 0 100 100",
    className: "hazard-drawing",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 5,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };

  switch (id) {
    case "dodan":
      return (
        <svg {...common}>
          <path d="M8 68 H30 Q38 68 42 55 Q46 42 54 42 Q62 42 66 55 Q70 68 78 68 H92" />
          <path d="M8 82 H92" strokeDasharray="8 8" opacity=".45" />
          <path d="M14 26 V42 M86 26 V42" opacity=".35" />
          <path d="M34 24 L66 24" strokeWidth="3" opacity=".4" />
          <circle cx="54" cy="42" r="4" fill="currentColor" stroke="none" />
        </svg>
      );
    case "hole":
      return (
        <svg {...common}>
          <path d="M8 28 H34 M66 28 H92 M8 78 H30 M70 78 H92" opacity=".45" />
          <path d="M12 48 L25 42 L31 52 L39 47 L45 57" />
          <path d="M88 48 L75 42 L69 52 L61 47 L55 57" />
          <path d="M28 65 Q34 49 50 51 Q68 49 74 65 Q68 82 50 83 Q32 82 28 65Z" fill="currentColor" opacity=".16" />
          <path d="M28 65 Q34 49 50 51 Q68 49 74 65 Q68 82 50 83 Q32 82 28 65Z" />
          <path d="M43 60 L50 68 L57 60" opacity=".65" />
        </svg>
      );
    case "radar":
      return (
        <svg {...common}>
          <path d="M18 82 H82" opacity=".4" />
          <path d="M29 40 Q30 24 48 22 Q66 23 68 40 L68 47 H29Z" fill="currentColor" opacity=".14" />
          <path d="M29 40 Q30 24 48 22 Q66 23 68 40" />
          <path d="M23 42 H74 L68 49 H29Z" fill="currentColor" />
          <path d="M40 50 Q48 57 57 50" />
          <path d="M40 60 Q49 66 58 60" opacity=".55" />
          <path d="M37 49 L37 72 Q49 82 62 72 L62 49" />
          <path d="M61 60 L77 54 L83 60 L67 69" fill="currentColor" opacity=".18" />
          <path d="M61 60 L77 54 L83 60 L67 69" />
          <path d="M76 46 Q87 40 91 49 M79 38 Q94 30 98 43" strokeWidth="3" />
        </svg>
      );
    case "impasse":
      return (
        <svg {...common}>
          <path d="M14 72 H86" strokeWidth="7" opacity=".28" />
          <path d="M50 82 V45" />
          <path d="M50 45 V20" strokeDasharray="5 7" opacity=".5" />
          <path d="M24 31 H76" strokeWidth="8" />
          <path d="M30 24 L38 38 M46 24 L54 38 M62 24 L70 38" strokeWidth="4" />
          <path d="M34 83 H66" opacity=".45" />
        </svg>
      );
    case "sand":
      return (
        <svg {...common}>
          <path d="M9 24 Q27 32 18 48 Q12 62 28 78 M91 24 Q73 32 82 48 Q88 62 72 78" />
          <path d="M34 18 Q45 30 39 43 Q33 57 48 82 M66 18 Q55 30 61 43 Q67 57 52 82" opacity=".4" />
          <path d="M50 22 L46 34 M50 48 L46 56 M50 70 L46 78" strokeWidth="3" strokeDasharray="2 5" />
          <circle cx="25" cy="29" r="3" fill="currentColor" stroke="none" />
          <circle cx="75" cy="65" r="4" fill="currentColor" stroke="none" />
          <circle cx="30" cy="72" r="2.5" fill="currentColor" stroke="none" />
          <circle cx="72" cy="34" r="2.5" fill="currentColor" stroke="none" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <path d="M50 10 L91 83 H9Z" fill="currentColor" opacity=".12" />
          <path d="M50 10 L91 83 H9Z" />
          <path d="M50 34 V56" strokeWidth="8" />
          <circle cx="50" cy="69" r="4" fill="currentColor" stroke="none" />
          <path d="M76 18 L84 10 M82 29 H94" strokeWidth="3" opacity=".5" />
        </svg>
      );
  }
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

type RoutePoint = [number, number];

type LocalHazardReport = {
  id: string;
  type: string;
  latitude: number;
  longitude: number;
  description: string;
  createdAt: string;
  confirmations?: number;
  notPresentVotes?: number;
  localVote?: 'exists' | 'gone';
};

type PlannedRoute = {
  destinationName: string;
  destination: RoutePoint;
  coordinates: RoutePoint[];
  distance: number;
  duration: number;
};

function distanceToRoute(latitude: number, longitude: number, route: RoutePoint[]) {
  if (route.length < 2) return Number.POSITIVE_INFINITY;
  let minimum = Number.POSITIVE_INFINITY;
  const metresPerDegree = 111320;
  for (let i = 1; i < route.length; i += 1) {
    const [lon1, lat1] = route[i - 1];
    const [lon2, lat2] = route[i];
    const meanLatitude = ((lat1 + lat2) / 2) * Math.PI / 180;
    const xScale = metresPerDegree * Math.cos(meanLatitude);
    const ax = (lon1 - longitude) * xScale;
    const ay = (lat1 - latitude) * metresPerDegree;
    const bx = (lon2 - longitude) * xScale;
    const by = (lat2 - latitude) * metresPerDegree;
    const dx = bx - ax;
    const dy = by - ay;
    const lengthSquared = dx * dx + dy * dy;
    const t = lengthSquared === 0 ? 0 : Math.max(0, Math.min(1, -(ax * dx + ay * dy) / lengthSquared));
    minimum = Math.min(minimum, Math.hypot(ax + t * dx, ay + t * dy));
  }
  return minimum;
}

function App() {
  const [language, setLanguage] = useState<Language>('en');
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [reportType, setReportType] = useState('dodan');
  const [reportLatitude, setReportLatitude] = useState('');
  const [reportLongitude, setReportLongitude] = useState('');
  const [reportDescription, setReportDescription] = useState('');
  const [reportStatus, setReportStatus] = useState('');
  const [localReports, setLocalReports] = useState<LocalHazardReport[]>(() => {
    try {
      const saved = localStorage.getItem('dodan-local-hazard-reports');
      return saved ? JSON.parse(saved) as LocalHazardReport[] : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem('dodan-local-hazard-reports', JSON.stringify(localReports));
  }, [localReports]);

  const [gpsPosition, setGpsPosition] = useState<GeolocationPosition | null>(
    null
  );

  const firstWarningDistance = 100;
  const secondWarningDistance = 50;
  const maximumGpsAccuracy = 30;

  const [hazardDistances, setHazardDistances] = useState<
    Record<string, number>
  >({});

  const [warningAudioUnlocked, setWarningAudioUnlocked] = useState(false);

  const lastWarningLevelsRef = useRef<Record<string, number>>({});
  const pendingWarningLevelsRef = useRef<Record<string, number>>({});

  const [destinationInput, setDestinationInput] = useState('');
  const [plannedRoute, setPlannedRoute] = useState<PlannedRoute | null>(null);
  const [destinationTestHazard, setDestinationTestHazard] = useState<RoadHazard | null>(null);
  const [routeStatus, setRouteStatus] = useState('');
  const [isCalculatingRoute, setIsCalculatingRoute] = useState(false);
  const rerouteInProgressRef = useRef(false);
  const lastRerouteAtRef = useRef(0);

  const reportedHazards: RoadHazard[] = localReports.map((report) => ({
    id: report.id,
    type: report.type,
    latitude: report.latitude,
    longitude: report.longitude,
  }));

  const allKnownHazards = [...roadHazards, ...reportedHazards];

  const routeHazards = destinationTestHazard
    ? [destinationTestHazard]
    : plannedRoute
    ? allKnownHazards.filter((hazard) => {
        const isAlongPlannedRoute =
          distanceToRoute(hazard.latitude, hazard.longitude, plannedRoute.coordinates) <= 45;
        const isNearLivePosition = gpsPosition
          ? calculateDistance(
              gpsPosition.coords.latitude,
              gpsPosition.coords.longitude,
              hazard.latitude,
              hazard.longitude
            ) <= 250
          : false;
        return isAlongPlannedRoute || isNearLivePosition;
      })
    : allKnownHazards;

  const activeDistances = routeHazards.map((hazard) => ({
    hazard,
    distance: hazardDistances[hazard.id] ?? null,
  }));

  const nearestDistance = activeDistances.reduce<number | null>(
    (nearest, item) => {
      if (item.distance === null) return nearest;

      return nearest === null
        ? item.distance
        : Math.min(nearest, item.distance);
    },
    null
  );

  const activeDistance = nearestDistance;

  const isInFirstWarningZone =
    activeDistance !== null &&
    activeDistance <= firstWarningDistance &&
    activeDistance > secondWarningDistance;

  const isInSecondWarningZone =
    activeDistance !== null && activeDistance <= secondWarningDistance;

  const [gpsError, setGpsError] = useState('');
  const [isGpsTracking, setIsGpsTracking] = useState(false);
  const gpsWatchIdRef = useRef<number | null>(null);

  const [recordingHazardId, setRecordingHazardId] = useState<string | null>(
    null
  );

  const [sounds, setSounds] = useState<Record<string, SoundId>>(
    Object.fromEntries(
      hazards.map((h) => [
        h.id,
        (localStorage.getItem(`dodan-sound-${h.id}`) as SoundId) ||
          h.defaultSound,
      ])
    ) as Record<string, SoundId>
  );

  useEffect(() => {
    Object.entries(sounds).forEach(([hazardId, soundId]) => {
      localStorage.setItem(`dodan-sound-${hazardId}`, soundId);
    });
  }, [sounds]);

  const [volumes, setVolumes] = useState<Record<string, number>>(
    Object.fromEntries(hazards.map((h) => [h.id, 75]))
  );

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


  const calculatePlannedRoute = async (destinationOverride?: string) => {
    const destinationText = (destinationOverride ?? destinationInput).trim();
    if (!destinationText) {
      setRouteStatus(t.enterDestination);
      return;
    }
    if (!gpsPosition) {
      setRouteStatus(t.needGps);
      return;
    }

    setIsCalculatingRoute(true);
    setRouteStatus(t.findingRoute);
    try {
      const geocodeResponse = await fetch(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(destinationText)}`,
        { headers: { Accept: 'application/json' } }
      );
      if (!geocodeResponse.ok) throw new Error(t.searchUnavailable);
      const places = (await geocodeResponse.json()) as { lat: string; lon: string; display_name: string }[];
      if (!places.length) throw new Error(t.destinationNotFound);

      const destination: RoutePoint = [Number(places[0].lon), Number(places[0].lat)];
      const origin: RoutePoint = [gpsPosition.coords.longitude, gpsPosition.coords.latitude];
      const routeResponse = await fetch(
        `https://router.project-osrm.org/route/v1/driving/${origin[0]},${origin[1]};${destination[0]},${destination[1]}?overview=full&geometries=geojson&steps=false`
      );
      if (!routeResponse.ok) throw new Error(t.routingUnavailable);
      const routeData = await routeResponse.json();
      const route = routeData.routes?.[0];
      if (!route?.geometry?.coordinates?.length) throw new Error(t.routeUnavailable);

      setPlannedRoute({
        destinationName: places[0].display_name,
        destination,
        coordinates: route.geometry.coordinates as RoutePoint[],
        distance: route.distance,
        duration: route.duration,
      });
      lastWarningLevelsRef.current = {};
      setRouteStatus(t.routeReady);
    } catch (error) {
      setRouteStatus(error instanceof Error ? error.message : t.routeFailed);
    } finally {
      setIsCalculatingRoute(false);
    }
  };

  const useDestinationAsTestHazard = () => {
    if (!plannedRoute) return;

    setDestinationTestHazard({
      id: "test-destination",
      type: "dodan",
      latitude: plannedRoute.destination[1],
      longitude: plannedRoute.destination[0],
    });
    lastWarningLevelsRef.current = {};
    pendingWarningLevelsRef.current = {};
  };

  const openPlannedRouteInMaps = () => {
    if (!plannedRoute || !gpsPosition) return;
    const url = `https://www.google.com/maps/dir/?api=1&origin=${gpsPosition.coords.latitude},${gpsPosition.coords.longitude}&destination=${plannedRoute.destination[1]},${plannedRoute.destination[0]}&travelmode=driving`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  useEffect(() => {
    if (!plannedRoute || !gpsPosition || gpsPosition.coords.accuracy > maximumGpsAccuracy) return;
    const distanceFromRoute = distanceToRoute(
      gpsPosition.coords.latitude,
      gpsPosition.coords.longitude,
      plannedRoute.coordinates
    );
    const now = Date.now();
    if (distanceFromRoute > 90 && now - lastRerouteAtRef.current > 45000 && !rerouteInProgressRef.current) {
      rerouteInProgressRef.current = true;
      lastRerouteAtRef.current = now;
      setRouteStatus(t.rerouting);
      const destination = plannedRoute.destination;
      const updateRoute = async () => {
        try {
          const origin = [gpsPosition.coords.longitude, gpsPosition.coords.latitude];
          const response = await fetch(
            `https://router.project-osrm.org/route/v1/driving/${origin[0]},${origin[1]};${destination[0]},${destination[1]}?overview=full&geometries=geojson&steps=false`
          );
          if (!response.ok) throw new Error(t.rerouteUnavailable);
          const data = await response.json();
          const route = data.routes?.[0];
          if (!route?.geometry?.coordinates?.length) throw new Error(t.noAlternativeRoute);
          setPlannedRoute((previous) => previous ? {
            ...previous,
            coordinates: route.geometry.coordinates as RoutePoint[],
            distance: route.distance,
            duration: route.duration,
          } : previous);
          lastWarningLevelsRef.current = {};
          setRouteStatus(t.routeUpdated);
        } catch {
          setRouteStatus(t.routeUpdateFailed);
        } finally {
          rerouteInProgressRef.current = false;
        }
      };
      void updateRoute();
    }
  }, [gpsPosition, plannedRoute]);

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

  const deleteLocalReport = (reportId: string) => {
    setLocalReports((previous) => previous.filter((report) => report.id !== reportId));
  };

  const voteOnLocalReport = (reportId: string, vote: 'exists' | 'gone') => {
    setLocalReports((previous) => previous.map((report) => {
      if (report.id !== reportId) return report;
      const oldVote = report.localVote;
      if (oldVote === vote) return report;
      return {
        ...report,
        confirmations: Math.max(0, report.confirmations || 0) + (vote === 'exists' ? 1 : 0) - (oldVote === 'exists' ? 1 : 0),
        notPresentVotes: Math.max(0, report.notPresentVotes || 0) + (vote === 'gone' ? 1 : 0) - (oldVote === 'gone' ? 1 : 0),
        localVote: vote,
      };
    }));
  };

  const saveLocalReport = () => {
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

    const newReport: LocalHazardReport = {
      id: `local-${Date.now()}`,
      type: reportType,
      latitude,
      longitude,
      description: reportDescription.trim(),
      createdAt: new Date().toISOString(),
    };

    setLocalReports((previous) => [newReport, ...previous]);
    setReportDescription('');
    setReportStatus(t.reportSaved);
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
      lastWarningLevelsRef.current[hazard.id] = warningLevel;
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

    const hazardsToMeasure = destinationTestHazard
      ? [destinationTestHazard]
      : [...roadHazards, ...localReports.map((report) => ({
          id: report.id,
          type: report.type,
          latitude: report.latitude,
          longitude: report.longitude,
        }))];

    for (const hazard of hazardsToMeasure) {
      distances[hazard.id] = calculateDistance(
        gpsPosition.coords.latitude,
        gpsPosition.coords.longitude,
        hazard.latitude,
        hazard.longitude
      );
    }

    setHazardDistances(distances);
  }, [gpsPosition, destinationTestHazard, localReports]);

  // Automatic GPS warnings require a reasonably accurate location fix.
  useEffect(() => {
    if (!warningAudioUnlocked) return;

    if (!gpsPosition || gpsPosition.coords.accuracy > maximumGpsAccuracy) {
      return;
    }

    const candidates = activeDistances
      .filter(
        (item): item is { hazard: RoadHazard; distance: number } =>
          item.distance !== null && item.distance <= firstWarningDistance
      )
      .sort((a, b) => a.distance - b.distance);

    for (const item of candidates) {
      const warningLevel = item.distance <= secondWarningDistance ? 2 : 1;

      const previousLevel = lastWarningLevelsRef.current[item.hazard.id] || 0;

      if (warningLevel > previousLevel) {
        void triggerHazardWarning(item.hazard, warningLevel);
        break;
      }
    }
  }, [
    activeDistance,
    hazardDistances,
    sounds,
    volumes,
    customSounds,
    warningAudioUnlocked,
    gpsPosition,
  ]);

  // Reset each hazard's warning levels after moving beyond 120 metres.
  useEffect(() => {
    for (const item of activeDistances) {
      if (item.distance !== null && item.distance > firstWarningDistance + 20) {
        lastWarningLevelsRef.current[item.hazard.id] = 0;
      }
    }
  }, [activeDistance, hazardDistances]);

  return (
    <main className="app" dir={language === 'ar' ? 'rtl' : 'ltr'}>
      <header className="topbar">
        <a className="brand" href="#">
          <span className="brand-icon">D</span>
          <span>
            DODAN<span className="brand-dot">.</span>
          </span>
        </a>

        <div className="topbar-controls">
          <AuthPanel language={language} />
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

        {language === 'ar' ? null : <p>{t.subtitle}</p>}

        <div className="road-decoration" aria-hidden="true">🛣️</div>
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
                  <HazardIcon id={hazard.id} />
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
                  ▶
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

      <section className="gps-section">
        <h2>{t.gpsTitle}</h2>

        <p>
          {t.gpsDescription}
        </p>

        {isGpsTracking && (
          <button type="button" onClick={stopGpsTracking}>
            {t.stopGps}
          </button>
        )}

        {isGpsTracking && gpsPosition && (
          <p>
            {t.latitude}: {gpsPosition.coords.latitude.toFixed(6)}
            <br />
            {t.longitude}: {gpsPosition.coords.longitude.toFixed(6)}
            <br />
            {t.accuracy}: {Math.round(gpsPosition.coords.accuracy)} {t.metres}
          </p>
        )}

        {isGpsTracking && !gpsPosition && <p>{t.waiting}</p>}

        {isGpsTracking &&
          gpsPosition &&
          gpsPosition.coords.accuracy > maximumGpsAccuracy && (
            <p className="gps-error">
              {t.accuracyWarning} {maximumGpsAccuracy} {t.metres}.
            </p>
          )}

        {gpsError && <p className="gps-error">{gpsError}</p>}

        {isGpsTracking && activeDistance !== null && (
          <p>{t.distanceHazard} {Math.round(activeDistance)} {t.metres}</p>
        )}

        {isGpsTracking && activeDistance !== null && (
          <p>
            {isInSecondWarningZone
              ? t.secondZone
              : isInFirstWarningZone
              ? t.firstZone
              : t.noZone}
          </p>
        )}
      </section>

      <section className="gps-section maps-section">
        <h2>{t.routeTitle}</h2>
        <p>{t.routeDescription}</p>
        <label htmlFor="route-destination">{t.destination}</label>
        <input
          id="route-destination"
          className="sound-select"
          type="text"
          value={destinationInput}
          onChange={(event) => setDestinationInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') void calculatePlannedRoute();
          }}
          placeholder={t.destinationPlaceholder}
        />
        <button type="button" onClick={() => void calculatePlannedRoute()} disabled={isCalculatingRoute || !gpsPosition}>
          {isCalculatingRoute ? t.calculating : t.calculateRoute}
        </button>
        {routeStatus && <p role="status">{routeStatus}</p>}
        {plannedRoute && (
          <>
            <p><strong>{t.destination}:</strong> {plannedRoute.destinationName}</p>
            <p><strong>{t.routeDistance}</strong> {(plannedRoute.distance / 1000).toFixed(1)} km · <strong>{t.estimatedTime}</strong> {Math.round(plannedRoute.duration / 60)} {t.min}</p>
            <p><strong>{t.hazardsFound}</strong> {routeHazards.length} {t.testData}</p>
            <button type="button" className="maps-button" onClick={openPlannedRouteInMaps}>{t.openMaps}</button>
            <button type="button" onClick={useDestinationAsTestHazard}>{t.useDestinationAsTestHazard}</button>
            <button type="button" onClick={() => { setPlannedRoute(null); setDestinationTestHazard(null); setRouteStatus(t.routeStopped); lastWarningLevelsRef.current = {}; pendingWarningLevelsRef.current = {}; }}>{t.clearRoute}</button>
          </>
        )}
        <p className="maps-note">{t.routeNote}</p>
      </section>


      {isReportOpen && (
        <section className="reporting-section">
          <div className="reporting-heading">
            <div>
              <span className="eyebrow">DODAN / COMMUNITY</span>
              <h2>{t.reportTitle}</h2>
            </div>
            <button type="button" className="report-close" onClick={() => setIsReportOpen(false)} aria-label={t.cancelReport}>×</button>
          </div>

          <label className="field-label" htmlFor="report-type">{t.reportTypeLabel}</label>
          <select id="report-type" className="sound-select" value={reportType} onChange={(event) => setReportType(event.target.value)}>
            {hazards.map((hazard, index) => (
              <option key={hazard.id} value={hazard.id}>{t.names[index]}</option>
            ))}
          </select>

          <label className="field-label" htmlFor="report-latitude">{t.reportLocation}</label>
          <button type="button" className="location-button" onClick={captureReportLocation}>{t.useCurrentLocation}</button>
          <div className="report-coordinates">
            <input id="report-latitude" className="sound-select" type="number" step="any" value={reportLatitude} onChange={(event) => setReportLatitude(event.target.value)} placeholder={t.latitude} />
            <input aria-label={t.longitude} className="sound-select" type="number" step="any" value={reportLongitude} onChange={(event) => setReportLongitude(event.target.value)} placeholder={t.longitude} />
          </div>

          <label className="field-label" htmlFor="report-description">{t.description}</label>
          <textarea id="report-description" className="report-description" value={reportDescription} onChange={(event) => setReportDescription(event.target.value)} placeholder={t.descriptionPlaceholder} rows={3} />

          {reportStatus && <p className="report-status" role="status">{reportStatus}</p>}
          <div className="report-form-actions">
            <button type="button" className="report-save-button" onClick={saveLocalReport}>{t.submitReport}</button>
            <button type="button" className="report-cancel-button" onClick={() => { setIsReportOpen(false); setReportStatus(''); }}>{t.cancelReport}</button>
          </div>

          <div className="local-reports">
            <h3>{t.savedReports} ({localReports.length})</h3>
            {localReports.length === 0 ? (
              <p>{t.noReports}</p>
            ) : (
              localReports.map((report) => (
                <article className="local-report-card" key={report.id}>
                  <strong>{t.names[hazards.findIndex((item) => item.id === report.type)] || report.type}</strong>
                  <span>{report.latitude.toFixed(6)}, {report.longitude.toFixed(6)}</span>
                  {report.description && <p>{report.description}</p>}
                  <small>{new Date(report.createdAt).toLocaleString(language === 'ar' ? 'ar-TN' : language === 'fr' ? 'fr-TN' : 'en-GB')}</small>
                  <p><strong>{t.verificationCounts}:</strong> {t.confirmExists}: {report.confirmations || 0} · {t.markGone}: {report.notPresentVotes || 0}</p>
                  {report.localVote && <small>{report.localVote === 'exists' ? t.yourVoteExists : t.yourVoteGone}</small>}
                  <div className="report-form-actions">
                    <button type="button" onClick={() => voteOnLocalReport(report.id, 'exists')} disabled={report.localVote === 'exists'}>{t.confirmExists}</button>
                    <button type="button" onClick={() => voteOnLocalReport(report.id, 'gone')} disabled={report.localVote === 'gone'}>{t.markGone}</button>
                  </div>
                  <button type="button" className="local-report-delete" onClick={() => deleteLocalReport(report.id)}>{t.deleteReport}</button>
                </article>
              ))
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
          className="start-button"
          onClick={() => {
            if (!isGpsTracking) startGpsTracking();
            setWarningAudioUnlocked(true);
            lastWarningLevelsRef.current = {};
          }}
        >
          <span>▶</span> {t.start}
        </button>
      </section>

      <footer>
        {t.footer}
        <span>© DODAN 2026</span>
      </footer>
    </main>
  );
}

export default App;
