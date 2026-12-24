import SwiftUI

@main
struct HearingTestApp: App {
    var body: some Scene {
        WindowGroup { ContentView() }
    }
}

struct ContentView: View {
    @State private var listener = Listener()
    @State private var mic = MicChoice.earphones

    var body: some View {
        NavigationStack {
            VStack(spacing: 16) {
                controls
                if let status = listener.status {
                    Text(status)
                        .font(.callout)
                        .foregroundStyle(.secondary)
                        .frame(maxWidth: .infinity, alignment: .leading)
                }
                transcript
            }
            .padding(.horizontal)
            .navigationTitle("Hearing Test")
            .toolbar {
                Button("Clear") { listener.clear() }
                    .disabled(listener.lines.isEmpty)
            }
        }
    }

    private var controls: some View {
        VStack(spacing: 12) {
            Picker("Mic", selection: $mic) {
                ForEach(MicChoice.allCases) { Text($0.rawValue).tag($0) }
            }
            .pickerStyle(.segmented)
            .disabled(listener.state != .stopped)

            Button {
                Task {
                    if listener.state == .listening {
                        await listener.stop()
                    } else {
                        await listener.start(mic: mic)
                    }
                }
            } label: {
                Text(buttonTitle).frame(maxWidth: .infinity)
            }
            .buttonStyle(.borderedProminent)
            .controlSize(.large)
            .tint(listener.state == .listening ? .red : .accentColor)
            .disabled(listener.state == .starting || listener.state == .stopping)

            if listener.state == .listening {
                Label("Listening on \(listener.micName)", systemImage: "mic.fill")
                    .font(.footnote)
                    .foregroundStyle(.red)
            }
        }
    }

    private var buttonTitle: String {
        switch listener.state {
        case .stopped: "Start listening"
        case .starting: "Starting…"
        case .listening: "Stop"
        case .stopping: "Stopping…"
        }
    }

    private var transcript: some View {
        List {
            if !listener.partial.isEmpty {
                Text(listener.partial).foregroundStyle(.secondary)
            }
            ForEach(listener.lines) { line in
                VStack(alignment: .leading, spacing: 4) {
                    Text(line.text)
                    if line.isPlan {
                        Label("Sounds like a plan", systemImage: "calendar")
                            .font(.subheadline.bold())
                            .foregroundStyle(.green)
                    }
                    Text("\(line.time.formatted(date: .omitted, time: .standard)) · \(line.mic)")
                        .font(.caption)
                        .foregroundStyle(.secondary)
                }
            }
        }
        .listStyle(.plain)
    }
}
