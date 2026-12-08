# 09 · Desktop integration: a bounded native host

[Contents](README.md) · Previous: [Native engine](native-engine.md) · Next: [Browser testing](browser-testing.md)

## 9.1 Architecture

The browser workbench already separates computation from presentation. A desktop host should preserve that separation rather than introducing privileged operations into UI code. Tauri 2 embeds the frontend in the platform webview and invokes the same Rust computational dispatcher used by the parity adapter.

The [host](../src-tauri/src/main.rs) exposes one asynchronous command, native_compute, whose request is a closed typed enumeration. It runs computational work on a blocking-task pool so IPC does not unnecessarily occupy the async runtime. The [frontend bridge](../src/native.ts) detects the desktop environment and reports errors explicitly. Browser mode does not pretend that native IPC is available.

## 9.2 Trust boundaries

The main-window capability grants no filesystem, shell or networking plugin permissions. The configuration restricts scripts and resources through a content security policy. No arbitrary command, filesystem path or network destination appears in the native request enum. A mathematical model is data, not executable code.

A desktop webview is still a security boundary requiring review. Resource limits, dependency audits, origin restrictions and malformed-request tests matter even when the application is offline. No claim of audited production security is made.

## 9.3 Build and run

Install the stable Rust toolchain, Node.js and the platform prerequisites described in [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/). On Windows, this includes the supported C++ build tools and WebView2 runtime. Linux requires the appropriate WebKitGTK and native libraries; macOS requires Xcode command-line tools.

From the root:

~~~sh
npm install
npm run desktop:dev
npm run desktop:build
~~~

The icon command generates platform-specific binary icons from [the SVG source](../assets/app-icon.svg). The desktop build includes the Vite application and offline KaTeX manual. Artifacts are created under the Tauri target bundle directory, depending on platform and build options.

## 9.4 Validation and distribution

The [desktop workflow](../.github/workflows/desktop.yml) defines Windows, Linux and macOS build jobs. Inspect its actual results before claiming installers have been produced. CI compilation and bundling are not runtime smoke tests, signing, notarization or a public release. Unsigned packages may trigger operating-system warnings.

Open the neural laboratory inside the desktop host and run the native trace diagnostic. Compare it with browser mode. The native diagnostic verifies one real IPC operation, not every frontend workflow.

## 9.5 Future work

Move native operations into each eligible editor after differential parity is established, add desktop runtime automation, verify installed packages on representative operating systems, and establish signing/notarization and update procedures. The desktop shell is not a complete Rust rewrite.

[Architecture](architecture.md) · [Native engine](native-engine.md) · [Roadmap](roadmap.md).
