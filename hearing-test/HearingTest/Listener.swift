import AVFoundation
import Observation
import Speech

struct HeardLine: Identifiable {
    let id = UUID()
    let time = Date()
    let text: String
    let mic: String
    let isPlan: Bool
}

/// Runs one listening session. Lines live in memory only and vanish when the app closes.
@MainActor
@Observable
final class Listener {
    enum State { case stopped, starting, listening, stopping }

    private(set) var state = State.stopped
    private(set) var lines: [HeardLine] = []
    private(set) var partial = ""
    private(set) var micName = ""
    private(set) var status: String?

    private var capture: MicCapture?
    private var analyzer: SpeechAnalyzer?
    private var resultsTask: Task<Void, Never>?
    private var observers: [NSObjectProtocol] = []

    func clear() { lines = [] }

    func start(mic: MicChoice) async {
        guard state == .stopped else { return }
        state = .starting
        status = nil
        do {
            try await begin(mic: mic)
            state = .listening
            status = nil
        } catch {
            await stop(because: error.localizedDescription)
        }
    }

    func stop(because reason: String? = nil) async {
        guard state == .starting || state == .listening else { return }
        let wasListening = state == .listening
        state = .stopping
        observers.forEach(NotificationCenter.default.removeObserver)
        observers = []
        capture?.stop()
        capture = nil

        if let analyzer {
            if wasListening {
                // Let the last words finish before closing.
                do {
                    try await analyzer.finalizeAndFinishThroughEndOfInput()
                    await resultsTask?.value
                } catch {
                    await analyzer.cancelAndFinishNow()
                }
            } else {
                await analyzer.cancelAndFinishNow()
            }
        }
        resultsTask?.cancel()
        analyzer = nil
        resultsTask = nil
        partial = ""
        try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
        state = .stopped
        status = reason
    }

    private func begin(mic: MicChoice) async throws {
        guard await AVAudioApplication.requestRecordPermission() else {
            throw HearingError("Microphone access is off. Turn it on in Settings > Apps > Hearing Test.")
        }
        guard SpeechTranscriber.isAvailable else {
            throw HearingError("This iPhone can't turn speech into text on the phone itself.")
        }
        var locale = await SpeechTranscriber.supportedLocale(equivalentTo: Locale.current)
        if locale?.language.languageCode?.identifier != "en" {
            locale = await SpeechTranscriber.supportedLocale(equivalentTo: Locale(identifier: "en-US"))
        }
        guard let locale else { throw HearingError("English speech isn't available on this iPhone.") }

        let transcriber = SpeechTranscriber(
            locale: locale,
            transcriptionOptions: [],
            reportingOptions: [.volatileResults],
            attributeOptions: []
        )
        if let download = try await AssetInventory.assetInstallationRequest(supporting: [transcriber]) {
            status = "Downloading Apple's speech model (first time only)…"
            try await download.downloadAndInstall()
        }
        guard let format = await SpeechAnalyzer.bestAvailableAudioFormat(compatibleWith: [transcriber]) else {
            throw HearingError("The speech model isn't ready. Try again in a minute.")
        }

        try MicCapture.selectMic(mic)

        let (stream, continuation) = AsyncStream<AnalyzerInput>.makeStream()
        let analyzer = SpeechAnalyzer(modules: [transcriber])
        let capture = MicCapture(outputFormat: format, continuation: continuation)
        self.analyzer = analyzer
        self.capture = capture

        resultsTask = Task { [weak self] in
            do {
                for try await result in transcriber.results {
                    self?.heard(String(result.text.characters), isFinal: result.isFinal)
                }
            } catch {
                self?.transcriptionFailed(error)
            }
        }
        try await analyzer.start(inputSequence: stream)
        try capture.start()
        micName = MicCapture.currentMicName
        watchForInterruptions(engine: capture.engine)
    }

    private func heard(_ raw: String, isFinal: Bool) {
        let text = raw.trimmingCharacters(in: .whitespacesAndNewlines)
        guard isFinal else {
            partial = text
            return
        }
        partial = ""
        guard !text.isEmpty else { return }
        lines.insert(
            HeardLine(text: text, mic: micName, isPlan: PlanDetector.soundsLikePlan(text)),
            at: 0
        )
    }

    private func transcriptionFailed(_ error: Error) {
        guard state == .listening else { return }
        let message = "Transcription stopped: \(error.localizedDescription)"
        // A separate task, because stop() waits for the results task that called this.
        Task { await self.stop(because: message) }
    }

    private func watchForInterruptions(engine: AVAudioEngine) {
        let center = NotificationCenter.default
        observers.append(center.addObserver(
            forName: AVAudioSession.interruptionNotification, object: nil, queue: nil
        ) { [weak self] note in
            let type = note.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt
            guard type == AVAudioSession.InterruptionType.began.rawValue else { return }
            Task { @MainActor [weak self] in
                await self?.stop(because: "A call or another app took the mic. Tap Start to carry on.")
            }
        })
        // Fires when earphones connect or drop out, which halts the engine.
        observers.append(center.addObserver(
            forName: .AVAudioEngineConfigurationChange, object: engine, queue: nil
        ) { [weak self] _ in
            Task { @MainActor [weak self] in self?.restartMic() }
        })
    }

    private func restartMic() {
        guard let capture else { return }
        do {
            try capture.start()
            micName = MicCapture.currentMicName
        } catch {
            let message = "The mic changed and couldn't restart: \(error.localizedDescription)"
            Task { await self.stop(because: message) }
        }
    }
}
