import type { Messages } from "@/lib/i18n/en";

/**
 * Bahasa Indonesia message catalogue. Typed as `Messages`, so a missing or
 * extra key fails to compile.
 */
export const id: Messages = {
  common: {
    back: "Kembali",
    continue: "Lanjutkan",
    cancel: "Batal",
    tryAgain: "Coba lagi",
    refresh: "Muat ulang",
    change: "Ubah",
    loading: "Memuat…",
  },

  nav: {
    main: "Utama",
    today: "Hari ini",
    settings: "Pengaturan",
  },

  brand: {
    name: "Nida",
    tagline: "Salat, dengan tenang.",
  },

  countdown: {
    now: "sekarang",
    lessThanMinute: "kurang dari 1 menit",
    hours: (hours) => `${hours} j`,
    minutes: (minutes) => `${minutes} mnt`,
    hoursMinutes: (hours, minutes) => `${hours} j ${minutes} mnt`,
  },

  prayers: {
    fajr: "Subuh",
    sunrise: "Terbit",
    dhuhr: "Dzuhur",
    asr: "Ashar",
    maghrib: "Maghrib",
    isha: "Isya",
  },

  boot: {
    opening: "Membuka Nida…",
    startFailed: "Nida gagal dimulai",
    recoveryTitle: "Pengaturan perlu diperiksa",
    recoveryBody:
      "Berkas pengaturan Nida tidak dapat dibaca—kemungkinan karena diedit manual atau dibuat oleh versi yang lebih baru. Reset hanya menghapus lokasi dan preferensi perhitungan yang tersimpan.",
    whatHappened: "Apa yang terjadi",
    resetting: "Mereset…",
    resetSettingsAndContinue: "Reset pengaturan dan lanjutkan",
    resetFailed: "Pengaturan gagal direset",
  },

  onboarding: {
    welcomeTitle: "Selamat datang di Nida",
    welcomeBody:
      "Jadwal salat dan pengingat untuk desktop Anda. Mulai dalam empat langkah singkat.",
    preferencesTitle: "Atur preferensi",
    preferencesBody:
      "Pilih bahasa dan tema. Keduanya bisa diubah lagi nanti di Pengaturan.",
    stepsLabel: "Langkah penyiapan",
    steps: {
      preferences: "Preferensi",
      location: "Lokasi",
      calculation: "Perhitungan",
      review: "Tinjau",
    },
    locationTitle: "Di mana Anda salat?",
    locationBody:
      "Pilih kota atau masukkan koordinat. Pencarian berjalan luring tanpa internet.",
    useMyLocation: "Gunakan lokasi saya",
    findingNearestCity: "Mencari kota terdekat…",
    locationPrivacy:
      "Memanfaatkan layanan lokasi sistem. Koordinat Anda tidak pernah diunggah oleh Nida.",
    locationFailed: "Lokasi tidak dapat digunakan",
    searchCityTab: "Cari kota",
    coordinatesTab: "Koordinat",
    customLocation: (latitude, longitude) =>
      `Lokasi khusus (${latitude}, ${longitude})`,
    calculationTitle: "Bagaimana perhitungannya?",
    calculationBody:
      "Bawaan Nida memakai metode Muslim World League dan Ashar Shafi'i. Sesuaikan jika komunitas Anda menggunakan aturan lain.",
    reviewTitle: "Tinjau pengaturan Anda",
    reviewBody:
      "Nida akan menghitung waktu salat secara lokal di perangkat ini dengan konfigurasi berikut. Anda dapat mengubahnya kapan saja di Pengaturan.",
    chooseLocationFirst: "Pilih lokasi terlebih dahulu sebelum melanjutkan.",
    locationSection: "Lokasi",
    calculationSection: "Perhitungan",
    place: "Tempat",
    coordinates: "Koordinat",
    timezone: "Zona waktu",
    method: "Metode",
    asr: "Ashar",
    highLatitude: "Lintang tinggi",
    polarDayNight: "Siang/malam kutub",
    customAngles: "Sudut khusus",
    customAnglesValue: (fajr, isha) => `Subuh ${fajr}°, Isya ${isha}°`,
    rounding: "Pembulatan",
    adjustments: "Penyesuaian",
    privateTitle: "Privat secara bawaan",
    privateBody:
      "Tanpa akun, analitik, atau unggahan lokasi. Kota dan preferensi perhitungan tersimpan langsung di berkas lokal perangkat Anda.",
    saving: "Menyimpan…",
    start: "Mulai Nida",
    enableAdhanTitle: "Nyalakan audio azan?",
    enableAdhanDescription:
      "Pengaturan ini bisa diubah kapan saja di Pengaturan.",
    enableAdhanAction: "Nyalakan azan",
    enableAdhanFailed: "Tidak dapat menyalakan azan",
    setupFailed: "Penyiapan gagal disimpan",
    launchAtLoginOff: "Jalankan saat login nonaktif",
    launchAtLoginOffBody:
      "Nida belum dapat menambahkan diri ke aplikasi startup. Anda dapat mengaktifkannya nanti di Pengaturan.",
  },

  cities: {
    searchLabel: "Cari kota",
    searchPlaceholder: "Kota, kabupaten, atau negara",
    searchFailed: "Pencarian kota gagal",
    empty:
      "Tidak ada kota yang cocok. Coba ejaan lain atau masukkan koordinat manual.",
    capital: "Ibu kota",
    help: "Pencarian berjalan luring, mencakup ibu kota, kota besar dunia, dan sebagian kota kecil.",
    exclusion:
      "Kota-kota di wilayah pendudukan Israel tidak disertakan. Anda tetap dapat memasukkan koordinat secara manual.",
    results: "Hasil",
    searching: "Mencari…",
    loading: "Memuat data kota…",
    matchCount: (total) => `${total} hasil`,
    nearestTitle: (city) => `Kota terdekat: ${city}`,
    distance: (distance) => `${distance} dari titik terdeteksi`,
    accuracy: (accuracy) => ` · akurasi sistem ${accuracy}`,
    lessThanKm: "Kurang dari 1 km",
    coarse:
      "Lokasi dari sistem terdeteksi kasar. Pastikan kota ini sudah sesuai sebelum digunakan.",
    useThisCity: "Pakai kota ini",
    searchInstead: "Cari manual",
  },

  manualLocation: {
    latitude: "Lintang",
    longitude: "Bujur",
    timezone: "Zona waktu",
    latitudeHint: "Antara -90 dan 90.",
    longitudeHint: "Antara -180 dan 180.",
    timezoneHint:
      "Nama zona waktu IANA untuk koordinat ini. Terisi otomatis dari sistem.",
    submit: "Pakai koordinat ini",
    errors: {
      required: (field) => `${field} wajib diisi.`,
      mustBeNumber: (field) => `${field} harus berupa angka.`,
      range: (field, limit) =>
        `${field} harus berada di antara -${limit} dan ${limit}.`,
      timezone: "Pilih zona waktu untuk lokasi ini.",
    },
    couldNotLoadTimezones: "Zona waktu gagal dimuat",
    timezonesLoading: "Memuat zona waktu…",
    timezonesSearch: "Cari zona waktu",
    timezonesEmpty: "Zona waktu tidak ditemukan.",
  },

  calculation: {
    methodLabel: "Metode perhitungan",
    asrLabel: "Perhitungan Ashar",
    highLatitudeLabel: "Aturan lintang tinggi",
    advancedSummary: "Perhitungan lanjutan",
    advancedBody:
      "Estimasi kutub, pembulatan, dan penyesuaian per waktu salat. Biarkan bawaan kecuali komunitas Anda memiliki panduan khusus.",
    polarLabel: "Estimasi siang/malam kutub",
    roundingLabel: "Pembulatan",
    adjustmentsLabel: "Penyesuaian per waktu salat",
    adjustmentsBody:
      "Majukan atau mundurkan waktu salat hingga 60 menit. Nilai positif memundurkan; nilai negatif memajukan.",
    minutesLabel: (prayer) => `${prayer} (menit)`,
    angleLabel: (prayer) => `Sudut ${prayer}`,
    angleHelp: "Masukkan sudut senja Subuh dan Isya antara 0 dan 30 derajat.",
    none: "Tidak ada",
    adjustmentEntry: (prayer, value) =>
      `${prayer} ${value > 0 ? "+" : ""}${value} menit`,
    methods: {
      muslimWorldLeague: {
        label: "Muslim World League",
        description: "Bawaan Nida dan banyak digunakan secara global.",
      },
      egyptian: {
        label: "Otoritas Umum Mesir",
        description: "Umum digunakan di Mesir dan sebagian wilayah Afrika.",
      },
      karachi: {
        label: "Universitas Ilmu Islam, Karachi",
        description: "Umum digunakan di Pakistan dan Asia Selatan.",
      },
      ummAlQura: {
        label: "Umm al-Qura, Makkah",
        description: "Metode resmi yang digunakan di Arab Saudi.",
      },
      dubai: {
        label: "Dubai",
        description: "Metode yang digunakan di Uni Emirat Arab.",
      },
      moonsightingCommittee: {
        label: "Komite Moonsighting",
        description: "Metode dengan penyesuaian musiman.",
      },
      northAmerica: {
        label: "ISNA (Amerika Utara)",
        description: "Umum digunakan di Amerika Serikat dan Kanada.",
      },
      kuwait: {
        label: "Kuwait",
        description: "Metode yang digunakan di Kuwait.",
      },
      qatar: {
        label: "Qatar",
        description: "Metode yang digunakan di Qatar.",
      },
      singapore: {
        label: "Singapura",
        description: "Metode yang digunakan di Singapura.",
      },
      tehran: {
        label: "Teheran",
        description: "Umum digunakan di Iran.",
      },
      turkey: {
        label: "Turki (Diyanet)",
        description: "Metode resmi Diyanet di Turki.",
      },
      france: {
        label: "Prancis (UOIF)",
        description: "Umum digunakan komunitas Muslim di Prancis.",
      },
      algeria: {
        label: "Aljazair",
        description: "Metode yang digunakan di Aljazair.",
      },
      kemenag: {
        label: "Kemenag RI",
        description:
          "Kementerian Agama RI: Subuh 20°, Isya 18°, dengan pengaman 2 menit.",
      },
      other: {
        label: "Sudut khusus",
        description: "Atur sudut senja Subuh dan Isya secara mandiri.",
      },
    },
    madhab: {
      shafi: {
        label: "Shafi'i",
        description: "Perhitungan Ashar standar yang diikuti mayoritas mazhab.",
      },
      hanafi: {
        label: "Hanafi",
        description: "Waktu Ashar masuk lebih lambat.",
      },
    },
    polar: {
      nearestLatitude: {
        label: "Lintang terdekat",
        description:
          "Memperkirakan waktu dari lintang terdekat yang memiliki siklus siang-malam normal.",
      },
      reference45: {
        label: "Lintang acuan 45°",
        description:
          "Memperkirakan waktu menggunakan lintang tetap 45° di belahan bumi yang sama.",
      },
    },
    highLatitude: {
      recommended: {
        label: "Direkomendasikan",
        description:
          "Menyesuaikan aturan berdasarkan lintang. Paling sesuai untuk kebanyakan pengguna.",
      },
      middleOfTheNight: {
        label: "Pertengahan malam",
        description: "Membagi rentang malam antara terbenam dan terbit.",
      },
      seventhOfTheNight: {
        label: "Sepertujuh malam",
        description: "Menggunakan sepertujuh awal dan akhir malam.",
      },
      twilightAngle: {
        label: "Sudut senja",
        description:
          "Mempertahankan sudut Subuh dan Isya metode bila memungkinkan.",
      },
      localRelativeEstimation: {
        label: "Estimasi lokal relatif",
        description: "Memperkirakan berdasarkan hari normal terdekat.",
      },
    },
    rounding: {
      default: {
        label: "Bawaan metode",
        description:
          "Mengikuti aturan pembulatan bawaan dari metode yang dipilih.",
      },
      nearest: {
        label: "Menit terdekat",
        description: "Membulatkan setiap waktu ke menit terdekat.",
      },
      up: {
        label: "Bulatkan ke atas",
        description: "Membulatkan setiap waktu ke menit berikutnya.",
      },
      none: {
        label: "Tanpa pembulatan",
        description: "Mempertahankan detik hasil perhitungan tanpa dibulatkan.",
      },
    },
  },

  today: {
    nextPrayer: "Waktu salat berikutnya",
    prayerStatus: "Status salat",
    scheduleTitle: "Waktu salat hari ini",
    scheduleBody: "Dihitung untuk lokasi dan zona waktu tersimpan Anda.",
    tomorrow: "Besok",
    allComplete: "Seluruh waktu salat hari ini telah berlalu.",
    loadingTomorrow: "Memuat Subuh besok…",
    tomorrowFailed: (message) => `Subuh besok gagal dimuat. ${message}`,
    inCountdown: (value) => `dalam ${value}`,
    notAPrayer: "Bukan waktu salat",
    next: "Berikutnya",
    estimated: "Diperkirakan",
    adjusted: "Disesuaikan",
    progressLabel: (from, to) => `Rentang waktu dari ${from} ke ${to}`,
    noTimesTitle: "Tidak ada jadwal untuk hari ini",
    noTimesBody:
      "Mesin perhitungan mengembalikan jadwal kosong. Coba lokasi atau metode lain.",
    calculationNoteTitle: "Catatan perhitungan",
    noteEstimated:
      "Sebagian waktu diperkirakan karena matahari tidak mencapai sudut yang dibutuhkan pada lintang dan tanggal ini.",
    noteReferenceLatitude: (reference, reason, requested) =>
      `Waktu dihitung pada lintang acuan ${reference}° menggunakan ${reason}, alih-alih ${requested}° yang diminta.`,
    noteReasons: {
      polarEstimation: "estimasi kutub",
      nearestLatitude: "lintang terdekat dengan hari normal",
      moonsightingSummerAnchor: "acuan musim panas Komite Moonsighting",
      other: "substitusi lintang",
    },
    changeCalculation: "Ubah perhitungan",
    refreshFailed: "Jadwal salat gagal dimuat ulang",
    couldNotStopAdhan: "Azan gagal dihentikan",
    adhanOn: "Azan aktif",
    adhanOff: "Azan nonaktif",
    stopAdhan: "Hentikan azan",
    remindersOff: "Pengingat nonaktif",
    remindersAtPrayer: "Pengingat aktif saat masuk waktu salat",
    remindersBefore: (minutes) =>
      `Pengingat aktif · ${minutes} menit sebelumnya`,
    errorTitle: "Waktu salat gagal dihitung",
    skeletonLabel: "Menghitung waktu salat hari ini",
    skeletonBusy: "Menghitung waktu salat hari ini…",
  },

  qibla: {
    title: "Kiblat",
    description: "Arah menuju Ka'bah dari lokasi tersimpan Anda.",
    loading: "Menghitung arah kiblat…",
    error: "Arah kiblat gagal dihitung",
    cardinals: {
      n: "U",
      ne: "TL",
      e: "T",
      se: "TG",
      s: "S",
      sw: "BD",
      w: "B",
      nw: "BL",
    },
    degreesFromNorth: (degrees) => `Kiblat ${degrees}° dari utara sebenarnya`,
    fromTrueNorth: (cardinal) => `${cardinal} · dari utara sebenarnya`,
    compassHint:
      "Gunakan kompas untuk menyesuaikan arah. Angka ini bukan orientasi perangkat secara langsung.",
  },

  settings: {
    title: "Pengaturan",
    intro: "Perubahan tersimpan otomatis dan tetap berada di perangkat ini.",
    sections: {
      location: "Lokasi",
      calculation: "Waktu salat",
      reminders: "Pengingat",
      adhan: "Azan",
      app: "Aplikasi",
      logs: "Log",
      about: "Tentang",
    },
    location: {
      title: "Lokasi",
      description:
        "Jadwal salat dihitung berdasarkan tempat dan zona waktu ini.",
      change: "Ubah lokasi",
    },
    prayerTimes: {
      title: "Waktu salat",
      description:
        "Atur metode perhitungan dan opsi yang memengaruhi setiap waktu salat.",
    },
    reminders: {
      title: "Pengingat",
      description:
        "Notifikasi lokal saat waktu salat tiba. Tetap aktif selama Nida berjalan di baki sistem.",
      enabled: "Notifikasi salat",
      enabledBody: "Tampilkan notifikasi saat setiap waktu salat masuk.",
      preReminder: "Pengingat awal",
      preReminderOn: "Kirim juga pengingat sebelum waktu salat tiba.",
      preReminderOff: "Aktifkan notifikasi salat terlebih dahulu.",
      leadTime: "Jeda pengingat sebelum salat",
      minutes: (minutes) => `${minutes} menit`,
      leadTimeOff: "Aktifkan pengingat awal untuk memilih jeda waktu.",
      leadTimeBody:
        "Nida mengingatkan beberapa menit sebelum setiap waktu salat.",
      endReminder: "Pengingat akhir waktu",
      endReminderOn:
        "Kirim juga pengingat sebelum waktu salat saat ini berakhir.",
      endReminderOff: "Aktifkan notifikasi salat terlebih dahulu.",
      endLeadTime: "Jeda pengingat sebelum waktu berakhir",
      endLeadTimeOff:
        "Aktifkan pengingat akhir waktu untuk memilih jeda waktu.",
      endLeadTimeBody:
        "Nida mengingatkan beberapa menit sebelum waktu salat berikutnya masuk.",
    },
    adhan: {
      title: "Azan",
      description:
        "Putar audio azan lokal saat waktu salat. Pengaturannya terpisah dari notifikasi.",
      enabled: "Putar azan",
      enabledBody:
        "Nonaktif secara bawaan. Mematikan opsi ini akan menghentikan pemutaran terjadwal.",
      fadeIn: "Fade-in",
      fadeInBody:
        "Volume naik dari senyap pada beberapa detik pertama rekaman, termasuk pratinjau.",
      fadeInOff: "Aktifkan azan terlebih dahulu.",
      pauseMedia: "Jeda media lain",
      pauseMediaBody:
        "Jeda musik dan video saat azan terjadwal diputar, lalu lanjutkan setelahnya.",
      pauseMediaOff: "Aktifkan azan terlebih dahulu.",
      sound: "Suara azan",
      soundBundled:
        "Rekaman bawaan. Pilih file OGG, MP3, atau WAV untuk memakai rekaman Anda sendiri.",
      soundCustom:
        "Rekaman khusus. Nida menyalin file ini dan menyimpannya di perangkat ini.",
      soundStored: "Disimpan di perangkat ini",
      soundOff: "Aktifkan azan terlebih dahulu.",
      chooseSound: "Pilih file",
      useBundled: "Pakai bawaan",
      soundPickFailed: "Audio azan gagal diimpor",
      soundRemoveFailed: "Azan bawaan gagal dipulihkan",
      muteTitle: "Bisukan azan untuk",
      muteBody: "Bisukan waktu salat tertentu tanpa menonaktifkan fitur azan.",
      volume: "Volume",
      previewBody:
        "Pratinjau hanya diputar saat diminta. Menu baki sistem Nida dapat menghentikan audio saat aplikasi berada di latar belakang.",
      preview: "Pratinjau azan",
      stop: "Hentikan audio",
      playing: "Sedang diputar",
      previewFailed: "Pratinjau azan gagal diputar",
      stopFailed: "Azan gagal dihentikan",
    },
    app: {
      title: "Aplikasi",
      description:
        "Tampilan, perilaku saat login, dan aksi ketika jendela ditutup.",
      theme: "Tema",
      themeBody: "Ikuti tema sistem atau tentukan sendiri.",
      themes: {
        light: "Terang",
        dark: "Gelap",
        system: "Sistem",
      },
      launchAtLogin: "Jalankan saat login",
      launchAtLoginChecking: "Memeriksa konfigurasi startup sistem…",
      launchAtLoginBody:
        "Menjaga pengingat salat tetap berjalan setelah Anda masuk ke sistem.",
      startHidden: "Mulai tersembunyi di baki sistem",
      startHiddenBody:
        "Sembunyikan jendela utama saat Nida berjalan otomatis saat login.",
      closeBehavior: "Saat jendela ditutup",
      closeBehaviorMinimize: "Perkecil ke baki sistem",
      closeBehaviorQuit: "Keluar dari aplikasi",
      closeBehaviorMinimizeBody:
        "Pengingat dan azan tetap aktif di baki sistem.",
      closeBehaviorQuitBody:
        "Pengingat dan azan berhenti saat aplikasi keluar.",
      language: "Bahasa",
      languageBody:
        "Antarmuka, pengingat, menu baki sistem, dan catatan perhitungan akan memakai bahasa ini.",
      languages: {
        en: "English",
        id: "Bahasa Indonesia",
      },
    },
    about: {
      title: "Tentang",
      description: "Jadwal salat dan pengingat untuk desktop Anda.",
      version: "Versi aplikasi",
      privateTitle: "Privat secara bawaan",
      privateBody:
        "Nida menghitung waktu salat secara lokal di perangkat ini dan menyimpan preferensi Anda di berkas lokal. Tanpa akun, analitik, telemetri, maupun unggahan lokasi.",
      licenseTitle: "Nida menggunakan PolyForm Noncommercial License 1.0.0",
      licenseBody:
        "Pemberitahuan wajib: Hak cipta 2026 kontributor Nida. Nida boleh digunakan, diubah, dan dibagikan untuk keperluan nonkomersial. Penggunaan komersial memerlukan lisensi terpisah.",
      creditsTitle: "Kredit dan lisensi",
      creditsBody:
        "Perangkat lunak pihak ketiga dan data yang disertakan dalam Nida.",
      creditsLink: "Lihat kredit",
      improveTitle: "Bantu kembangkan Nida",
      improveBody:
        "Laporan bug menyertakan informasi diagnostik setelah Anda menyetujuinya. Koordinat, label, dan zona waktu disamarkan sebelum draf GitHub dibuka.",
      requestFeature: "Ajukan fitur",
      resetTitle: "Reset Nida",
      resetBody:
        "Menghapus pengaturan tersimpan dan mengulang proses penyiapan.",
      reset: "Reset Nida",
      resetDialogTitle: "Reset Nida?",
      resetDialogBody:
        "Tindakan ini akan menghapus lokasi, perhitungan, notifikasi, azan, dan preferensi baki sistem yang tersimpan, lalu mengembalikan Anda ke penyiapan awal. Opsi jalankan saat login akan kembali aktif setelah penyiapan selesai. Log lokal tetap tersimpan hingga Anda menghapusnya di Pengaturan → Log.",
      resetAction: "Reset",
    },
    logs: {
      title: "Log aplikasi",
      description:
        "Seluruh level log—termasuk debug—disimpan secara lokal. Koordinat, label, dan zona waktu hanya disamarkan otomatis saat draf issue GitHub dibuat; periksa kembali sebelum mengirim.",
      searchLabel: "Cari log",
      searchPlaceholder: "Cari log…",
      filterLabel: "Saring level log",
      allLevels: "Semua level",
      levels: {
        error: "Galat",
        warn: "Peringatan",
        info: "Info",
        debug: "Debug",
      },
      clear: "Hapus",
      clearDialogTitle: "Hapus log aplikasi?",
      clearDialogBody:
        "Tindakan ini akan menghapus seluruh riwayat log lokal dari perangkat ini secara permanen.",
      clearAction: "Hapus log",
      showing: (shown, total) => `Menampilkan ${shown} dari ${total} entri`,
      scrollNewest: "Gulir ke log terbaru",
      loadingLabel: "Memuat log…",
      entriesLabel: "Entri log aplikasi",
      noLogs: "Belum ada log",
      noMatching: "Tidak ada log yang cocok",
      noLogsBody: "Peristiwa dan galat aplikasi akan tercatat di sini.",
      noMatchingBody: "Coba gunakan kata kunci atau filter level lain.",
      details: "Detail",
      noDetails: "Tanpa detail",
      loadFailed: "Log gagal dimuat",
      clearFailed: "Log gagal dihapus",
      report: "Laporkan Bug",
      reportDialogTitle: "Sertakan diagnostik pada draf GitHub?",
      reportDialogBody:
        "Entri log terbaru yang muat akan disertakan ke draf issue. Koordinat, label, zona waktu, dan kolom lokasi lainnya disamarkan otomatis—entri lama mungkin terpotong. Periksa kembali isi log sebelum mengirim.",
      reportAction: "Buat Issue",
      reportFailed: "Draf issue gagal dibuka",
      featureFailed: "Halaman permintaan fitur gagal dibuka",
    },
    savedFields: {
      language: (label) => `Bahasa diubah menjadi ${label}`,
      location: (label) => `Lokasi diubah menjadi ${label}`,
      method: (label) => `Metode perhitungan diubah menjadi ${label}`,
      madhab: (label) => `Perhitungan Ashar diubah menjadi ${label}`,
      highLatitude: (label) => `Aturan lintang tinggi diubah menjadi ${label}`,
      polar: (label) => `Estimasi siang/malam kutub diubah menjadi ${label}`,
      rounding: (label) => `Pembulatan diubah menjadi ${label}`,
      customAngles: (fajr, isha) =>
        `Sudut khusus diubah menjadi Subuh ${fajr}°, Isya ${isha}°`,
      customAnglesOff: "Sudut khusus dinonaktifkan",
      adjustment: (prayer, minutes) =>
        `Penyesuaian ${prayer} diubah menjadi ${minutes > 0 ? "+" : ""}${minutes} menit`,
      toggle: (label, enabled) =>
        `${label} ${enabled ? "diaktifkan" : "dinonaktifkan"}`,
      preReminderMinutes: (minutes) =>
        `Jeda pengingat diubah menjadi ${minutes} menit sebelum salat`,
      endReminderMinutes: (minutes) =>
        `Jeda pengingat akhir waktu diubah menjadi ${minutes} menit sebelum waktu berakhir`,
      volume: (volume) => `Volume azan diubah menjadi ${volume}%`,
      sound: (custom: boolean): string =>
        custom
          ? "Suara azan diubah ke rekaman khusus"
          : "Suara azan bawaan dipulihkan",
      mute: (prayer, muted) =>
        `Bisukan azan ${prayer} ${muted ? "diaktifkan" : "dinonaktifkan"}`,
      mutedChanged: "Daftar waktu salat yang dibisukan diperbarui",
      closeBehavior: (label) =>
        `Aksi saat jendela ditutup diubah menjadi ${label}`,
    },
    save: {
      incompleteAngles:
        "Perhitungan belum disimpan. Masukkan sudut Subuh dan Isya antara 0 dan 30 derajat.",
      calculationNotSaved: "Perhitungan tidak disimpan",
      saving: "Menyimpan pengaturan…",
      saved: "Pengaturan tersimpan",
      saveFailed: "Pengaturan gagal disimpan",
      launchTurningOn: "Mengaktifkan jalankan saat login…",
      launchTurningOff: "Menonaktifkan jalankan saat login…",
      launchEnabled: "Jalankan saat login aktif",
      launchDisabled: "Jalankan saat login nonaktif",
      launchNotChanged: "Status jalankan saat login tidak berubah",
      launchChangeFailed: "Gagal mengubah status jalankan saat login",
      systemDidNotAccept: "Sistem operasi tidak menerima perubahan ini.",
      resetFailed: "Nida gagal direset",
      checkLaunchFailed: "Gagal memeriksa status jalankan saat login",
    },
  },

  credits: {
    backToAbout: "Kembali ke Tentang",
    title: "Kredit",
    body: "Perangkat lunak pihak ketiga dan data yang disertakan dalam Nida. Masing-masing komponen tetap berada di bawah lisensinya sendiri dan tidak digantikan oleh lisensi Nida.",
    frontend: "Frontend dan UI",
    backend: "Backend Rust",
    bundledTitle: "Data, audio, dan ikon bawaan",
    licenseLabel: "Lisensi",
    sourceLabel: "Sumber",
    geonamesBody:
      "Memuat data GeoNames dari cities15000, admin1CodesASCII, dan countryInfo. Subset ini disaring khusus untuk Nida dan diunduh pada 2026-12-06.",
    adhanBody:
      "Rekaman oleh Adam-synagda untuk pemutaran azan lokal di desktop.",
    kaabaBody:
      "Ikon garis dari Emoji One (Monotone) yang digunakan pada kompas kiblat.",
    kaabaAuthor: "Pembuat: Emoji One",
    kaabaLicenseText: "Lisensi: creativecommons.org/licenses/by/4.0/",
  },

  errors: {
    generic: "Terjadi kesalahan. Silakan coba lagi.",
  },
};
