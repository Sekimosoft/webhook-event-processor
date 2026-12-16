"use client";
import { useState } from "react";
import { HomePage } from "@/components/HomePage";
import { useLocale } from "@/lib/locale-context";
import { LanguageToggle } from "@/components/LanguageToggle";
import Workspace from "./Workspace";
import "./workbench.css";

export default function Page() {
  const { locale } = useLocale();
  const [classic, setClassic] = useState(false);
  if (locale === "ja" || classic)
    return (
      <>
        <div className="bench">
          <button onClick={() => setClassic(false)} hidden={locale === "ja"}>
            ← Business workspace
          </button>
        </div>
        <HomePage />
      </>
    );
  return (
    <main className="bench">
      <nav>
        <b>
          <span className="logo">S</span> Sekimosoft / Operations
        </b>
        <div className="bar">
          <button className="light" onClick={() => setClassic(true)}>
            API walkthrough
          </button>
          <LanguageToggle />
        </div>
      </nav>
      <header>
        <small>INTERACTIVE DEMO　 /　 V2</small>
        <h1>Webhook Event Processor</h1>
        <p>
          Load a batch, process it twice to test duplicate detection, then retry
          a failed event.
        </p>
        <div className="bar">
          <strong>Synthetic data only</strong>
          <strong>Mock handlers</strong>
          <strong>Browser-local storage</strong>
        </div>
      </header>
      <p className="hint">
        Use fictional data only. Local changes survive a normal browser restart
        on this device. Clearing site data or closing a private session removes
        them. No shared database or sync. The API walkthrough is separate.
        Routes and timelines are local. API walkthrough data can reset on server
        restart.
      </p>
      <Workspace />
      <footer>
        <a href="https://sekimosoft.com/">← Back to Sekimosoft</a>
        <a href="https://github.com/Sekimosoft/webhook-event-processor">
          GitHub ↗
        </a>
        <a href="https://sekimosoft.com/contact/project">
          Discuss Your Project →
        </a>
      </footer>
    </main>
  );
}
