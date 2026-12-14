import { isFilled } from "@prismicio/client";
import { PrismicNextLink } from "@prismicio/next";
import type { SettingsDocument } from "../../prismicio-types";
import { HeaderShrink } from "./HeaderShrink";
import { Logo } from "./Logo";
import { withCool } from "./CoolAndGood";
import { EggTrigger } from "./chaos/EggTrigger";
import { LanguageSwitcher } from "./chaos/LanguageSwitcher";

const FALLBACK_MARQUEE = [
  "NEW ALBUM NEVER",
  "NOW 40% MORE DISTORTION",
  "LOUD SINCE FOREVER",
  "NICK HAS LOST ANOTHER PICK",
  "TRY TYPING SOMETHING",
];

export function Header({ settings }: { settings: SettingsDocument | null }) {
  const title = settings?.data.site_title || "MRS";
  const marquee = settings?.data.marquee.map((item) => item.text).filter((text) => text) ?? [];
  const items = marquee.length > 0 ? marquee : FALLBACK_MARQUEE;

  return (
    <header className="site-header">
      <HeaderShrink />
      <div className="header-row">
        <Logo title={title} image={settings?.data.logo} />
        {settings?.data.tagline ? (
          <p className="tagline">
            <EggTrigger egg="desert">{settings.data.tagline}</EggTrigger>
          </p>
        ) : null}
        <nav>
          <ul>
            {settings?.data.navigation.filter(isFilled.link).map((link) => (
              <li key={link.key ?? link.text}>
                <PrismicNextLink field={link} />
              </li>
            ))}
          </ul>
        </nav>
        <LanguageSwitcher
          signOff={settings?.data.sign_off ?? ""}
          languages={
            settings?.data.languages?.flatMap(({ code, label, name, phrase, slop_mode }) =>
              code && phrase
                ? [
                    {
                      code,
                      phrase,
                      label: label || code.toUpperCase(),
                      name: name || code,
                      slop: slop_mode,
                    },
                  ]
                : [],
            ) ?? []
          }
        />
      </div>
      <div className="marquee" aria-hidden="true">
        <div className="marquee-track">
          {[...items, ...items, ...items].map((text, i) => (
            <span key={i}>★ {withCool(text ?? "")} </span>
          ))}
        </div>
      </div>
    </header>
  );
}
