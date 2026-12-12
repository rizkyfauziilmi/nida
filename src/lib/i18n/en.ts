/**
 * English message catalogue.
 *
 * Every user-facing string in the interface lives here. `Messages` is derived
 * from this object, so a translation that misses a key fails to compile.
 * Strings with variables are functions; there is no runtime placeholder parser.
 */
export const en = {
  common: {
    back: "Back",
    continue: "Continue",
    cancel: "Cancel",
    tryAgain: "Try again",
    refresh: "Refresh",
    change: "Change",
    loading: "Loading…",
  },

  nav: {
    main: "Main",
    today: "Today",
    settings: "Settings",
  },

  brand: {
    name: "Nida",
    tagline: "Prayer, quietly.",
  },

  countdown: {
    now: "now",
    lessThanMinute: "less than a minute",
    hours: (hours: number) => `${hours}h`,
    minutes: (minutes: number) => `${minutes}m`,
    hoursMinutes: (hours: number, minutes: number) => `${hours}h ${minutes}m`,
  },

  prayers: {
    fajr: "Fajr",
    sunrise: "Sunrise",
    dhuhr: "Dhuhr",
    asr: "Asr",
    maghrib: "Maghrib",
    isha: "Isha",
  },

  boot: {
    opening: "Opening Nida…",
    startFailed: "Nida could not start",
    recoveryTitle: "Settings need attention",
    recoveryBody:
      "Nida found a settings file it cannot read, probably because it was edited by hand or written by a newer version. Resetting removes only your saved location and calculation choices.",
    whatHappened: "What happened",
    resetting: "Resetting…",
    resetSettingsAndContinue: "Reset settings and continue",
    resetFailed: "Settings could not be reset",
  },

  onboarding: {
    welcomeTitle: "Welcome to Nida",
    welcomeBody:
      "Prayer times and reminders, made for your desktop. Four short steps to get started.",
    preferencesTitle: "Choose your preferences",
    preferencesBody:
      "Set your language and theme. You can change both later in Settings.",
    stepsLabel: "Setup steps",
    steps: {
      preferences: "Preferences",
      location: "Location",
      calculation: "Calculation",
      review: "Review",
    },
    locationTitle: "Where do you pray?",
    locationBody: "Choose a city or enter coordinates. Search works offline.",
    useMyLocation: "Use my location",
    findingNearestCity: "Finding nearest city…",
    locationPrivacy:
      "Uses your system location service. Nida does not upload your coordinates.",
    locationFailed: "Could not use your location",
    searchCityTab: "Search city",
    coordinatesTab: "Coordinates",
    customLocation: (latitude: string, longitude: string) =>
      `Custom location (${latitude}, ${longitude})`,
    calculationTitle: "How should we calculate?",
    calculationBody:
      "Nida uses the Muslim World League method and the Shafi'i Asr by default. Change them if your community follows something else.",
    reviewTitle: "Review your setup",
    reviewBody:
      "Nida will calculate prayer times on this device with these choices. You can change them later in Settings.",
    chooseLocationFirst: "Choose a location before continuing.",
    locationSection: "Location",
    calculationSection: "Calculation",
    place: "Place",
    coordinates: "Coordinates",
    timezone: "Timezone",
    method: "Method",
    asr: "Asr",
    highLatitude: "High latitude",
    polarDayNight: "Polar day/night",
    customAngles: "Custom angles",
    customAnglesValue: (fajr: number, isha: number) =>
      `Fajr ${fajr}°, Isha ${isha}°`,
    rounding: "Rounding",
    adjustments: "Adjustments",
    privateTitle: "Private by default",
    privateBody:
      "No account, analytics, or location uploads. Your city and calculation choices stay in a local settings file.",
    saving: "Saving…",
    start: "Start Nida",
    enableAdhanTitle: "Turn on Adhan audio?",
    enableAdhanDescription: "You can change this anytime in Settings.",
    enableAdhanAction: "Turn on Adhan",
    enableAdhanFailed: "Could not turn on Adhan",
    setupFailed: "Setup could not be saved",
    launchAtLoginOff: "Launch at login is off",
    launchAtLoginOffBody:
      "Nida could not add itself to your startup apps. You can turn it on later in Settings.",
  },

  cities: {
    searchLabel: "Search city",
    searchPlaceholder: "City, town, or country",
    searchFailed: "City search failed",
    empty:
      "No city matches that search. Try another spelling or enter coordinates instead.",
    capital: "Capital",
    help: "Search is offline. It covers capitals, major world cities, and a selection of smaller towns.",
    exclusion:
      "Cities in Israel are not listed as a stand against occupation. You can still enter coordinates manually.",
    results: "Results",
    searching: "Searching…",
    loading: "Loading cities…",
    matchCount: (total: number) =>
      `${total} ${total === 1 ? "match" : "matches"}`,
    nearestTitle: (city: string) => `Nearest city: ${city}`,
    distance: (distance: string) => `${distance} from the detected point`,
    accuracy: (accuracy: string) => ` · system accuracy ${accuracy}`,
    lessThanKm: "Less than 1 km",
    coarse:
      "Your system location looks coarse, so check the city before using it.",
    useThisCity: "Use this city",
    searchInstead: "Search instead",
  },

  manualLocation: {
    latitude: "Latitude",
    longitude: "Longitude",
    timezone: "Timezone",
    latitudeHint: "Between -90 and 90.",
    longitudeHint: "Between -180 and 180.",
    timezoneHint:
      "IANA timezone for these coordinates. It is prefilled from this computer.",
    submit: "Use these coordinates",
    errors: {
      required: (field: string) => `${field} is required.`,
      mustBeNumber: (field: string) => `${field} must be a number.`,
      range: (field: string, limit: number) =>
        `${field} must be between -${limit} and ${limit}.`,
      timezone: "Choose a timezone for this location.",
    },
    couldNotLoadTimezones: "Could not load timezones",
    timezonesLoading: "Loading timezones…",
    timezonesSearch: "Search timezones",
    timezonesEmpty: "No timezone found.",
  },

  calculation: {
    methodLabel: "Calculation method",
    asrLabel: "Asr calculation",
    highLatitudeLabel: "High latitude rule",
    advancedSummary: "Advanced calculation",
    advancedBody:
      "Polar estimation, rounding, and per-prayer adjustments. Leave these alone unless your community has specific guidance.",
    polarLabel: "Polar day/night estimation",
    roundingLabel: "Rounding",
    adjustmentsLabel: "Per-prayer adjustments",
    adjustmentsBody:
      "Move a prayer time earlier or later by up to 60 minutes. Positive values move it later; negative values move it earlier.",
    minutesLabel: (prayer: string) => `${prayer} (min)`,
    angleLabel: (prayer: string) => `${prayer} angle`,
    angleHelp:
      "Enter both Fajr and Isha twilight angles between 0 and 30 degrees.",
    none: "None",
    adjustmentEntry: (prayer: string, value: number) =>
      `${prayer} ${value > 0 ? "+" : ""}${value} min`,
    methods: {
      muslimWorldLeague: {
        label: "Muslim World League",
        description: "Nida's default and a common choice worldwide.",
      },
      egyptian: {
        label: "Egyptian General Authority",
        description: "Widely used in Egypt and parts of Africa.",
      },
      karachi: {
        label: "University of Islamic Sciences, Karachi",
        description: "Common in Pakistan and South Asia.",
      },
      ummAlQura: {
        label: "Umm al-Qura, Makkah",
        description: "The official method in Saudi Arabia.",
      },
      dubai: {
        label: "Dubai",
        description: "The method used in the United Arab Emirates.",
      },
      moonsightingCommittee: {
        label: "Moonsighting Committee",
        description: "A seasonally adjusted method.",
      },
      northAmerica: {
        label: "ISNA (North America)",
        description: "Common in the United States and Canada.",
      },
      kuwait: {
        label: "Kuwait",
        description: "The method used in Kuwait.",
      },
      qatar: {
        label: "Qatar",
        description: "The method used in Qatar.",
      },
      singapore: {
        label: "Singapore",
        description: "The method used in Singapore.",
      },
      tehran: {
        label: "Tehran",
        description: "Common in Iran.",
      },
      turkey: {
        label: "Turkey (Diyanet)",
        description: "The method used by the Turkish Diyanet.",
      },
      france: {
        label: "France (UOIF)",
        description: "Common among French Muslim communities.",
      },
      algeria: {
        label: "Algeria",
        description: "The method used in Algeria.",
      },
      kemenag: {
        label: "Kemenag RI",
        description:
          "Indonesia's Ministry of Religious Affairs: 20° Fajr, 18° Isha, and a two-minute safety margin.",
      },
      other: {
        label: "Custom angles",
        description: "Set custom Fajr and Isha twilight angles.",
      },
    },
    madhab: {
      shafi: {
        label: "Shafi'i",
        description: "The standard Asr calculation, used by most schools.",
      },
      hanafi: {
        label: "Hanafi",
        description: "A later Asr time.",
      },
    },
    polar: {
      nearestLatitude: {
        label: "Nearest latitude",
        description:
          "Estimate times using the nearest latitude with a normal day.",
      },
      reference45: {
        label: "45° reference latitude",
        description:
          "Estimate times using a fixed 45° latitude in the same hemisphere.",
      },
    },
    highLatitude: {
      recommended: {
        label: "Recommended",
        description: "Picks a rule from the latitude. Best for most people.",
      },
      middleOfTheNight: {
        label: "Middle of the night",
        description: "Splits the night between sunset and dawn.",
      },
      seventhOfTheNight: {
        label: "One seventh of the night",
        description: "Uses the first and last seventh of the night.",
      },
      twilightAngle: {
        label: "Twilight angle",
        description: "Keeps the method's Fajr and Isha angles when possible.",
      },
      localRelativeEstimation: {
        label: "Local relative estimation",
        description: "Estimates from the nearest normal day.",
      },
    },
    rounding: {
      default: {
        label: "Method default",
        description:
          "Use the rounding behavior of the selected calculation method.",
      },
      nearest: {
        label: "Nearest minute",
        description: "Round each calculated time to the nearest minute.",
      },
      up: {
        label: "Round up",
        description: "Round each calculated time up to the next minute.",
      },
      none: {
        label: "No rounding",
        description: "Keep the calculated seconds without rounding.",
      },
    },
  },

  today: {
    nextPrayer: "Next prayer",
    prayerStatus: "Prayer status",
    scheduleTitle: "Today's prayers",
    scheduleBody: "Calculated for your saved location and timezone.",
    tomorrow: "Tomorrow",
    allComplete: "All prayers for today are complete.",
    loadingTomorrow: "Loading tomorrow's Fajr…",
    tomorrowFailed: (message: string) =>
      `Tomorrow's Fajr could not be loaded. ${message}`,
    inCountdown: (value: string) => `in ${value}`,
    notAPrayer: "Not a prayer",
    next: "Next",
    estimated: "Estimated",
    adjusted: "Adjusted",
    progressLabel: (from: string, to: string) => `Time from ${from} to ${to}`,
    noTimesTitle: "No times for today",
    noTimesBody:
      "The engine returned an empty schedule. Try a different location or calculation method.",
    calculationNoteTitle: "Calculation note",
    noteEstimated:
      "Some times are estimated because the sun does not reach the required angle at this latitude on this date.",
    noteReferenceLatitude: (
      reference: string,
      reason: string,
      requested: string,
    ) =>
      `Times were calculated at reference latitude ${reference}° using ${reason} instead of the requested ${requested}°.`,
    noteReasons: {
      polarEstimation: "polar estimation",
      nearestLatitude: "the nearest latitude with a normal day",
      moonsightingSummerAnchor: "the Moonsighting Committee summer anchor",
      other: "a latitude substitution",
    },
    changeCalculation: "Change calculation",
    refreshFailed: "Could not refresh prayer times",
    couldNotStopAdhan: "Could not stop the Adhan",
    adhanOn: "Adhan on",
    adhanOff: "Adhan off",
    stopAdhan: "Stop Adhan",
    remindersOff: "Reminders off",
    remindersAtPrayer: "Reminders on at prayer time",
    remindersBefore: (minutes: number) =>
      `Reminders on · ${minutes} min before`,
    errorTitle: "Prayer times could not be calculated",
    skeletonLabel: "Calculating today's prayer times",
    skeletonBusy: "Calculating today's prayer times…",
  },

  qibla: {
    title: "Qibla",
    description: "Direction to the Kaaba from your saved location.",
    loading: "Calculating the qibla direction",
    error: "Qibla direction could not be calculated",
    cardinals: {
      n: "N",
      ne: "NE",
      e: "E",
      se: "SE",
      s: "S",
      sw: "SW",
      w: "W",
      nw: "NW",
    },
    degreesFromNorth: (degrees: number) =>
      `Qibla is ${degrees} degrees from true north`,
    fromTrueNorth: (cardinal: string) => `${cardinal} · from true north`,
    compassHint: "Use a compass to align. This is not a live device heading.",
  },

  settings: {
    title: "Settings",
    intro: "Changes save automatically and stay on this device.",
    sections: {
      location: "Location",
      calculation: "Prayer times",
      reminders: "Reminders",
      adhan: "Adhan",
      app: "App",
      logs: "Logs",
      about: "About",
    },
    location: {
      title: "Location",
      description: "Prayer times use this place and its timezone.",
      change: "Change location",
    },
    prayerTimes: {
      title: "Prayer times",
      description:
        "Choose the calculation method and the details that affect each time.",
    },
    reminders: {
      title: "Reminders",
      description:
        "Local notifications for prayer times. They keep running while Nida is in the tray.",
      enabled: "Prayer notifications",
      enabledBody: "Notify when each prayer begins.",
      preReminder: "Pre-reminder",
      preReminderOn: "Also remind me before prayer time.",
      preReminderOff: "Turn on prayer notifications first.",
      leadTime: "Reminder time before prayer",
      minutes: (minutes: number) => `${minutes} minutes`,
      leadTimeOff: "Turn on pre-reminders to choose a lead time.",
      leadTimeBody: "Nida reminds you this many minutes before each prayer.",
      endReminder: "End-of-time reminder",
      endReminderOn: "Also remind me before the current prayer time ends.",
      endReminderOff: "Turn on prayer notifications first.",
      endLeadTime: "Reminder time before the window ends",
      endLeadTimeOff: "Turn on the end-of-time reminder to choose a lead time.",
      endLeadTimeBody:
        "Nida reminds you this many minutes before the next prayer begins.",
    },
    adhan: {
      title: "Adhan",
      description:
        "Play a local recording at prayer time. Audio is separate from notifications.",
      enabled: "Play Adhan",
      enabledBody: "Off by default. Turning this off stops scheduled playback.",
      fadeIn: "Fade in",
      fadeInBody:
        "Rise from silence over the first few seconds of the recording, preview included.",
      fadeInOff: "Turn on Adhan first.",
      pauseMedia: "Pause other media",
      pauseMediaBody:
        "Pause music and video while the scheduled Adhan plays, then resume them.",
      pauseMediaOff: "Turn on Adhan first.",
      sound: "Adhan sound",
      soundBundled:
        "Bundled recording. Choose an OGG, MP3, or WAV file to use your own.",
      soundCustom:
        "Custom recording. Nida copied the file and keeps it on this device.",
      soundStored: "Stored on this device",
      soundOff: "Turn on Adhan first.",
      chooseSound: "Choose file",
      useBundled: "Use bundled",
      soundPickFailed: "Could not import the Adhan audio",
      soundRemoveFailed: "Could not restore the bundled Adhan",
      muteTitle: "Mute Adhan for",
      muteBody: "Mute individual prayers without turning off Adhan.",
      volume: "Volume",
      previewBody:
        "Preview plays only when requested. Nida's tray menu can stop audio while the app is in the background.",
      preview: "Preview Adhan",
      stop: "Stop audio",
      playing: "Playing now",
      previewFailed: "Could not preview the Adhan",
      stopFailed: "Could not stop the Adhan",
    },
    app: {
      title: "App",
      description:
        "Appearance, startup, and what happens when you close the window.",
      theme: "Theme",
      themeBody: "Follow the system theme or pick one.",
      themes: {
        light: "Light",
        dark: "Dark",
        system: "System",
      },
      launchAtLogin: "Launch at login",
      launchAtLoginChecking: "Checking how this computer starts Nida…",
      launchAtLoginBody: "Keeps prayer reminders running after you sign in.",
      startHidden: "Start hidden in the system tray",
      startHiddenBody: "Hide the window when Nida starts at login.",
      closeBehavior: "When closing the window",
      closeBehaviorMinimize: "Minimize to tray",
      closeBehaviorQuit: "Quit application",
      closeBehaviorMinimizeBody:
        "Reminders and Adhan keep running in the tray.",
      closeBehaviorQuitBody: "Reminders and Adhan stop when you quit.",
      language: "Language",
      languageBody:
        "The interface, reminders, tray menu, and prayer-time notes use this language.",
      languages: {
        en: "English",
        id: "Bahasa Indonesia",
      },
    },
    about: {
      title: "About",
      description: "Prayer times and reminders, made for your desktop.",
      version: "App version",
      privateTitle: "Private by default",
      privateBody:
        "Nida calculates prayer times on this device and stores your choices in a local settings file. There are no accounts, analytics, telemetry, or location uploads.",
      licenseTitle: "Nida is under the PolyForm Noncommercial License 1.0.0",
      licenseBody:
        "Required Notice: Copyright 2026 Nida contributors. You may use, modify, and share Nida for any noncommercial purpose. Commercial use needs a separate license.",
      creditsTitle: "Credits and licenses",
      creditsBody: "Third-party software and bundled data used by Nida.",
      creditsLink: "View credits",
      improveTitle: "Help improve Nida",
      improveBody:
        "Bug reports include diagnostics after you confirm. Coordinates, labels, and timezone are masked before GitHub opens.",
      requestFeature: "Request a feature",
      resetTitle: "Reset Nida",
      resetBody: "Removes saved settings and returns to onboarding.",
      reset: "Reset Nida",
      resetDialogTitle: "Reset Nida?",
      resetDialogBody:
        "This removes your saved location, calculation, notification, Adhan, and tray preferences. You will return to onboarding. Launch at login will turn on again when setup completes. Local logs remain until you clear them in Settings → Logs.",
      resetAction: "Reset",
    },
    logs: {
      title: "Application logs",
      description:
        "All log levels, including debug, are stored locally. Coordinates, labels, and timezone are masked only when a GitHub draft is created; review before sharing.",
      searchLabel: "Search logs",
      searchPlaceholder: "Search logs…",
      filterLabel: "Filter log type",
      allLevels: "All levels",
      levels: {
        error: "Error",
        warn: "Warning",
        info: "Info",
        debug: "Debug",
      },
      clear: "Clear",
      clearDialogTitle: "Clear application logs?",
      clearDialogBody:
        "This permanently removes the local log history from this device.",
      clearAction: "Clear logs",
      showing: (shown: number, total: number) =>
        `Showing ${shown} of ${total} entries`,
      scrollNewest: "Scroll to newest log",
      loadingLabel: "Loading logs",
      entriesLabel: "Application log entries",
      noLogs: "No logs yet",
      noMatching: "No matching logs",
      noLogsBody: "Application events and errors will appear here.",
      noMatchingBody: "Try another search or log level.",
      details: "Details",
      noDetails: "No details",
      loadFailed: "Could not load logs",
      clearFailed: "Could not clear logs",
      report: "Report a Bug",
      reportDialogTitle: "Include diagnostics in GitHub draft?",
      reportDialogBody:
        "The newest log entries that fit are added to the issue form. Coordinates, labels, timezone, and other location fields are masked automatically. Older entries may be omitted. Review the logs before you submit.",
      reportAction: "Create Issue",
      reportFailed: "Could not open the issue draft",
      featureFailed: "Could not open the feature request",
    },
    savedFields: {
      language: (label: string) => `Language changed to ${label}`,
      location: (label: string) => `Location changed to ${label}`,
      method: (label: string) => `Calculation method changed to ${label}`,
      madhab: (label: string) => `Asr calculation changed to ${label}`,
      highLatitude: (label: string) => `High latitude rule changed to ${label}`,
      polar: (label: string) =>
        `Polar day/night estimation changed to ${label}`,
      rounding: (label: string) => `Rounding changed to ${label}`,
      customAngles: (fajr: number, isha: number) =>
        `Custom angles changed to Fajr ${fajr}°, Isha ${isha}°`,
      customAnglesOff: "Custom angles disabled",
      adjustment: (prayer: string, minutes: number) =>
        `${prayer} adjustment changed to ${minutes > 0 ? "+" : ""}${minutes} minutes`,
      toggle: (label: string, enabled: boolean) =>
        `${label} ${enabled ? "enabled" : "disabled"}`,
      preReminderMinutes: (minutes: number) =>
        `Reminder time changed to ${minutes} minutes before prayer`,
      endReminderMinutes: (minutes: number) =>
        `End-of-time reminder changed to ${minutes} minutes before the window closes`,
      volume: (volume: number) => `Adhan volume changed to ${volume}%`,
      sound: (custom: boolean): string =>
        custom
          ? "Adhan sound changed to a custom recording"
          : "Bundled Adhan sound restored",
      mute: (prayer: string, muted: boolean) =>
        `${prayer} Adhan mute ${muted ? "enabled" : "disabled"}`,
      mutedChanged: "Muted prayers changed",
      closeBehavior: (label: string) =>
        `When closing the window changed to ${label}`,
    },
    save: {
      incompleteAngles:
        "Calculation not saved. Enter both Fajr and Isha angles between 0 and 30 degrees.",
      calculationNotSaved: "Calculation not saved",
      saving: "Saving settings…",
      saved: "Settings saved",
      saveFailed: "Could not save settings",
      launchTurningOn: "Turning launch at login on…",
      launchTurningOff: "Turning launch at login off…",
      launchEnabled: "Launch at login enabled",
      launchDisabled: "Launch at login disabled",
      launchNotChanged: "Launch at login not changed",
      launchChangeFailed: "Could not change launch at login",
      systemDidNotAccept: "Your system did not accept the change.",
      resetFailed: "Could not reset Nida",
      checkLaunchFailed: "Could not check launch at login",
    },
  },

  credits: {
    backToAbout: "Back to About",
    title: "Credits",
    body: "Third-party software and bundled data used by Nida. Each component remains under its own license; Nida's license does not replace it.",
    frontend: "Frontend and UI",
    backend: "Rust backend",
    bundledTitle: "Bundled data, audio, and icons",
    licenseLabel: "License",
    sourceLabel: "Source",
    geonamesBody:
      "Contains GeoNames data from cities15000, admin1CodesASCII, and countryInfo. This subset was filtered for Nida and downloaded on 2026-12-06.",
    adhanBody: "Recording by Adam-synagda for local desktop Adhan playback.",
    kaabaBody:
      "Outline icon from Emoji One (Monotone), used in the qibla compass.",
    kaabaAuthor: "Author: Emoji One",
    kaabaLicenseText: "License text: creativecommons.org/licenses/by/4.0/",
  },

  errors: {
    generic: "Something went wrong. Please try again.",
  },
};

export type Messages = typeof en;
