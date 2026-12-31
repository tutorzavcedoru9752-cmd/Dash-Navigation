import { createRoot } from "react-dom/client";
import App from "./app/App.tsx";
import { isDashAnalyticsEnabled } from "./app/lib/analytics";
import "./styles/index.css";

if (isDashAnalyticsEnabled()) {
  // Set the Vercel Web Analytics queue before loading the first-party script.
  const analyticsWindow = window as Window & {
    va?: (...entry: unknown[]) => void;
    vaq?: unknown[][];
  };
  analyticsWindow.va ??= (...entry) => { (analyticsWindow.vaq ??= []).push(entry); };
  analyticsWindow.va("beforeSend", (event: { url: string }) => {
    const url = new URL(event.url, location.origin);
    return { ...event, url: url.origin + url.pathname };
  });

  const script = document.createElement("script");
  script.src = "/_vercel/insights/script.js";
  script.async = true;
  document.head.append(script);
}

createRoot(document.getElementById("root")!).render(<App />);
