export default function OfflinePage() {
  return (
    <div className="stack stack-6">
      <h1 className="title">You are offline</h1>
      <p className="muted">
        The server could not be reached. Your saved progress is still available; reconnect to the
        company network or VPN to sync and generate new content.
      </p>
      <div>
        {/* A full reload is intentional: the precache can serve the app shell offline. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a className="btn" href="/">
          Try again
        </a>
      </div>
    </div>
  );
}
