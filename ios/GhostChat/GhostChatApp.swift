import SwiftUI
import WebKit
import UIKit

@main
struct GhostChatApp: App {
    var body: some Scene {
        WindowGroup {
            GhostChatView()
                .preferredColorScheme(.dark)
        }
    }
}

struct GhostChatView: View {
    var body: some View {
        GhostChatWebView()
            .ignoresSafeArea(edges: .bottom)
            .background(Color(red: 3/255, green: 8/255, blue: 23/255))
    }
}

struct GhostChatWebView: UIViewRepresentable {
    private let appURL = URL(string: "https://ghost-chat-pr-103.onrender.com")!

    func makeUIView(context: Context) -> WKWebView {
        let configuration = WKWebViewConfiguration()
        configuration.websiteDataStore = .default()
        configuration.allowsInlineMediaPlayback = true

        let webView = WKWebView(frame: .zero, configuration: configuration)
        webView.backgroundColor = UIColor(red: 3/255, green: 8/255, blue: 23/255, alpha: 1)
        webView.isOpaque = false
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        webView.navigationDelegate = context.coordinator
        webView.load(URLRequest(url: appURL, cachePolicy: .useProtocolCachePolicy, timeoutInterval: 30))
        return webView
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {}

    func makeCoordinator() -> Coordinator { Coordinator() }

    final class Coordinator: NSObject, WKNavigationDelegate {
        func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
                     decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            guard let url = navigationAction.request.url else {
                decisionHandler(.cancel)
                return
            }
            if url.scheme == "https" && url.host == "ghost-chat-pr-103.onrender.com" {
                decisionHandler(.allow)
            } else if navigationAction.navigationType == .linkActivated,
                      ["https", "mailto"].contains(url.scheme?.lowercased() ?? "") {
                UIApplication.shared.open(url)
                decisionHandler(.cancel)
            } else {
                decisionHandler(.cancel)
            }
        }
    }
}
