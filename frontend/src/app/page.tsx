"use client";
import { PilotInvite } from "@/components/PilotInvite";
import {useCopy} from "@/lib/workspace-ja";
import { useState } from "react";
import { HomePage } from "@/components/HomePage";
import { useLocale } from "@/lib/locale-context";
import { LanguageToggle } from "@/components/LanguageToggle";
import Workspace from "./Workspace";
import "./workbench.css";

export default function Page() {
  const tr=useCopy();
  const { locale } = useLocale();
  const [classic, setClassic] = useState(false);
  if (classic)
    return (
      <>
        <div className="bench">
          <button onClick={() => setClassic(false)}>
            {tr("← Business workspace")} </button>
        </div>
        <HomePage />
      </>
    );
  return (
    <main className="bench">
      <nav>
        <b>
          <span className="logo">S</span> {tr("Sekimosoft / Operations")} </b>
        <div className="bar">
          <button className="light" onClick={() => setClassic(true)}>
            {tr("API walkthrough")} </button>
          <LanguageToggle />
        </div>
      </nav>
      <header>
        <small>{tr("INTERACTIVE DEMO / V2")}</small>
        <h1>{tr("Webhook Event Processor")}</h1>
        <p>
          {tr("Load a batch, process it twice to test duplicate detection, then retry a failed event.")} </p>
        <div className="bar">
          <strong>{tr("Synthetic data only")}</strong>
          <strong>{tr("Mock handlers")}</strong>
          <strong>{tr("Browser-local storage")}</strong>
        </div>
      </header>
      <p className="hint">
        {tr("Use fictional data only. Local changes survive a normal browser restart on this device. Clearing site data or closing a private session removes them. No shared database or sync. The API walkthrough is separate. Routes and timelines are local. API walkthrough data can reset on server restart.")} </p>
      <Workspace />
      <PilotInvite />
      <footer>
        <a href={locale==="ja"?"https://sekimosoft.com/ja":"https://sekimosoft.com/"}>{tr("← Back to Sekimosoft")}</a>
        <a href="https://github.com/Sekimosoft/webhook-event-processor">
          GitHub ↗
        </a>
        <a href={locale==="ja"?"https://sekimosoft.com/ja/contact/project":"https://sekimosoft.com/contact/project"}>
          {tr("Discuss Your Project →")} </a>
      </footer>
    </main>
  );
}
