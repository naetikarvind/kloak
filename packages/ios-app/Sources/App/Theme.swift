import SwiftUI

public enum KloakTheme {
    public static let obsidianBg = Color(red: 0.035, green: 0.035, blue: 0.047)
    public static let cardBg = Color(red: 0.09, green: 0.09, blue: 0.115)
    public static let purpleAccent = Color(red: 0.427, green: 0.290, blue: 1.0) // #6D4AFF
    public static let blueAccent = Color(red: 0.20, green: 0.55, blue: 1.0)
    public static let emeraldAccent = Color(red: 0.06, green: 0.72, blue: 0.50)
    public static let amberAccent = Color(red: 0.96, green: 0.62, blue: 0.04)
    public static let roseAccent = Color(red: 0.96, green: 0.25, blue: 0.37)
}

public struct KloakCardModifier: ViewModifier {
    public var cornerRadius: CGFloat = 16
    public func body(content: Content) -> some View {
        content
            .background(KloakTheme.cardBg.opacity(0.92))
            .clipShape(RoundedRectangle(cornerRadius: cornerRadius, style: .continuous))
            .overlay(
                RoundedRectangle(cornerRadius: cornerRadius, style: .continuous)
                    .stroke(Color.white.opacity(0.08), lineWidth: 1)
            )
    }
}

public extension View {
    func kloakCard(cornerRadius: CGFloat = 16) -> some View {
        modifier(KloakCardModifier(cornerRadius: cornerRadius))
    }
}
