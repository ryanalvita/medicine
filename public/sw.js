// Minimal service worker so the site can be installed to the home screen. It caches nothing: every
// request goes to the network, so the log always shows current data.
self.addEventListener("fetch", () => {});
