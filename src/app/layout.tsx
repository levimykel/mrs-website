import type { Metadata } from "next";
import { Suspense } from "react";
import {
  Bungee,
  Bungee_Shade,
  Comic_Neue,
  Metal_Mania,
  Permanent_Marker,
  Rubik_Wet_Paint,
  Special_Elite,
} from "next/font/google";
import { isFilled, type LinkToMediaField, type RichTextField } from "@prismicio/client";
import { PrismicPreview, getPreviewRef } from "@prismicio/next";
import { repositoryName } from "@/prismicio";
import { getEasterEggs, getSettings } from "@/lib/data";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { ChaosLayer } from "@/components/chaos/ChaosLayer";
import { Shouts } from "@/components/chaos/Shouts";
import { HiddenPick } from "@/components/chaos/HiddenPick";
import { SlopMode } from "@/components/chaos/SlopMode";
import "./globals.css";

const marker = Permanent_Marker({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-marker",
});
const typewriter = Special_Elite({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-typewriter",
});
const wetPaint = Rubik_Wet_Paint({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-wet",
});
const comic = Comic_Neue({
  weight: ["400", "700"],
  subsets: ["latin"],
  variable: "--font-comic",
});
const shade = Bungee_Shade({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-shade",
});
const block = Bungee({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-block",
});
const metal = Metal_Mania({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-metal",
});

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSettings(await getPreviewRef());
  const siteTitle = settings?.data.site_title || "MRS";
  return {
    title: {
      default: settings?.data.meta_title || siteTitle,
      template: `%s | ${siteTitle}`,
    },
    description: settings?.data.meta_description || undefined,
  };
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={[marker, typewriter, wetPaint, comic, shade, block, metal].map((f) => f.variable).join(" ")}
    >
      <body>
        <Suspense fallback={<div className="site-header-fallback">MRS</div>}>
          <SettingsHeader />
        </Suspense>
        <main className="tilt-zone">{children}</main>
        <Suspense>
          <SettingsFooter />
        </Suspense>
        <HiddenPick />
      </body>
      <PrismicPreview repositoryName={repositoryName} />
    </html>
  );
}

async function SettingsHeader() {
  const ref = await getPreviewRef();
  const [settings, easterEggs] = await Promise.all([getSettings(ref), getEasterEggs(ref)]);
  const data = settings?.data;
  return (
    <>
      <Header settings={settings} />
      <ChaosLayer
        labels={{
          mosh: data?.mosh_label ?? "",
          moshMessage: data?.mosh_message ?? "",
          drunk: data?.drunk_label ?? "",
          sober: data?.sober_label ?? "",
          soberOn: data?.sober_on_message ?? "",
          soberOff: data?.sober_off_message ?? "",
        }}
        eggs={
          easterEggs?.data.eggs.flatMap(({ egg, name, messages, sound }) =>
            egg
              ? [
                  {
                    egg,
                    name: name ?? "",
                    messages: messages.map((m) => ("text" in m ? m.text : "")).filter(Boolean),
                    sound: mediaUrl(sound),
                  },
                ]
              : [],
          ) ?? []
        }
        sounds={{
          cheer: mediaUrl(easterEggs?.data.cheer_sound),
          mosh: mediaUrl(data?.mosh_sound),
          yeaaap: mediaUrl(data?.yeaaap_sound),
        }}
      />
      <SlopMode
        text={{
          headings: (easterEggs?.data.slop_headings ?? []).flatMap(({ original, rewrite }) =>
            original && rewrite ? [{ original, rewrite }] : [],
          ),
          helpful: easterEggs?.data.slop_helpful_label ?? "",
          thumbsUp: paragraphs(easterEggs?.data.slop_thumbs_up),
          thumbsDown: paragraphs(easterEggs?.data.slop_thumbs_down),
          regenerate: easterEggs?.data.slop_regenerate_label ?? "",
          regenerateMessages: paragraphs(easterEggs?.data.slop_regenerate_messages),
        }}
      />
      <Shouts
        shouts={
          settings?.data.shouts.flatMap((s) => {
            const image = s.image;
            if (!isFilled.image(image)) return [];
            return s.lines.flatMap((line) =>
              "text" in line && line.text
                ? [
                    {
                      name: s.name ?? "",
                      text: line.text,
                      image,
                      slopImage: s.image_slop,
                      headX: s.head_x ?? 50,
                      headY: s.head_y ?? 20,
                    },
                  ]
                : [],
            );
          }) ?? []
        }
      />
    </>
  );
}

async function SettingsFooter() {
  const settings = await getSettings(await getPreviewRef());
  return <Footer settings={settings} />;
}

function paragraphs(field: RichTextField | undefined) {
  return (field ?? []).flatMap((block) => ("text" in block && block.text ? [block.text] : []));
}

function mediaUrl(link: LinkToMediaField | undefined) {
  return link && isFilled.linkToMedia(link) ? (link.url ?? "") : "";
}
