# GhostChat on iPhone — installation status

**There is no verified native iOS build or App Store / TestFlight download link in this repository yet.** The Android APK cannot be installed on an iPhone.

## Web app / Home Screen option

The web project contains a PWA manifest and an iOS installation-help route. Once the actual public GhostChat web-app HTTPS URL is confirmed and deployed, the iPhone install guide is intended to be available at:

`https://YOUR-PUBLIC-GHOSTCHAT-WEB-HOST/?install=1&platform=ios`

Replace the placeholder with the verified public web-app host. Do not use the Render signaling-server URL unless it is confirmed to serve the actual GhostChat web interface; the signaling endpoint alone is not an iOS download.

On iPhone, the user can open the deployed web app in Safari, use Share, choose Add to Home Screen, and confirm. This installs a Home Screen shortcut/PWA, not a signed native iOS app. The exact experience depends on the deployed PWA assets and current iOS support.

## Native iOS release still required

A native iOS download requires an iOS target, Apple signing/provisioning, an Apple Developer account, and distribution through TestFlight or the App Store. None of those release artifacts or links are verified here.

Do not publish an iOS download button until the public web URL or a working TestFlight/App Store listing has been verified.
