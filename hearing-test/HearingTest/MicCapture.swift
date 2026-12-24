import AVFoundation
import Speech

enum MicChoice: String, CaseIterable, Identifiable {
    case earphones = "Earphones"
    case phone = "Phone"
    var id: String { rawValue }
}

struct HearingError: LocalizedError {
    let message: String
    init(_ message: String) { self.message = message }
    var errorDescription: String? { message }
}

/// Reads the microphone and hands audio to the transcriber. Audio is never stored.
/// Kept off the main actor because the audio callback runs on its own thread.
final class MicCapture: @unchecked Sendable {
    let engine = AVAudioEngine()
    private let outputFormat: AVAudioFormat
    private let continuation: AsyncStream<AnalyzerInput>.Continuation
    private var converter: AVAudioConverter?

    init(outputFormat: AVAudioFormat, continuation: AsyncStream<AnalyzerInput>.Continuation) {
        self.outputFormat = outputFormat
        self.continuation = continuation
    }

    /// Points the iPhone at the chosen mic.
    static func selectMic(_ choice: MicChoice) throws {
        let session = AVAudioSession.sharedInstance()
        let options: AVAudioSession.CategoryOptions = choice == .earphones
            ? [.allowBluetoothHFP, .bluetoothHighQualityRecording]
            : []
        try session.setCategory(.playAndRecord, mode: .default, options: options)
        try session.setActive(true)

        let inputs = session.availableInputs ?? []
        let wanted = inputs.first { input in
            choice == .phone ? input.portType == .builtInMic : input.portType != .builtInMic
        }
        guard let wanted else {
            throw HearingError(choice == .earphones
                ? "No earphone mic found. Connect your earphones and try again."
                : "The phone's mic isn't available.")
        }
        try session.setPreferredInput(wanted)
    }

    /// The mic the iPhone is really using, which can differ from the one chosen.
    static var currentMicName: String {
        AVAudioSession.sharedInstance().currentRoute.inputs.first?.portName ?? "Unknown mic"
    }

    func start() throws {
        let input = engine.inputNode
        input.removeTap(onBus: 0)
        let format = input.outputFormat(forBus: 0)
        guard format.sampleRate > 0, format.channelCount > 0 else {
            throw HearingError("The mic isn't ready. Try again.")
        }
        input.installTap(onBus: 0, bufferSize: 4096, format: format) { [weak self] buffer, _ in
            self?.send(buffer)
        }
        engine.prepare()
        try engine.start()
    }

    func stop() {
        engine.inputNode.removeTap(onBus: 0)
        engine.stop()
        continuation.finish()
    }

    private func send(_ buffer: AVAudioPCMBuffer) {
        if converter?.inputFormat != buffer.format {
            converter = AVAudioConverter(from: buffer.format, to: outputFormat)
            converter?.primeMethod = .none
        }
        guard let converter else { return }

        let ratio = outputFormat.sampleRate / buffer.format.sampleRate
        let capacity = AVAudioFrameCount((Double(buffer.frameLength) * ratio).rounded(.up)) + 16
        guard let output = AVAudioPCMBuffer(pcmFormat: outputFormat, frameCapacity: capacity) else { return }

        var used = false
        var error: NSError?
        let status = converter.convert(to: output, error: &error) { _, inputStatus in
            if used {
                inputStatus.pointee = .noDataNow
                return nil
            }
            used = true
            inputStatus.pointee = .haveData
            return buffer
        }
        if status != .error, output.frameLength > 0 {
            continuation.yield(AnalyzerInput(buffer: output))
        }
    }
}
