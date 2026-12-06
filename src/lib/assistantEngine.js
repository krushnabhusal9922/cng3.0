import { DEFAULT_NEARBY_RADIUS_KM } from './routing.js'
import { calculateTankCostAndSavings, computePriceAverages } from './scoring.js'
import { enrichStations } from './formatting.js'

export const LOCALE_MAP = {
  en: 'en-IN',
  hi: 'hi-IN',
  mr: 'mr-IN',
}

export function getSpeechRecognitionClass() {
  if (typeof window === 'undefined') return null
  return window.SpeechRecognition || window.webkitSpeechRecognition || null
}

export function hasSpeechSynthesisSupport() {
  return (
    typeof window !== 'undefined' &&
    typeof window.speechSynthesis !== 'undefined' &&
    typeof window.SpeechSynthesisUtterance !== 'undefined'
  )
}

export const ASSISTANT_UI_COPY = {
  en: {
    title: 'CNG Smart Assistant',
    subtitle: 'Live answers & voice bot across 10 Indian metros',
    placeholder: 'Ask about bookings, prices, 24x7, Pune, Delhi, or route...',
    send: 'Ask',
    close: 'Close',
    navigate: 'Directions ↗',
    showOnMap: 'Locate',
    details: 'Details',
    bookSlot: 'Book Slot',
    viewBookings: 'Open My Bookings',
    scoreLabel: 'Score',
    readAloudOn: 'Read Aloud: ON',
    readAloudOff: 'Read Aloud: OFF',
    stopSpeaking: 'Stop Audio',
    listenMsg: 'Speak',
    micReady: 'Push to Talk',
    micListening: 'Listening...',
    micUnavailable: 'Mic Unavailable',
    voiceUnsupported:
      'Speech recognition is unavailable in this browser. Type or tap a quick prompt.',
    ttsUnsupported: 'Read Aloud is unavailable in this browser.',
    interimPrefix: 'Hearing:',
    finalPrefix: 'Heard:',
    micErrorPrefix: 'Mic error:',
    welcome:
      'Ask me by typing or Push-to-Talk for the best station now, >=200 bar pumps, shortest wait, cheapest CNG, tank savings, active bookings, or stops along your route.',
    quickPrompts: [
      { id: 'best', label: 'Best station now' },
      { id: 'pressure', label: 'High pressure nearby' },
      { id: 'queue', label: 'Shortest queue' },
      { id: 'cheapest', label: 'Cheapest CNG' },
      { id: 'route', label: 'Along my route' },
    ],
    allIndia: 'All India',
    nearbyScope: (originLabel) => `Nearby <=${DEFAULT_NEARBY_RADIUS_KM} km (${originLabel})`,
    pressureUnit: 'bar',
    waitUnit: 'min wait',
    detourUnit: 'km detour',
    driveUnit: 'km',
    savePrefix: 'Save',
    bookedSuffix: 'booked',
    formatSpoken: (stations, fallbackText) => {
      if (!stations || stations.length === 0) return fallbackText
      return stations
        .slice(0, 2)
        .map(
          (s, idx) =>
            `${idx === 0 ? 'Top recommendation' : 'Next option'}: ${s.name}. Pressure ${s.pressureBar} bar, wait ${s.waitMins} minutes, price ${s.pricePerKg.toFixed(2)} rupees per kg, total time ${s.scoreInfo.totalTimeMins} minutes, Smart Refuel Score ${s.scoreInfo.score} out of 100.`,
        )
        .join(' ')
    },
  },
  hi: {
    title: 'CNG स्मार्ट असिस्टेंट',
    subtitle: 'भारत के 10 शहरों के लाइव डेटा और वॉइस असिस्टेंट',
    placeholder: 'बुकिंग, कीमत, 24x7, पुणे/दिल्ली या रूट के बारे में पूछें...',
    send: 'पूछें',
    close: 'बंद करें',
    navigate: 'दिशा-निर्देश ↗',
    showOnMap: 'मैप पर देखें',
    details: 'विवरण',
    bookSlot: 'स्लॉट बुक करें',
    viewBookings: 'मेरी बुकिंग खोलें',
    scoreLabel: 'स्कोर',
    readAloudOn: 'बोलकर सुनाएं: चालू',
    readAloudOff: 'बोलकर सुनाएं: बंद',
    stopSpeaking: 'आवाज़ रोकें',
    listenMsg: 'सुनें',
    micReady: 'बोलकर पूछें',
    micListening: 'सुन रहा हूँ...',
    micUnavailable: 'माइक उपलब्ध नहीं',
    voiceUnsupported:
      'इस ब्राउज़र में वॉइस इनपुट उपलब्ध नहीं है। टाइप करें या नीचे दिए विकल्प चुनें।',
    ttsUnsupported: 'इस ब्राउज़र में Read Aloud उपलब्ध नहीं है।',
    interimPrefix: 'सुनाई दे रहा है:',
    finalPrefix: 'आपने कहा:',
    micErrorPrefix: 'माइक त्रुटि:',
    welcome:
      'मुझसे टाइप करके या माइक दबाकर अभी सबसे अच्छे स्टेशन, 200+ बार प्रेशर, कम वेटिंग, सस्ती CNG, टैंक बचत, बुकिंग या रूट के स्टेशन के बारे में पूछें।',
    quickPrompts: [
      { id: 'best', label: 'अभी सबसे अच्छा स्टेशन' },
      { id: 'pressure', label: 'पास में हाई प्रेशर' },
      { id: 'queue', label: 'सबसे कम लाइन/वेट' },
      { id: 'cheapest', label: 'सबसे सस्ती CNG' },
      { id: 'route', label: 'मेरे रूट पर स्टेशन' },
    ],
    allIndia: 'पूरा भारत',
    nearbyScope: (originLabel) => `${originLabel} के <=${DEFAULT_NEARBY_RADIUS_KM} किमी पास`,
    pressureUnit: 'बार',
    waitUnit: 'मिनट वेट',
    detourUnit: 'किमी डिटूर',
    driveUnit: 'किमी',
    savePrefix: 'बचत',
    bookedSuffix: 'बुक',
    formatSpoken: (stations, fallbackText) => {
      if (!stations || stations.length === 0) return fallbackText
      return stations
        .slice(0, 2)
        .map(
          (s, idx) =>
            `${idx === 0 ? 'सबसे अच्छा विकल्प' : 'दूसरा विकल्प'}: ${s.name}। प्रेशर ${s.pressureBar} बार, वेटिंग ${s.waitMins} मिनट, कीमत ${s.pricePerKg.toFixed(2)} रुपये प्रति किलो, कुल समय ${s.scoreInfo.totalTimeMins} मिनट, स्मार्ट स्कोर ${s.scoreInfo.score}।`,
        )
        .join(' ')
    },
  },
  mr: {
    title: 'CNG स्मार्ट असिस्टंट',
    subtitle: 'भारतातील १० शहरांमधील लाइव्ह डेटा आणि व्हॉइस असिस्टंट',
    placeholder: 'बुकिंग, दर, 24x7, पुणे/मुंबई किंवा मार्गाबद्दल विचारा...',
    send: 'विचारा',
    close: 'बंद करा',
    navigate: 'दिशानिर्देश ↗',
    showOnMap: 'नकाशावर पहा',
    details: 'तपशील',
    bookSlot: 'स्लॉट बुक करा',
    viewBookings: 'माझे बुकिंग पहा',
    scoreLabel: 'स्कोअर',
    readAloudOn: 'आवाजात वाचा: सुरू',
    readAloudOff: 'आवाजात वाचा: बंद',
    stopSpeaking: 'थांबवा',
    listenMsg: 'ऐका',
    micReady: 'बोलून विचारा',
    micListening: 'ऐकत आहे...',
    micUnavailable: 'माइक उपलब्ध नाही',
    voiceUnsupported:
      'या ब्राउझरमध्ये व्हॉइस इनपुट उपलब्ध नाही. टाइप करा किंवा खालील पर्याय निवडा.',
    ttsUnsupported: 'या ब्राउझरमध्ये Read Aloud उपलब्ध नाही.',
    interimPrefix: 'ऐकू येत आहे:',
    finalPrefix: 'तुम्ही म्हणालात:',
    micErrorPrefix: 'माइक त्रुटी:',
    welcome:
      'आत्ताचे सर्वोत्तम स्टेशन, २००+ बार हाय प्रेशर पंप, कमी रांग, स्वस्त CNG, टँक बचत, तुमचे बुकिंग किंवा मार्गावरील स्टेशनबद्दल विचारा.',
    quickPrompts: [
      { id: 'best', label: 'आत्ताचे सर्वोत्तम स्टेशन' },
      { id: 'pressure', label: 'जवळचे हाय प्रेशर स्टेशन' },
      { id: 'queue', label: 'सर्वात कमी रांग' },
      { id: 'cheapest', label: 'सर्वात स्वस्त CNG' },
      { id: 'route', label: 'माझ्या मार्गावरील स्टेशन' },
    ],
    allIndia: 'संपूर्ण भारत',
    nearbyScope: (originLabel) => `${originLabel} पासून <=${DEFAULT_NEARBY_RADIUS_KM} किमी`,
    pressureUnit: 'बार',
    waitUnit: 'मि. रांग',
    detourUnit: 'किमी डिटूर',
    driveUnit: 'किमी',
    savePrefix: 'बचत',
    bookedSuffix: 'बुक',
    formatSpoken: (stations, fallbackText) => {
      if (!stations || stations.length === 0) return fallbackText
      return stations
        .slice(0, 2)
        .map(
          (s, idx) =>
            `${idx === 0 ? 'सर्वोत्तम पर्याय' : 'पुढील पर्याय'}: ${s.name}. प्रेशर ${s.pressureBar} बार, प्रतीक्षा ${s.waitMins} मिनिटे, दर ${s.pricePerKg.toFixed(2)} रुपये प्रति किलो, एकूण वेळ ${s.scoreInfo.totalTimeMins} मिनिटे, स्मार्ट स्कोअर ${s.scoreInfo.score}.`,
        )
        .join(' ')
    },
  },
}

const CITY_ALIASES = [
  { city: 'Pune & PCMC', keywords: ['pune', 'pcmc', 'pimpri', 'chinchwad', 'hinjewadi', 'wakdewadi', 'hadapsar', 'nigdi', 'पुणे', 'पिंपरी'] },
  { city: 'Mumbai MMR', keywords: ['mumbai', 'mmr', 'thane', 'navi mumbai', 'vashi', 'turbhe', 'bkc', 'sion', 'मुंबई', 'ठाणे', 'नवी मुंबई'] },
  { city: 'Delhi NCR', keywords: ['delhi', 'ncr', 'noida', 'rohini', 'sarai kale', 'दिल्ली', 'नोएडा'] },
  { city: 'Bengaluru', keywords: ['bengaluru', 'bangalore', 'peenya', 'electronic city', 'बेंगलुरु', 'बंगलोर', 'बेंगळुरू'] },
  { city: 'Hyderabad', keywords: ['hyderabad', 'madhapur', 'hitec', 'uppal', 'हैदराबाद'] },
  { city: 'Ahmedabad', keywords: ['ahmedabad', 'naroda', 'thaltej', 'sg highway', 'अहमदाबाद'] },
  { city: 'Chennai', keywords: ['chennai', 'guindy', 'ambattur', 'चेन्नई'] },
  { city: 'Kolkata', keywords: ['kolkata', 'calcutta', 'salt lake', 'new town', 'kasba', 'कोलकाता'] },
  { city: 'Jaipur', keywords: ['jaipur', 'sitapura', 'mansarovar', 'जयपुर', 'जयपूर'] },
  { city: 'Lucknow', keywords: ['lucknow', 'gomti nagar', 'transport nagar', 'लखनऊ', 'लखनौ'] },
]

function detectExplicitCity(text) {
  const lower = String(text ?? '').toLowerCase()
  if (
    lower.includes('all india') ||
    lower.includes('pan india') ||
    lower.includes('all 24') ||
    lower.includes('भारत')
  ) {
    return 'All'
  }
  const matched = CITY_ALIASES.find((entry) =>
    entry.keywords.some((kw) => lower.includes(kw)),
  )
  return matched ? matched.city : null
}

function findMentionedStations(text, stations) {
  const lower = String(text ?? '').toLowerCase()
  const ignored = new Set(['cng', 'gas', 'hub', 'pump', 'station', 'express', 'road', 'sector', 'phase', 'mega', 'city'])
  return stations.filter((station) => {
    const tokens = String(station.name ?? '')
      .toLowerCase()
      .split(/[\s\-/]+/)
      .filter((t) => t.length >= 4 && !ignored.has(t))
    return tokens.some((token) => lower.includes(token))
  })
}

function extractFiltersFromText(text) {
  const lower = String(text ?? '').toLowerCase()
  const payments = []
  if (lower.includes('upi')) payments.push('UPI')
  if (lower.includes('fastag')) payments.push('FASTag')
  if (lower.includes('cash') || lower.includes('नकद') || lower.includes('रोख')) payments.push('Cash')
  if (lower.includes('fleet')) payments.push('Fleet Card')

  return {
    payments,
    only24x7: lower.includes('24x7') || lower.includes('24/7') || lower.includes('night') || lower.includes('रात') || lower.includes('२४'),
    onlyCommercial: lower.includes('commercial') || lower.includes('truck') || lower.includes('lcv') || lower.includes('कमर्शियल') || lower.includes('व्यावसायिक'),
  }
}

export function detectIntent(text, promptId = null) {
  if (promptId) return promptId
  const lower = String(text ?? '').toLowerCase().trim()

  if (
    /^(hi|hello|hey|namaste|namaskar|help|status|नमस्ते|नमस्कार|मदद|मदत)\b/.test(lower) ||
    lower.includes('what can you') ||
    lower.includes('current state') ||
    lower.includes('कैसे') ||
    lower.includes('काय करू')
  ) {
    return 'status'
  }
  if (
    lower.includes('booking') ||
    lower.includes('booked') ||
    lower.includes('slot') ||
    lower.includes('pass') ||
    lower.includes('बुकिंग') ||
    lower.includes('स्लॉट') ||
    lower.includes('पास')
  ) {
    return 'bookings'
  }
  if (
    lower.includes('maintenance') ||
    lower.includes('closed') ||
    lower.includes('unavailable') ||
    lower.includes('low pressure') ||
    lower.includes('मेंटेनेंस') ||
    lower.includes('बंद') ||
    lower.includes('लो प्रेशर')
  ) {
    return 'status_issues'
  }
  if (
    lower.includes('average') ||
    lower.includes('avg') ||
    lower.includes('saving') ||
    lower.includes('save') ||
    lower.includes('petrol') ||
    lower.includes('tank') ||
    lower.includes('8kg') ||
    lower.includes('10kg') ||
    lower.includes('14kg') ||
    lower.includes('8 kg') ||
    lower.includes('10 kg') ||
    lower.includes('14 kg') ||
    lower.includes('बचत') ||
    lower.includes('पेट्रोल') ||
    lower.includes('टैंक') ||
    lower.includes('टँक') ||
    lower.includes('औसत') ||
    lower.includes('सरासरी')
  ) {
    return 'savings'
  }
  if (
    lower.includes('route') ||
    lower.includes('corridor') ||
    lower.includes('detour') ||
    lower.includes('along my') ||
    lower.includes('रूट') ||
    lower.includes('रास्ते') ||
    lower.includes('मार्ग')
  ) {
    return 'route'
  }
  if (
    lower.includes('nearest') ||
    lower.includes('closest') ||
    lower.includes('distance') ||
    lower.includes('पास का') ||
    lower.includes('नजदीक') ||
    lower.includes('जवळचे') ||
    lower.includes('अंतर')
  ) {
    return 'nearest'
  }
  if (
    lower.includes('cheap') ||
    lower.includes('price') ||
    lower.includes('low cost') ||
    lower.includes('rate') ||
    lower.includes('सस्त') ||
    lower.includes('स्वस्त') ||
    lower.includes('किंमत') ||
    lower.includes('कीमत') ||
    lower.includes('दर')
  ) {
    return 'cheapest'
  }
  if (
    lower.includes('queue') ||
    lower.includes('wait') ||
    lower.includes('fast') ||
    lower.includes('quick') ||
    lower.includes('लाइन') ||
    lower.includes('वेट') ||
    lower.includes('रांग') ||
    lower.includes('प्रतीक्षा')
  ) {
    return 'queue'
  }
  if (
    lower.includes('pressure') ||
    lower.includes('200') ||
    lower.includes('bar') ||
    lower.includes('full fill') ||
    lower.includes('प्रेशर') ||
    lower.includes('बार')
  ) {
    return 'pressure'
  }
  if (
    lower.includes('best') ||
    lower.includes('top') ||
    lower.includes('good') ||
    lower.includes('recommend') ||
    lower.includes('suggest') ||
    lower.includes('find') ||
    lower.includes('show') ||
    lower.includes('cng') ||
    lower.includes('pump') ||
    lower.includes('station') ||
    lower.includes('refuel') ||
    lower.includes('fill') ||
    lower.includes('nearby') ||
    lower.includes('near me') ||
    lower.includes('open') ||
    lower.includes('available') ||
    lower.includes('सबसे अच्छा') ||
    lower.includes('अच्छा') ||
    lower.includes('बेहतरीन') ||
    lower.includes('स्टेशन') ||
    lower.includes('पंप') ||
    lower.includes('सीएनजी') ||
    lower.includes('सर्वोत्तम') ||
    lower.includes('चांगले') ||
    lower.includes('जवळ')
  ) {
    return 'best'
  }
  return 'unknown'
}

/**
 * Resolves live app telemetry, active city/corridor scope, bookings, and tank size
 * into a localized English, Hindi, or Marathi reply with matched station cards.
 */
export function computeAssistantReply({
  queryText,
  forcedIntent = null,
  activeLang = 'en',
  allStations = [],
  visibleStations = null,
  selectedCity = 'All',
  corridorMode = false,
  nearbyMode = false,
  userLocation = null,
  startPoint = null,
  destinationPoint = null,
  maxDetourKm = 12,
  tankSizeKg = 10,
  priceAverages = null,
  bookings = [],
}) {
  const safeQuery = String(queryText ?? '')
  const t = ASSISTANT_UI_COPY[activeLang] ?? ASSISTANT_UI_COPY.en
  const activeOrigin = corridorMode && startPoint ? startPoint : (userLocation ?? startPoint)
  let intent = detectIntent(safeQuery, forcedIntent)
  const explicitCity = detectExplicitCity(safeQuery)
  const textFilters = extractFiltersFromText(safeQuery)

  const isRouteQuery = intent === 'route' || (corridorMode && !explicitCity)
  const allEnriched = enrichStations(allStations, {
    origin: activeOrigin,
    corridorEnabled: Boolean(isRouteQuery && startPoint && destinationPoint),
    startPoint,
    destinationPoint,
    maxDetourKm,
    tankSizeKg,
    allStationsForPricing: allStations,
  })

  const safeBookings = Array.isArray(bookings) ? bookings : []
  const activeBookings = safeBookings.filter((b) => b.status === 'Confirmed')
  const cancelledCount = safeBookings.filter((b) => b.status === 'Cancelled').length

  if (intent === 'bookings') {
    if (activeBookings.length === 0) {
      const topOpen = allEnriched
        .filter((s) => s.status !== 'Maintenance' && s.activeNozzles > 0)
        .sort((a, b) => b.scoreInfo.score - a.scoreInfo.score)
        .slice(0, 2)

      const msgByLang = {
        en: `You have 0 active bookings${cancelledCount > 0 ? ` (${cancelledCount} cancelled)` : ''}. Here are the top open stations you can book right now:`,
        hi: `अभी आपकी कोई सक्रिय बुकिंग नहीं है${cancelledCount > 0 ? ` (${cancelledCount} रद्द)` : ''}। आप नीचे दिए टॉप स्टेशनों पर तुरंत स्लॉट बुक कर सकते हैं:`,
        mr: `सध्या तुमचे कोणतेही सक्रिय बुकिंग नाही${cancelledCount > 0 ? ` (${cancelledCount} रद्द)` : ''}. तुम्ही खालील सर्वोत्तम स्टेशन्सवर लगेच स्लॉट बुक करू शकता:`,
      }
      return {
        intent,
        showBookingsAction: safeBookings.length > 0,
        text: msgByLang[activeLang] ?? msgByLang.en,
        recommendations: topOpen,
      }
    }

    const summaryList = activeBookings
      .slice(0, 3)
      .map((b) => `${b.id}: ${b.stationName} (${b.slotWindow}, ${b.targetKg}kg / ₹${Math.round(b.estimatedCost)})`)
      .join(' • ')

    const bookedStations = activeBookings
      .map((b) => allEnriched.find((s) => s.id === b.stationId))
      .filter(Boolean)
      .slice(0, 3)

    const msgByLang = {
      en: `You have ${activeBookings.length} confirmed booking${activeBookings.length > 1 ? 's' : ''}: ${summaryList}`,
      hi: `आपकी ${activeBookings.length} कन्फर्म बुकिंग सक्रिय हैं: ${summaryList}`,
      mr: `तुमची ${activeBookings.length} कन्फर्म बुकिंग सक्रिय आहेत: ${summaryList}`,
    }
    return {
      intent,
      showBookingsAction: true,
      text: msgByLang[activeLang] ?? msgByLang.en,
      recommendations: bookedStations,
    }
  }

  const mentioned = forcedIntent ? [] : findMentionedStations(safeQuery, allEnriched)
  if (mentioned.length > 0) {
    const top = mentioned.slice(0, 3)
    const s = top[0]
    const msgByLang = {
      en: `${s.name} (${s.city}) is ${s.status}: Score ${s.scoreInfo.score}/100 (${s.scoreInfo.reasonTag}), ₹${s.pricePerKg.toFixed(2)}/kg, ${s.pressureBar} bar (${s.scoreInfo.fillInfo.fillPercent}% fill), ${s.waitMins}m wait, ${s.activeNozzles} nozzles${s.bookedSlotCount > 0 ? `, ${s.bookedSlotCount} booked` : ''}.`,
      hi: `${s.name} (${s.city}) की स्थिति ${s.status} है: स्कोर ${s.scoreInfo.score}/100, ₹${s.pricePerKg.toFixed(2)}/kg, प्रेशर ${s.pressureBar} बार (${s.scoreInfo.fillInfo.fillPercent}%), वेटिंग ${s.waitMins} मिनट, ${s.activeNozzles} नोजल।`,
      mr: `${s.name} (${s.city}) ची स्थिती ${s.status} आहे: स्कोअर ${s.scoreInfo.score}/100, ₹${s.pricePerKg.toFixed(2)}/kg, प्रेशर ${s.pressureBar} बार (${s.scoreInfo.fillInfo.fillPercent}%), रांग ${s.waitMins} मि., ${s.activeNozzles} नोझल्स.`,
    }
    return {
      intent: 'station_lookup',
      text: msgByLang[activeLang] ?? msgByLang.en,
      recommendations: top,
    }
  }

  const hasTextFilters =
    textFilters.payments.length > 0 || textFilters.only24x7 || textFilters.onlyCommercial

  if (intent === 'unknown') {
    if (explicitCity || hasTextFilters) {
      intent = 'best'
    } else {
      const cleanedInput = safeQuery.trim()
      const msgByLang = {
        en: `I didn't recognize "${cleanedInput}". I can help you find the best station now, high-pressure (>=200 bar) pumps, shortest queue, cheapest CNG, corridor route stops, active bookings, or full-tank savings. Try one of these:`,
        hi: `मुझे "${cleanedInput}" समझ नहीं आया। मैं अभी सबसे अच्छा स्टेशन, हाई प्रेशर (>=200 बार) पंप, सबसे कम वेटिंग, सबसे सस्ती CNG, रूट के स्टेशन, सक्रिय बुकिंग या टैंक बचत बताने में मदद कर सकता हूँ। नीचे दिए विकल्प चुनें:`,
        mr: `मला "${cleanedInput}" समजले नाही. मी तुम्हाला आत्ताचे सर्वोत्तम स्टेशन, हाय प्रेशर (>=200 बार) पंप, सर्वात कमी रांग, सर्वात स्वस्त CNG, मार्गावरील स्टेशन्स, सक्रिय बुकिंग किंवा टाकीची बचत शोधण्यात मदत करू शकतो. खालील पर्याय निवडा:`,
      }
      return {
        intent: 'unknown',
        showQuickSuggestions: true,
        text: msgByLang[activeLang] ?? msgByLang.en,
        recommendations: [],
      }
    }
  }

  let scoped = allEnriched
  let scopeLabel = t.allIndia

  if (explicitCity && explicitCity !== 'All') {
    scoped = allEnriched.filter((s) => s.city === explicitCity)
    scopeLabel = explicitCity
  } else if (isRouteQuery && startPoint && destinationPoint) {
    scoped = allEnriched.filter((s) => s.corridor?.isValid && s.corridor.withinCorridor)
    scopeLabel = `${startPoint.label ?? 'Start'} → ${destinationPoint.label ?? 'Destination'}`
  } else if (explicitCity === 'All') {
    scoped = allEnriched
    scopeLabel = t.allIndia
  } else if (selectedCity !== 'All') {
    scoped = allEnriched.filter((s) => s.city === selectedCity)
    scopeLabel = selectedCity
  } else if (nearbyMode && activeOrigin) {
    const nearby = allEnriched.filter((s) => Number(s.distanceKm) <= DEFAULT_NEARBY_RADIUS_KM)
    if (nearby.length > 0) {
      scoped = nearby
      scopeLabel = t.nearbyScope(activeOrigin.label ?? 'your location')
    } else {
      scoped = [...allEnriched].sort((a, b) => a.distanceKm - b.distanceKm)
      scopeLabel = t.allIndia
    }
  }

  const useVisibleCountNote =
    !explicitCity && !forcedIntent && Array.isArray(visibleStations) && visibleStations.length > 0

  if (intent === 'status_issues') {
    const issues = scoped.filter((s) => s.status !== 'Available')
    const bestAlt = scoped
      .filter((s) => s.status === 'Available' && s.activeNozzles > 0)
      .sort((a, b) => b.scoreInfo.score - a.scoreInfo.score)
      .slice(0, 2)

    const issueNames = issues.map((s) => `${s.name} (${s.status})`).join(', ')
    const msgByLang = {
      en: issues.length > 0
        ? `In ${scopeLabel}, ${issues.length} station(s) have alerts: ${issueNames}.${bestAlt.length > 0 ? ' Recommended available alternatives:' : ''}`
        : `All ${scoped.length} stations in ${scopeLabel} are currently Available with normal pressure.`,
      hi: issues.length > 0
        ? `${scopeLabel} में ${issues.length} स्टेशन पर अलर्ट है: ${issueNames}। उपलब्ध विकल्प:`
        : `${scopeLabel} के सभी ${scoped.length} स्टेशन अभी उपलब्ध हैं।`,
      mr: issues.length > 0
        ? `${scopeLabel} मधील ${issues.length} स्टेशन्सवर अलर्ट आहे: ${issueNames}. उपलब्ध पर्याय:`
        : `${scopeLabel} मधील सर्व ${scoped.length} स्टेशन्स सध्या सुरू आहेत.`,
    }
    return {
      intent,
      text: msgByLang[activeLang] ?? msgByLang.en,
      recommendations: bestAlt.length > 0 ? bestAlt : issues.slice(0, 3),
    }
  }

  if (intent === 'status') {
    const open = scoped.filter((s) => s.status !== 'Maintenance' && s.activeNozzles > 0)
    const top = [...open].sort((a, b) => b.scoreInfo.score - a.scoreInfo.score).slice(0, 2)
    const avgs = priceAverages ?? computePriceAverages(allStations, selectedCity)
    const topStation = top[0]
    const msgByLang = {
      en: `Active view: ${scopeLabel} (${open.length}/${scoped.length} stations open, avg ₹${avgs.cityAvg.toFixed(2)}/kg, ${tankSizeKg}kg tank, ${activeBookings.length} active booking${activeBookings.length === 1 ? '' : 's'}).${topStation ? ` Top pick right now is ${topStation.name} (Score ${topStation.scoreInfo.score}, ${topStation.waitMins}m wait).` : ''}`,
      hi: `वर्तमान स्थिति (${scopeLabel}): ${open.length}/${scoped.length} स्टेशन खुले, औसत ₹${avgs.cityAvg.toFixed(2)}/kg, ${tankSizeKg}kg टैंक, ${activeBookings.length} बुकिंग।${topStation ? ` अभी सबसे अच्छा विकल्प ${topStation.name} (स्कोर ${topStation.scoreInfo.score}) है।` : ''}`,
      mr: `सध्याची स्थिती (${scopeLabel}): ${open.length}/${scoped.length} स्टेशन्स सुरू, सरासरी ₹${avgs.cityAvg.toFixed(2)}/kg, ${tankSizeKg}kg टँक, ${activeBookings.length} बुकिंग.${topStation ? ` आत्ताचे सर्वोत्तम स्टेशन ${topStation.name} (स्कोअर ${topStation.scoreInfo.score}) आहे.` : ''}`,
    }
    return {
      intent,
      text: msgByLang[activeLang] ?? msgByLang.en,
      recommendations: top,
    }
  }

  let openStations = scoped.filter((s) => s.status !== 'Maintenance' && s.activeNozzles > 0)
  let filterNote = ''

  if (textFilters.payments.length > 0) {
    const payMatches = openStations.filter((s) =>
      textFilters.payments.every((p) => s.payments.includes(p)),
    )
    if (payMatches.length > 0) {
      openStations = payMatches
      filterNote += ` [${textFilters.payments.join(' + ')}]`
    } else {
      filterNote += ` [no exact ${textFilters.payments.join('+')} match — showing open options]`
    }
  }
  if (textFilters.only24x7) {
    const h24 = openStations.filter((s) => s.is24x7)
    if (h24.length > 0) {
      openStations = h24
      filterNote += ' [24x7]'
    } else {
      filterNote += ' [no 24x7 match — showing open options]'
    }
  }
  if (textFilters.onlyCommercial) {
    const comm = openStations.filter((s) => s.hasCommercialLane)
    if (comm.length > 0) {
      openStations = comm
      filterNote += ' [Commercial Lane]'
    } else {
      filterNote += ' [no commercial lane match — showing open options]'
    }
  }

  if (intent === 'savings') {
    const scopeAvgs = computePriceAverages(scoped.length > 0 ? scoped : allStations, 'All')
    const sampleTank = calculateTankCostAndSavings(scopeAvgs.cityAvg, tankSizeKg)
    const cheapest = [...openStations]
      .sort((a, b) => a.pricePerKg - b.pricePerKg || b.scoreInfo.score - a.scoreInfo.score)
      .slice(0, 3)

    const panAvg = priceAverages?.panIndiaAvg ?? computePriceAverages(allStations, 'All').panIndiaAvg
    const msgByLang = {
      en: `${scopeLabel} avg is ₹${scopeAvgs.cityAvg.toFixed(2)}/kg (All-India avg ₹${panAvg.toFixed(2)}/kg). A ${tankSizeKg}kg tank costs ~₹${Math.round(sampleTank.fullTankCost)} and saves ~₹${Math.round(sampleTank.savingsVsPetrol)} (${sampleTank.savingsPercent}%) vs petrol. Best-value stations:`,
      hi: `${scopeLabel} में औसत दर ₹${scopeAvgs.cityAvg.toFixed(2)}/kg (भारत औसत ₹${panAvg.toFixed(2)}/kg) है। ${tankSizeKg}kg टैंक ~₹${Math.round(sampleTank.fullTankCost)} में भरता है और पेट्रोल से ~₹${Math.round(sampleTank.savingsVsPetrol)} (${sampleTank.savingsPercent}%) की बचत होती है:`,
      mr: `${scopeLabel} मध्ये सरासरी दर ₹${scopeAvgs.cityAvg.toFixed(2)}/kg (भारत सरासरी ₹${panAvg.toFixed(2)}/kg) आहे. ${tankSizeKg}kg टँक ~₹${Math.round(sampleTank.fullTankCost)} मध्ये भरतो आणि पेट्रोलपेक्षा ~₹${Math.round(sampleTank.savingsVsPetrol)} (${sampleTank.savingsPercent}%) बचत होते:`,
    }
    return {
      intent,
      text: msgByLang[activeLang] ?? msgByLang.en,
      recommendations: cheapest,
    }
  }

  let ranked = [...openStations]
  if (intent === 'route') {
    ranked.sort(
      (a, b) =>
        (a.corridor?.detourKm ?? 999) - (b.corridor?.detourKm ?? 999) ||
        b.scoreInfo.score - a.scoreInfo.score,
    )
  } else if (intent === 'pressure') {
    const highBar = openStations.filter((s) => s.pressureBar >= 200)
    ranked = (highBar.length > 0 ? highBar : openStations).sort(
      (a, b) =>
        b.pressureBar - a.pressureBar ||
        a.distanceKm - b.distanceKm ||
        b.scoreInfo.score - a.scoreInfo.score,
    )
  } else if (intent === 'queue') {
    ranked.sort(
      (a, b) =>
        a.waitMins - b.waitMins ||
        a.scoreInfo.totalTimeMins - b.scoreInfo.totalTimeMins ||
        b.scoreInfo.score - a.scoreInfo.score,
    )
  } else if (intent === 'cheapest') {
    ranked.sort(
      (a, b) => a.pricePerKg - b.pricePerKg || b.scoreInfo.score - a.scoreInfo.score,
    )
  } else if (intent === 'nearest') {
    ranked.sort((a, b) => Number(a.distanceKm) - Number(b.distanceKm))
  } else {
    ranked.sort((a, b) => b.scoreInfo.score - a.scoreInfo.score)
  }

  const top = ranked.slice(0, 3)
  const lead = top[0]

  if (top.length === 0) {
    const emptyByLang = {
      en: intent === 'route'
        ? `No open stations found along ${scopeLabel} within +${maxDetourKm} km detour. Try widening Max Detour or switching Start/Destination.`
        : `No open stations matched in ${scopeLabel}${filterNote}. Try switching to All India or clearing active filters.`,
      hi: intent === 'route'
        ? `${scopeLabel} रूट पर +${maxDetourKm} किमी के अंदर कोई खुला स्टेशन नहीं मिला। कृपया डिटूर रेंज बढ़ाएं।`
        : `${scopeLabel}${filterNote} में कोई खुला स्टेशन नहीं मिला। पूरा भारत चुनकर देखें।`,
      mr: intent === 'route'
        ? `${scopeLabel} मार्गावर +${maxDetourKm} किमी मध्ये खुले स्टेशन सापडले नाही. कृपया डिटूर मर्यादा वाढवा.`
        : `${scopeLabel}${filterNote} मध्ये खुले स्टेशन सापडले नाही. संपूर्ण भारत निवडून पहा.`,
    }
    return {
      intent,
      text: emptyByLang[activeLang] ?? emptyByLang.en,
      recommendations: [],
    }
  }

  const countNote = useVisibleCountNote ? ` (${visibleStations.length} visible)` : ''

  const summaryMap = {
    en: {
      route: `Found ${ranked.length} open station${ranked.length > 1 ? 's' : ''} along ${scopeLabel} (within +${maxDetourKm} km detour). Best stop: ${lead.name} (+${lead.corridor?.detourKm ?? 0} km, Score ${lead.scoreInfo.score}).`,
      pressure: `Top ${top.length} high-pressure stations in ${scopeLabel}${filterNote}: ${lead.name} leads at ${lead.pressureBar} bar (${lead.scoreInfo.fillInfo.fillPercent}% fill, ${lead.waitMins}m wait).`,
      queue: `Shortest queues in ${scopeLabel}${filterNote}: ${lead.name} has just ${lead.waitMins}m wait (${lead.scoreInfo.totalTimeMins}m total stop, Score ${lead.scoreInfo.score}).`,
      cheapest: `Lowest CNG prices in ${scopeLabel}${filterNote}: ${lead.name} at ₹${lead.pricePerKg.toFixed(2)}/kg (${tankSizeKg}kg fill ₹${Math.round(lead.tankEstimate.fullTankCost)}, saves ₹${Math.round(lead.tankEstimate.savingsVsPetrol)} vs petrol).`,
      nearest: `Nearest stations in ${scopeLabel}${filterNote}: ${lead.name} is ${lead.eta.roadKm} km away (${lead.eta.driveMins}m drive, ${lead.waitMins}m wait).`,
      best: `Top Smart Refuel picks in ${scopeLabel}${filterNote}${countNote}: ${lead.name} scores ${lead.scoreInfo.score}/100 (${lead.scoreInfo.reasonTag} — ${lead.pressureBar} bar, ${lead.waitMins}m wait, ₹${lead.pricePerKg.toFixed(2)}/kg).`,
    },
    hi: {
      route: `${scopeLabel} रूट पर (+${maxDetourKm} किमी डिटूर में) ${ranked.length} खुले स्टेशन मिले। सबसे अच्छा: ${lead.name} (+${lead.corridor?.detourKm ?? 0} किमी, स्कोर ${lead.scoreInfo.score})।`,
      pressure: `${scopeLabel}${filterNote} में टॉप ${top.length} हाई-प्रेशर स्टेशन: ${lead.name} (${lead.pressureBar} बार, ${lead.scoreInfo.fillInfo.fillPercent}% फिल, ${lead.waitMins} मिनट वेट)।`,
      queue: `${scopeLabel}${filterNote} में सबसे कम कतार: ${lead.name} पर सिर्फ ${lead.waitMins} मिनट वेट (कुल ${lead.scoreInfo.totalTimeMins} मिनट, स्कोर ${lead.scoreInfo.score})।`,
      cheapest: `${scopeLabel}${filterNote} में सबसे सस्ती CNG: ${lead.name} (₹${lead.pricePerKg.toFixed(2)}/kg, ${tankSizeKg}kg टैंक ₹${Math.round(lead.tankEstimate.fullTankCost)}, बचत ₹${Math.round(lead.tankEstimate.savingsVsPetrol)})।`,
      nearest: `${scopeLabel}${filterNote} में सबसे नजदीकी स्टेशन: ${lead.name} (${lead.eta.roadKm} किमी, ${lead.eta.driveMins} मिनट ड्राइव)।`,
      best: `${scopeLabel}${filterNote} में टॉप स्मार्ट रिफ्यूल स्टेशन: ${lead.name} (स्कोर ${lead.scoreInfo.score}/100 — ${lead.pressureBar} बार, ${lead.waitMins} मिनट वेट, ₹${lead.pricePerKg.toFixed(2)}/kg)।`,
    },
    mr: {
      route: `${scopeLabel} मार्गावर (+${maxDetourKm} किमी डिटूरमध्ये) ${ranked.length} स्टेशन्स सापडली. सर्वोत्तम: ${lead.name} (+${lead.corridor?.detourKm ?? 0} किमी, स्कोअर ${lead.scoreInfo.score}).`,
      pressure: `${scopeLabel}${filterNote} मधील टॉप ${top.length} हाय-प्रेशर स्टेशन्स: ${lead.name} (${lead.pressureBar} बार, ${lead.scoreInfo.fillInfo.fillPercent}% फिल, ${lead.waitMins} मि. रांग).`,
      queue: `${scopeLabel}${filterNote} मधील सर्वात कमी रांग: ${lead.name} येथे फक्त ${lead.waitMins} मि. रांग (एकूण ${lead.scoreInfo.totalTimeMins} मि., स्कोअर ${lead.scoreInfo.score}).`,
      cheapest: `${scopeLabel}${filterNote} मधील सर्वात स्वस्त CNG: ${lead.name} (₹${lead.pricePerKg.toFixed(2)}/kg, ${tankSizeKg}kg टँक ₹${Math.round(lead.tankEstimate.fullTankCost)}, बचत ₹${Math.round(lead.tankEstimate.savingsVsPetrol)}).`,
      nearest: `${scopeLabel}${filterNote} मधील सर्वात जवळचे स्टेशन: ${lead.name} (${lead.eta.roadKm} किमी, ${lead.eta.driveMins} मि. ड्राइव्ह).`,
      best: `${scopeLabel}${filterNote} मधील सर्वोत्तम स्मार्ट रिफ्यूल स्टेशन्स: ${lead.name} (स्कोअर ${lead.scoreInfo.score}/100 — ${lead.pressureBar} बार, ${lead.waitMins} मि. रांग, ₹${lead.pricePerKg.toFixed(2)}/kg).`,
    },
  }

  const localizedSet = summaryMap[activeLang] ?? summaryMap.en
  return {
    intent,
    text: localizedSet[intent] ?? localizedSet.best,
    recommendations: top,
  }
}
