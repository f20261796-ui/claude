# Hearing Test (throwaway)

A one-screen iPhone app that answers one question: **can your phone hear someone else well enough to catch "let's go on a picnic at 5"?**

Speech becomes text on the phone. Audio is never saved or sent, and the words disappear when the app closes. It doesn't use Claude or your calendar yet.

Needs an iPhone on iOS 26 or later, and a Mac with Xcode 26 or later. English only.

## Install it

1. Install **Xcode** from the Mac App Store and open it once. If it asks which platforms to install, include iOS.
2. Double-click `HearingTest.xcodeproj`.
3. In Xcode, open **Settings > Apple Accounts** and add your Apple Account. The free one is fine.
4. Click the blue **HearingTest** icon at the top left, then **Signing & Capabilities**, and choose your name under **Team**. If it says the bundle identifier is taken, change a few letters of it.
5. Plug in your iPhone and tap **Trust**. Choose it in the device menu at the top of Xcode.
6. On the iPhone, turn on **Settings > Privacy & Security > Developer Mode**, then restart it. The option appears after you've connected the phone to Xcode.
7. Press **Run** (the triangle) in Xcode.
8. If the iPhone says the developer isn't trusted, go to **Settings > General > VPN & Device Management**, tap your account and trust it. Then press Run again.

The first start downloads Apple's speech model, so be on Wi-Fi. With a free account the app stops opening after 7 days. Press Run again to renew it.

## Run the test

Tell your friend the mic is on. Check the red "Listening on ..." line names the mic you meant to test.

Have your friend stand about a metre away and say the 10 sentences normally. Do it once with each mic, in each place. Keep the phone where you'd really carry it, with the screen locked, then unlock it and read the results.

1. Let's go on a picnic at 5.
2. Are you free tomorrow?
3. Do you want to get dinner tonight?
4. Shall we meet at 6:30?
5. How about coffee around 4?
6. Want to watch a movie on Saturday?
7. Can we study at half past seven?
8. We should play football this evening.
9. Want to grab lunch at noon?
10. Let's leave at 8 in the morning.

Count a sentence if the activity and time are right, even if small words are wrong.

| Place | Earphone mic | Phone mic |
|---|---|---|
| Quiet room | /10 | /10 |
| Outdoors | /10 | /10 |
| Café | /10 | /10 |

**Go ahead with the real app if one mic gets at least 8 of 10 in both the quiet room and outdoors.** Also note any ordinary talk wrongly marked "Sounds like a plan".
