import Foundation

/// Rough check for "is someone suggesting a plan?".
/// Needs both a suggestion ("let's", "want to", "are you free") and a time.
/// In the real app this only decides what is worth sending on to Claude.
enum PlanDetector {
    private static let suggestion = regex(
        #"\b(let'?s|let us|shall we|should we|we should|we could|can we|could we|do you want to|want to|wanna|how about|what about|are you free|you free|are you around|join (me|us)|meet|come over|up for)\b"#
    )

    private static let hour = #"(1[0-2]|0?[1-9]|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)"#

    private static let time = regex(
        #"\b((at|by|around|about|after|before|till|until)\s+(half past\s+|quarter (past|to)\s+)?"# + hour + #"(?!\s*(%|percent|people|minutes?|rupees|dollars))\b"#
        + #"|([01]?\d|2[0-3]):[0-5]\d"#
        + #"|"# + hour + #"\s*(am|pm|a\.m|p\.m|o'?clock)\b"#
        + #"|(at )?(noon|midnight)\b"#
        + #"|(today|tonight|tomorrow|this (morning|afternoon|evening|weekend)|weekend)\b"#
        + #"|(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b)"#
    )

    static func soundsLikePlan(_ text: String) -> Bool {
        let clean = text.replacingOccurrences(of: "\u{2019}", with: "'")
        return matches(suggestion, clean) && matches(time, clean)
    }

    private static func regex(_ pattern: String) -> NSRegularExpression {
        try! NSRegularExpression(pattern: pattern, options: [.caseInsensitive])
    }

    private static func matches(_ regex: NSRegularExpression, _ text: String) -> Bool {
        regex.firstMatch(in: text, range: NSRange(text.startIndex..., in: text)) != nil
    }
}
