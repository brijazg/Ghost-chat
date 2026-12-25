# GhostChat for iOS

Native SwiftUI application shell for iPhone and iPad. It displays the current GhostChat HTTPS web application inside WKWebView and keeps website data in the standard persistent WKWebView store.

## Build locally (macOS with Xcode)

1. Install Xcode and XcodeGen: `brew install xcodegen`.
2. From the repository root run:
   ```sh
   cd ios
   xcodegen generate
   xcodebuild -project GhostChat.xcodeproj -scheme GhostChat -sdk iphonesimulator -destination 'generic/platform=iOS Simulator' CODE_SIGNING_ALLOWED=NO build
   ```
3. For a device archive, open `ios/GhostChat.xcodeproj` in Xcode, select the correct Apple Developer Team and signing profile, then Archive.

## Important release notes

- Bundle ID: `chat.ghost.app`; confirm it is available and registered to the publishing account before App Store submission.
- The wrapper currently loads `https://ghost-chat-pr-103.onrender.com`. Update this URL when the production domain is finalized.
- This is a native iOS container around the existing hosted web app, not a fully offline native rewrite. The service must be reachable for initial load and server-backed features.
- No signing certificates, provisioning profiles, Apple credentials, or App Store submission are included in this repository.
- Review privacy disclosures, account deletion, encryption claims, and App Store Review Guidelines before submission.

© brijazg-apps
