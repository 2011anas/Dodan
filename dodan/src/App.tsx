import { useEffect, useRef, useState } from 'react';
import './App.css';
import dodanIcon from './assets/dodan.png';
import holeIcon from './assets/hole.png';
import impasseIcon from './assets/impasse.png';
import radarIcon from './assets/radar.png';
import sandIcon from './assets/sand-street.png';
import customIcon from './assets/custom-danger.png';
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
    latitude: 34.7888,
    longitude: 10.746354,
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
    subtitle: 'Your road. Your rules. Your donkey.',
    settings: 'SOUND SETTINGS',
    volume: 'Volume',
    sound: 'Notification sound',
    report: 'REPORT A DANGER',
    start: 'START DRIVING',
    footer: 'Drive safely. Let Dodan do the shouting.',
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
    subtitle: 'Votre route. Vos règles. Votre âne.',
    settings: 'RÉGLAGES SONORES',
    volume: 'Volume',
    sound: 'Son de notification',
    report: 'SIGNALER UN DANGER',
    start: 'COMMENCER',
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
    subtitle: 'طريقك. قواعدك. وحمارك.',
    settings: 'إعدادات الأصوات',
    volume: 'مستوى الصوت',
    sound: 'صوت التنبيه',
    report: 'الإبلاغ عن خطر',
    start: 'ابدأ القيادة',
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
  const icons: Record<string, string> = {
    dodan: dodanIcon,
    hole: holeIcon,
    impasse: impasseIcon,
    radar: radarIcon,
    sand: sandIcon,
    custom: customIcon,
  };

  return (
    <img
      src={icons[id] || customIcon}
      className="hazard-image"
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
  const [language, setLanguage] = useState<Language>('en');

  const [gpsPosition, setGpsPosition] = useState<GeolocationPosition | null>(
    null
  );

  const firstWarningDistance = 100;
  const secondWarningDistance = 50;

  const [hazardDistances, setHazardDistances] = useState<
    Record<string, number>
  >({});

  const [simulatedDistance, setSimulatedDistance] = useState<number | null>(
    null
  );

  const [warningAudioUnlocked, setWarningAudioUnlocked] = useState(false);

  const lastWarningLevelsRef = useRef<Record<string, number>>({});

  const activeDistances = roadHazards.map((hazard) => ({
    hazard,
    distance:
      simulatedDistance !== null
        ? simulatedDistance
        : hazardDistances[hazard.id] ?? null,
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
      alert('Could not save this sound. Please try again.');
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
      alert('Audio recording is not supported in this browser.');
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
        'Could not start recording. Please allow microphone access and try again.'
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
      alert('Could not delete this sound. Please try again.');
    }
  };

  const startGpsTracking = () => {
    if (!navigator.geolocation) {
      setGpsError('This browser does not support GPS location.');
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
            setGpsError('The GPS returned an invalid location. Please try again.');
            return;
          }

          setGpsPosition(position);
          setGpsError('');
        },
        (error) => {
          const messages: Record<number, string> = {
            1: 'Location permission was denied. Allow location access in your browser settings.',
            2: 'Your location is currently unavailable. Check your device location settings and try again.',
            3: 'GPS took too long to respond. Try again somewhere with a clearer view of the sky.',
          };

          setGpsError(
            messages[error.code] || 'GPS could not get your location. Please try again.'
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
      setGpsError('GPS could not be started. Check browser permissions and try again.');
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

  const previewSound = (
    sound: SoundId,
    volume: number,
    repeatCount = 1
  ) => {
    const customSound = Object.values(customSounds)
      .flat()
      .find((item) => item.id === sound);

    const soundIndex = Number(sound.replace('sound', '')) - 1;
    const soundUrl = customSound?.url || soundFiles[soundIndex];

    if (!soundUrl || volume <= 0) return;

    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
      previewAudioRef.current.currentTime = 0;
    }

    const audio = new Audio(soundUrl);
    previewAudioRef.current = audio;
    audio.volume = Math.min(1, volume / 100);

    let playsRemaining = Math.max(1, repeatCount);
    let repeatStarted = false;

    // Start the next beep slightly before the audio file ends. This trims
    // trailing silence from the first play and makes the double alert tighter.
    audio.addEventListener('timeupdate', () => {
      if (
        previewAudioRef.current !== audio ||
        playsRemaining <= 1 ||
        repeatStarted ||
        !Number.isFinite(audio.duration)
      ) {
        return;
      }

      if (audio.duration - audio.currentTime <= 0.15) {
        repeatStarted = true;
        playsRemaining -= 1;
        audio.currentTime = 0;

        void audio.play().catch((error) => {
          if (previewAudioRef.current === audio) {
            previewAudioRef.current = null;
          }

          console.error('Audio playback failed:', error);
        });
      }
    });

    audio.addEventListener('ended', () => {
      if (previewAudioRef.current !== audio) return;

      if (playsRemaining > 1 && !repeatStarted) {
        playsRemaining -= 1;
        audio.currentTime = 0;
        void audio.play().catch((error) => {
          if (previewAudioRef.current === audio) {
            previewAudioRef.current = null;
          }

          console.error('Audio playback failed:', error);
        });
      } else {
        previewAudioRef.current = null;
      }

      repeatStarted = false;
    });

    void audio.play().catch((error) => {
      if (previewAudioRef.current === audio) {
        previewAudioRef.current = null;
      }

      console.error('Audio playback failed:', error);
    });
  };

  const triggerHazardWarning = (hazard: RoadHazard, warningLevel: number) => {
    const previousLevel = lastWarningLevelsRef.current[hazard.id] || 0;

    if (warningLevel <= previousLevel) return;

    const hazardSettings = hazards.find((item) => item.id === hazard.type);

    if (!hazardSettings) return;

    lastWarningLevelsRef.current[hazard.id] = warningLevel;

    previewSound(
      sounds[hazardSettings.id],
      volumes[hazardSettings.id],
      warningLevel === 2 ? 2 : 1
    );
  };

  // Calculate the distance to every road hazard.
  useEffect(() => {
    if (!gpsPosition) {
      setHazardDistances({});
      lastWarningLevelsRef.current = {};
      return;
    }

    const distances: Record<string, number> = {};

    for (const hazard of roadHazards) {
      distances[hazard.id] = calculateDistance(
        gpsPosition.coords.latitude,
        gpsPosition.coords.longitude,
        hazard.latitude,
        hazard.longitude
      );
    }

    setHazardDistances(distances);
  }, [gpsPosition]);

  // Automatic warnings start only after the user enables audio with a button.
  useEffect(() => {
    if (!warningAudioUnlocked) return;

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
        triggerHazardWarning(item.hazard, warningLevel);
        break;
      }
    }
  }, [
    activeDistance,
    simulatedDistance,
    hazardDistances,
    sounds,
    volumes,
    customSounds,
    warningAudioUnlocked,
  ]);

  // Reset each hazard's warning levels after moving beyond 120 metres.
  useEffect(() => {
    for (const item of activeDistances) {
      if (item.distance !== null && item.distance > firstWarningDistance + 20) {
        lastWarningLevelsRef.current[item.hazard.id] = 0;
      }
    }
  }, [activeDistance, simulatedDistance, hazardDistances]);

  return (
    <main className="app" dir={language === 'ar' ? 'rtl' : 'ltr'}>
      <header className="topbar">
        <a className="brand" href="#">
          <span className="brand-icon">D</span>
          <span>
            DODAN<span className="brand-dot">.</span>
          </span>
        </a>

        <select
          className="language"
          value={language}
          onChange={(e) => setLanguage(e.target.value as Language)}
          aria-label="Language"
        >
          <option value="en">EN</option>
          <option value="fr">FR</option>
          <option value="ar">عربي</option>
        </select>
      </header>

      <section className="hero">
        <div className="hero-tag">TUNISIAN ROAD COMPANION</div>

        <h1>
          {language === 'ar' ? (
            <span className="arabic-slogan">{t.subtitle}</span>
          ) : (
            <>
              {language === 'fr' ? (
                <>
                  Votre route.
                  <br />
                  <span>Vos règles. Votre âne.</span>
                </>
              ) : (
                <>
                  Drive smart.
                  <br />
                  <span>Drive with Dodan.</span>
                </>
              )}
            </>
          )}
        </h1>

        {language === 'ar' ? null : <p>{t.subtitle}</p>}

        <div className="donkey-decoration" aria-hidden="true">
          🫏
        </div>
      </section>

      <section className="settings">
        <div className="section-heading">
          <div>
            <span className="eyebrow">01 / PERSONALIZE</span>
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
                      Tone {index + 1}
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
                  aria-label="Preview selected sound"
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
                  Upload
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
                    ? 'Stop recording'
                    : 'Record a sound'}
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
                        Remove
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
        <h2>GPS LOCATION</h2>

        <p>
          This checks your device's live location. The hazard coordinates below
          are still test data, not verified road reports.
        </p>

        <button
          type="button"
          onClick={isGpsTracking ? stopGpsTracking : startGpsTracking}
        >
          {isGpsTracking ? 'Stop GPS tracking' : 'Start GPS tracking'}
        </button>

        {isGpsTracking && gpsPosition && (
          <p>
            Latitude: {gpsPosition.coords.latitude.toFixed(6)}
            <br />
            Longitude: {gpsPosition.coords.longitude.toFixed(6)}
            <br />
            GPS accuracy: about {Math.round(gpsPosition.coords.accuracy)} metres
          </p>
        )}

        {isGpsTracking && !gpsPosition && <p>Waiting for your location...</p>}

        {gpsError && <p className="gps-error">{gpsError}</p>}

        {isGpsTracking && activeDistance !== null && (
          <p>Distance to the test hazard: {Math.round(activeDistance)} metres</p>
        )}

        {isGpsTracking && activeDistance !== null && (
          <p>
            {isInSecondWarningZone
              ? 'Second warning zone: 50 metres!'
              : isInFirstWarningZone
              ? 'First warning zone: 100 metres!'
              : 'No warning zone reached.'}
          </p>
        )}
      </section>

      <section className="gps-section maps-section">
        <h2>GOOGLE MAPS</h2>

        <p>
          Connect your current GPS position to Google Maps and test a route to
          Dodan's temporary test hazard.
        </p>

        {gpsPosition ? (
          <a
            className="maps-button"
            href={`https://www.google.com/maps/dir/?api=1&origin=${gpsPosition.coords.latitude},${gpsPosition.coords.longitude}&destination=${roadHazards[0].latitude},${roadHazards[0].longitude}&travelmode=driving`}
            target="_blank"
            rel="noopener noreferrer"
          >
            Open route in Google Maps
          </a>
        ) : (
          <p className="maps-hint">
            Start GPS tracking above first. Your location will be used only when
            you click the button.
          </p>
        )}

        <p className="maps-note">
          The destination is test data in Sfax, not a verified road hazard.
        </p>
      </section>

      <section className="gps-section">
        <h2>WARNING TEST SIMULATOR</h2>

        <p>
          Enable sound once before testing. Browsers may block automatic audio
          until you interact with the page.
        </p>

        <button
          type="button"
          onClick={() => {
            previewSound(sounds.dodan, volumes.dodan);
            setWarningAudioUnlocked(true);
            lastWarningLevelsRef.current = {};
          }}
        >
          {warningAudioUnlocked ? 'Warning sounds enabled' : 'Enable automatic warning sounds'}
        </button>

        <p>
          {warningAudioUnlocked
            ? 'Automatic warning sounds are enabled. The test hazard uses your Dodan sound setting.'
            : 'Automatic warning sounds are currently disabled.'}
        </p>

        <p>Choose a simulated distance:</p>

        <button type="button" onClick={() => setSimulatedDistance(null)}>
          Use real GPS distance
        </button>

        <button type="button" onClick={() => setSimulatedDistance(150)}>
          150 metres
        </button>

        <button type="button" onClick={() => setSimulatedDistance(75)}>
          75 metres
        </button>

        <button type="button" onClick={() => setSimulatedDistance(25)}>
          25 metres
        </button>

        {simulatedDistance !== null && (
          <p>Simulated distance: {simulatedDistance} metres</p>
        )}
      </section>

      <section className="actions">
        <button
          className="report-button"
          onClick={() => alert('Reporting will be added in Stage 4.')}
        >
          <span>＋</span> {t.report}
        </button>

        <button
          className="start-button"
          onClick={() => alert('Driving mode will be added in Stage 3.')}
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
