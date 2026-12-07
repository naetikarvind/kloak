import SwiftUI
import UIKit

public struct GeneratorView: View {
    @State private var length: Double = 20
    @State private var includeUpper: Bool = true
    @State private var includeNumbers: Bool = true
    @State private var includeSymbols: Bool = true
    @State private var generated: String = ""
    @State private var copied: Bool = false

    public var body: some View {
        NavigationStack {
            VStack(spacing: 20) {
                VStack(alignment: .leading, spacing: 12) {
                    Text("GENERATED PASSWORD")
                        .font(.caption2.bold())
                        .foregroundColor(.secondary)
                    Text(generated)
                        .font(.system(.title3, design: .monospaced).bold())
                        .textSelection(.enabled)
                        .frame(maxWidth: .infinity, alignment: .leading)

                    HStack(spacing: 12) {
                        Button(action: regenerate) {
                            Label("Regenerate", systemImage: "arrow.clockwise")
                                .frame(maxWidth: .infinity)
                                .padding(.vertical, 12)
                                .background(Color.white.opacity(0.08))
                                .clipShape(RoundedRectangle(cornerRadius: 10))
                        }
                        Button(action: {
                            UIPasteboard.general.string = generated
                            copied = true
                            DispatchQueue.main.asyncAfter(deadline: .now() + 1.8) { copied = false }
                        }) {
                            Label(copied ? "Copied" : "Copy", systemImage: copied ? "checkmark" : "doc.on.doc")
                                .frame(maxWidth: .infinity)
                                .padding(.vertical, 12)
                                .background(KloakTheme.purpleAccent)
                                .foregroundColor(.white)
                                .clipShape(RoundedRectangle(cornerRadius: 10))
                        }
                    }
                }
                .padding(16)
                .kloakCard()

                VStack(spacing: 14) {
                    HStack {
                        Text("Length")
                        Spacer()
                        Text("\(Int(length))")
                            .font(.headline.monospacedDigit())
                    }
                    Slider(value: $length, in: 10...48, step: 1) { _ in regenerate() }
                    Toggle("Uppercase (A-Z)", isOn: $includeUpper)
                    Toggle("Numbers (0-9)", isOn: $includeNumbers)
                    Toggle("Symbols (!@#$%)", isOn: $includeSymbols)
                }
                .padding(16)
                .kloakCard()
                .onChange(of: includeUpper) { _, _ in regenerate() }
                .onChange(of: includeNumbers) { _, _ in regenerate() }
                .onChange(of: includeSymbols) { _, _ in regenerate() }

                Spacer()
            }
            .padding(16)
            .background(KloakTheme.obsidianBg.ignoresSafeArea())
            .navigationTitle("Generator")
            .onAppear { regenerate() }
        }
    }

    private func regenerate() {
        var charset = Array("abcdefghijkmnopqrstuvwxyz")
        if includeUpper { charset += Array("ABCDEFGHJKLMNPQRSTUVWXYZ") }
        if includeNumbers { charset += Array("23456789") }
        if includeSymbols { charset += Array("!@#$%^&*-_=+") }
        let count = Int(length)
        var chars: [Character] = []
        for _ in 0..<count {
            var byte: UInt8 = 0
            _ = SecRandomCopyBytes(kSecRandomDefault, 1, &byte)
            chars.append(charset[Int(byte) % charset.count])
        }
        generated = String(chars)
        copied = false
    }
}
