import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ASSISTANT_UI_COPY,
  LOCALE_MAP,
  computeAssistantReply,
  getSpeechRecognitionClass,
  hasSpeechSynthesisSupport,
} from '../lib/assistantEngine.js'
import {
  formatTankSavingsLabel,
  getPressureToneClass,
  getWaitToneClass,
} from '../lib/formatting.js'

export default function AssistantDrawer({
  isOpen,
  onClose,
  allStations = [],
  visibleStations = null,
  selectedCity = 'All',
  corridorMode = false,
  nearbyMode = false,
  userLocation,
  startPoint,
  destinationPoint,
  maxDetourKm = 12,
  tankSizeKg = 10,
  priceAverages = null,
  bookings = [],
  onSelectStation,
  onOpenDetails,
  onBookSlot,
  onOpenBookings,
}) {
  const [lang, setLang] = useState('en')
  const [input, setInput] = useState('')
  const [readAloud, setReadAloud] = useState(() => hasSpeechSynthesisSupport())
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [isListening, setIsListening] = useState(false)
  const [interimTranscript, setInterimTranscript] = useState('')
  const [finalTranscript, setFinalTranscript] = useState('')
  const [voiceError, setVoiceError] = useState('')
  const [messages, setMessages] = useState(() => [
    {
      id: 'welcome',
      role: 'assistant',
      lang: 'en',
      intent: 'welcome',
      text: ASSISTANT_UI_COPY.en.welcome,
      recommendations: [],
    },
  ])

  const endRef = useRef(null)
  const recognitionRef = useRef(null)
  const copy = ASSISTANT_UI_COPY[lang] ?? ASSISTANT_UI_COPY.en
  const speechRecognitionSupported = Boolean(getSpeechRecognitionClass())
  const speechSynthesisSupported = hasSpeechSynthesisSupport()
  const activeLocale = LOCALE_MAP[lang] ?? 'en-IN'

  const stopSpeaking = () => {
    try {
      if (hasSpeechSynthesisSupport()) {
        window.speechSynthesis.cancel()
      }
    } catch {
      // Ignore synthesis errors
    }
    setIsSpeaking(false)
  }

  const speakText = (textToSpeak, targetLang = lang) => {
    if (!textToSpeak || !hasSpeechSynthesisSupport()) return
    const locale = LOCALE_MAP[targetLang] ?? 'en-IN'
    try {
      window.speechSynthesis.cancel()
      const utterance = new window.SpeechSynthesisUtterance(textToSpeak)
      utterance.lang = locale
      utterance.rate = 1

      const voices = window.speechSynthesis.getVoices?.() ?? []
      const baseLang = locale.split('-')[0].toLowerCase()
      const matchedVoice =
        voices.find((v) => v.lang?.toLowerCase() === locale.toLowerCase()) ??
        voices.find((v) => v.lang?.toLowerCase().startsWith(baseLang))
      if (matchedVoice) {
        utterance.voice = matchedVoice
      }

      utterance.onstart = () => setIsSpeaking(true)
      utterance.onend = () => setIsSpeaking(false)
      utterance.onerror = () => setIsSpeaking(false)
      window.speechSynthesis.speak(utterance)
    } catch {
      setIsSpeaking(false)
    }
  }

  const stopListening = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop()
      } catch {
        // Ignore stop errors
      }
      recognitionRef.current = null
    }
    setIsListening(false)
  }

  useEffect(() => {
    if (!isOpen) {
      stopListening()
      stopSpeaking()
      return undefined
    }

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.()
    }
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort()
        } catch {
          // Ignore abort errors
        }
        recognitionRef.current = null
      }
      try {
        if (hasSpeechSynthesisSupport()) {
          window.speechSynthesis.cancel()
        }
      } catch {
        // Ignore cancel errors
      }
    }
  }, [isOpen, onClose])

  useEffect(() => {
    stopSpeaking()
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].id === 'welcome') {
        return [{ ...prev[0], lang, text: (ASSISTANT_UI_COPY[lang] ?? ASSISTANT_UI_COPY.en).welcome }]
      }
      return prev
    })
  }, [lang])

  useEffect(() => {
    if (isOpen) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages, isOpen])

  const buildRecommendationAnswer = useMemo(() => {
    return (queryText, forcedIntent = null, activeLang = lang) =>
      computeAssistantReply({
        queryText,
        forcedIntent,
        activeLang,
        allStations,
        visibleStations,
        selectedCity,
        corridorMode,
        nearbyMode,
        userLocation,
        startPoint,
        destinationPoint,
        maxDetourKm,
        tankSizeKg,
        priceAverages,
        bookings,
      })
  }, [
    lang,
    selectedCity,
    corridorMode,
    nearbyMode,
    allStations,
    visibleStations,
    userLocation,
    startPoint,
    destinationPoint,
    maxDetourKm,
    tankSizeKg,
    priceAverages,
    bookings,
  ])

  const submitQuery = (text, forcedIntent = null) => {
    const trimmed = String(text ?? '').trim()
    if (!trimmed) return

    const userMsg = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    }

    const answer = buildRecommendationAnswer(trimmed, forcedIntent, lang)
    const msgCopy = ASSISTANT_UI_COPY[lang] ?? ASSISTANT_UI_COPY.en
    const spokenText = msgCopy.formatSpoken(answer.recommendations, answer.text)

    const botMsg = {
      id: `a-${Date.now() + 1}`,
      role: 'assistant',
      lang,
      spokenText,
      ...answer,
    }

    setMessages((prev) => [...prev, userMsg, botMsg])
    setInput('')

    if (readAloud && speechSynthesisSupported) {
      speakText(spokenText, lang)
    }
  }

  const handleToggleListening = () => {
    const Recognition = getSpeechRecognitionClass()
    if (!Recognition) {
      setVoiceError(copy.voiceUnsupported)
      return
    }

    if (isListening) {
      stopListening()
      return
    }

    stopSpeaking()
    setVoiceError('')
    setInterimTranscript('')
    setFinalTranscript('')

    try {
      const recognition = new Recognition()
      recognition.lang = activeLocale
      recognition.interimResults = true
      recognition.maxAlternatives = 1
      recognition.continuous = false

      let latestFinal = ''

      recognition.onstart = () => setIsListening(true)

      recognition.onresult = (event) => {
        let interim = ''
        let finalText = ''

        for (let i = 0; i < event.results.length; i += 1) {
          const result = event.results[i]
          const transcript = result[0]?.transcript ?? ''
          if (result.isFinal) {
            finalText += transcript
          } else {
            interim += transcript
          }
        }

        if (interim) {
          setInterimTranscript(interim.trim())
        }
        if (finalText.trim()) {
          latestFinal = finalText.trim()
          setFinalTranscript(latestFinal)
          setInterimTranscript('')
          setInput(latestFinal)
        }
      }

      recognition.onerror = (event) => {
        setIsListening(false)
        recognitionRef.current = null
        if (event?.error && event.error !== 'aborted') {
          setVoiceError(`${copy.micErrorPrefix} ${event.error}`)
        }
      }

      recognition.onend = () => {
        setIsListening(false)
        recognitionRef.current = null
        if (latestFinal) {
          submitQuery(latestFinal)
        }
      }

      recognitionRef.current = recognition
      recognition.start()
    } catch (err) {
      setIsListening(false)
      recognitionRef.current = null
      setVoiceError(err?.message || copy.voiceUnsupported)
    }
  }

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-[1050] flex justify-end bg-slate-900/35 cng-animate-backdrop"
      onClick={onClose}
    >
      <aside
        className="w-full max-w-md h-full bg-white/90 backdrop-blur-lg border-l border-white/80 ring-1 ring-emerald-100/70 shadow-2xl flex flex-col text-slate-900 cng-animate-drawer"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="border-b border-emerald-100 px-4 py-3.5 bg-gradient-to-r from-emerald-50/75 via-white to-green-50/50">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900">{copy.title}</h2>
              <p className="text-[11px] text-slate-500 mt-0.5">{copy.subtitle}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              {copy.close}
            </button>
          </div>

          {/* Language Switcher + Read Aloud & Stop Controls */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {[
                { code: 'en', label: 'English' },
                { code: 'hi', label: 'हिंदी' },
                { code: 'mr', label: 'मराठी' },
              ].map((item) => (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => setLang(item.code)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                    lang === item.code
                      ? 'border-emerald-600 bg-emerald-600 text-white'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              {isSpeaking && (
                <button
                  type="button"
                  onClick={stopSpeaking}
                  className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100 transition-colors"
                >
                  ■ {copy.stopSpeaking}
                </button>
              )}
              <button
                type="button"
                disabled={!speechSynthesisSupported}
                onClick={() => {
                  const next = !readAloud
                  setReadAloud(next)
                  if (!next) stopSpeaking()
                }}
                title={speechSynthesisSupported ? activeLocale : copy.ttsUnsupported}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                  readAloud && speechSynthesisSupported
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                    : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-100'
                }`}
              >
                {speechSynthesisSupported
                  ? readAloud
                    ? copy.readAloudOn
                    : copy.readAloudOff
                  : copy.readAloudOff}
              </button>
            </div>
          </div>

          {/* Quick-Prompt Chips */}
          <div className="mt-3 flex flex-wrap gap-1.5">
            {copy.quickPrompts.map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={() => submitQuery(chip.label, chip.id)}
                className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700 hover:bg-emerald-100 transition-colors"
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-emerald-50/20">
          {messages.map((msg) => {
            const msgCopy = ASSISTANT_UI_COPY[msg.lang] ?? copy
            if (msg.role === 'user') {
              return (
                <div key={msg.id} className="flex justify-end">
                  <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-emerald-600 px-3.5 py-2 text-xs font-medium text-white shadow-xs">
                    {msg.text}
                  </div>
                </div>
              )
            }

            return (
              <div key={msg.id} className="space-y-2">
                <div className="max-w-[95%] rounded-2xl rounded-bl-sm border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-800 shadow-xs space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <span>{msg.text}</span>
                    {speechSynthesisSupported && (msg.spokenText || msg.text) && (
                      <button
                        type="button"
                        onClick={() => speakText(msg.spokenText || msg.text, msg.lang || lang)}
                        className="shrink-0 rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        🔊 {msgCopy.listenMsg}
                      </button>
                    )}
                  </div>
                  {msg.showBookingsAction && onOpenBookings && (
                    <button
                      type="button"
                      onClick={onOpenBookings}
                      className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100"
                    >
                      {msgCopy.viewBookings}
                    </button>
                  )}
                  {msg.showQuickSuggestions && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {msgCopy.quickPrompts.map((chip) => (
                        <button
                          key={`suggest-${msg.id}-${chip.id}`}
                          type="button"
                          onClick={() => submitQuery(chip.label, chip.id)}
                          className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-800 hover:bg-emerald-100 transition-colors"
                        >
                          {chip.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {msg.recommendations?.length > 0 && (
                  <div className="space-y-2 pl-1">
                    {msg.recommendations.map((station) => (
                      <div
                        key={station.id}
                        className="rounded-xl border border-slate-200 bg-white p-3 text-xs shadow-sm transition-all duration-200 hover:border-emerald-300 hover:shadow-md"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-semibold text-slate-900">{station.name}</div>
                            <div className="text-[11px] text-slate-500">
                              {station.city} • {station.operator}
                              {station.bookedSlotCount > 0 && (
                                <span className="ml-1.5 text-amber-700 font-medium">
                                  • {station.bookedSlotCount} {msgCopy.bookedSuffix}
                                </span>
                              )}
                            </div>
                          </div>
                          <span className="shrink-0 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                            {msgCopy.scoreLabel}: {station.scoreInfo.score}
                          </span>
                        </div>

                        <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-slate-600">
                          <span className="font-semibold text-slate-900">
                            ₹{station.pricePerKg.toFixed(2)}/kg
                          </span>
                          <span className={`font-medium ${getPressureToneClass(station.pressureBar)}`}>
                            {station.pressureBar} {msgCopy.pressureUnit} ({station.scoreInfo.fillInfo.fillPercent}%)
                          </span>
                          <span className={`font-medium ${getWaitToneClass(station.waitMins)}`}>
                            {station.waitMins} {msgCopy.waitUnit}
                          </span>
                          {msg.intent === 'route' && station.corridor ? (
                            <span className="font-medium text-emerald-700">
                              +{station.corridor.detourKm} {msgCopy.detourUnit}
                            </span>
                          ) : msg.intent === 'nearest' ? (
                            <span className="font-medium text-emerald-700">
                              {station.eta.roadKm} {msgCopy.driveUnit}
                            </span>
                          ) : (
                            <span className="font-medium text-emerald-700">
                              {Math.round(station.tankEstimate.savingsVsPetrol) > 0
                                ? `${msgCopy.savePrefix} ₹${Math.round(station.tankEstimate.savingsVsPetrol)}`
                                : formatTankSavingsLabel(station.tankEstimate)}
                            </span>
                          )}
                        </div>

                        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                          <a
                            href={station.mapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                          >
                            {msgCopy.navigate}
                          </a>
                          {onBookSlot && station.status !== 'Maintenance' && station.activeNozzles > 0 && (
                            <button
                              type="button"
                              onClick={() => onBookSlot(station)}
                              className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100"
                            >
                              {msgCopy.bookSlot}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onSelectStation?.(station.id)}
                            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                          >
                            {msgCopy.showOnMap}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onSelectStation?.(station.id)
                              onOpenDetails?.(station)
                            }}
                            className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                          >
                            {msgCopy.details}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
          <div ref={endRef} />
        </div>

        {/* Voice Listening / Transcript Preview / Fallback Notice */}
        {(isListening || interimTranscript || finalTranscript || voiceError || !speechRecognitionSupported) && (
          <div className="border-t border-slate-200 bg-slate-50 px-3 py-2 text-[11px] space-y-1">
            {isListening && (
              <div className="flex items-center justify-between gap-2 text-rose-700 font-semibold">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-rose-600 animate-ping" />
                  {copy.micListening} ({activeLocale})
                </span>
                <button
                  type="button"
                  onClick={stopListening}
                  className="rounded border border-rose-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-rose-700 hover:bg-rose-50"
                >
                  {copy.stopSpeaking}
                </button>
              </div>
            )}
            {interimTranscript && (
              <div className="text-slate-700">
                <span className="font-semibold text-slate-500">{copy.interimPrefix} </span>
                <span className="italic">{interimTranscript}</span>
              </div>
            )}
            {!interimTranscript && finalTranscript && (
              <div className="text-emerald-700">
                <span className="font-semibold">{copy.finalPrefix} </span>
                <span>{finalTranscript}</span>
              </div>
            )}
            {voiceError && <div className="text-amber-700 font-medium">{voiceError}</div>}
            {!speechRecognitionSupported && !voiceError && (
              <div className="text-slate-500">{copy.voiceUnsupported}</div>
            )}
          </div>
        )}

        {/* Input Form with Push-to-Talk Microphone */}
        <form
          onSubmit={(e) => {
            e.preventDefault()
            submitQuery(input)
          }}
          className="border-t border-slate-200 p-3 bg-white flex items-center gap-2"
        >
          <button
            type="button"
            disabled={!speechRecognitionSupported}
            onClick={handleToggleListening}
            title={
              speechRecognitionSupported
                ? `${copy.micReady} (${activeLocale})`
                : copy.voiceUnsupported
            }
            aria-label={isListening ? copy.micListening : copy.micReady}
            className={`shrink-0 inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors disabled:opacity-45 disabled:cursor-not-allowed ${
              isListening
                ? 'border-rose-300 bg-rose-600 text-white animate-pulse'
                : 'border-slate-300 bg-slate-50 text-slate-800 hover:bg-slate-100'
            }`}
          >
            <span>🎙️</span>
            <span className="hidden sm:inline">
              {!speechRecognitionSupported
                ? copy.micUnavailable
                : isListening
                  ? copy.micListening
                  : copy.micReady}
            </span>
          </button>

          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={copy.placeholder}
            className="flex-1 min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none"
          />
          <button
            type="submit"
            className="shrink-0 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors"
          >
            {copy.send}
          </button>
        </form>
      </aside>
    </div>
  )
}
