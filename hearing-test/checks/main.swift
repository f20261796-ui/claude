// Run on a Mac: swiftc HearingTest/PlanDetector.swift checks/main.swift -o /tmp/checks && /tmp/checks
let plans = [
    "Let's go on a picnic at 5.", "let\u{2019}s go on a picnic at five", "Do you want to get dinner tonight?",
    "Are you free tomorrow?", "Shall we meet at 6:30?", "How about coffee around 4 PM?",
    "Wanna watch a movie on Saturday?", "Can we study at half past seven?",
    "We should play football this evening", "Want to grab lunch at noon?",
    "How about coffee around 4?", "Want to watch a movie on Saturday?", "Let's leave at 8 in the morning.",
]
let notPlans = [
    "I ate at five.", "Let's go!", "The bus was late today.", "What about the red one?",
    "I scored 5 out of 10.", "Let's look at five people.", "It's raining.",
]
var failed = 0
for s in plans where !PlanDetector.soundsLikePlan(s) { failed += 1; print("MISSED:", s) }
for s in notPlans where PlanDetector.soundsLikePlan(s) { failed += 1; print("FALSE ALARM:", s) }
print("\(plans.count + notPlans.count - failed) of \(plans.count + notPlans.count) correct")
if failed > 0 { fatalError("plan checks failed") }
