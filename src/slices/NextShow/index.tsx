import { isFilled, type Content } from "@prismicio/client";
import { PrismicNextLink, getPreviewRef } from "@prismicio/next";
import { SlopImage } from "@/components/SlopImage";
import type { SliceComponentProps } from "@prismicio/react";
import { getNextGig } from "@/lib/data";
import { gigDateFormat } from "@/lib/dates";

export type NextShowProps = SliceComponentProps<Content.NextShowSlice>;

export default async function NextShow({ slice }: NextShowProps) {
  const next = await getNextGig(await getPreviewRef());
  const heading = slice.primary.heading || "Next show";

  if (!next) {
    if (!slice.primary.empty_text) return null;
    return (
      <aside data-slice-type={slice.slice_type} data-slice-variation={slice.variation} className="next-show">
        <h2 className="next-show-stamp">{heading}</h2>
        <p className="next-show-empty">{slice.primary.empty_text}</p>
      </aside>
    );
  }

  const { gig, date, daysUntil } = next;
  const countdown =
    daysUntil === 0
      ? slice.primary.today_text || "TONIGHT"
      : daysUntil === 1
        ? slice.primary.tomorrow_text || "Tomorrow!"
        : (slice.primary.countdown_text || "{days} days to go").replaceAll("{days}", String(daysUntil));

  return (
    <aside data-slice-type={slice.slice_type} data-slice-variation={slice.variation} className="next-show">
      <h2 className="next-show-stamp">{heading}</h2>
      <div className="next-show-ticket">
        {isFilled.image(gig.data.poster) ? (
          <SlopImage
            field={gig.data.poster}
            slop={gig.data.poster_slop}
            className="next-show-poster shaky-img"
            fallbackAlt=""
          />
        ) : null}
        <div>
          <p className="next-show-countdown">{countdown}</p>
          <h3>
            <PrismicNextLink document={gig}>{gig.data.venue}</PrismicNextLink>
          </h3>
          <p className="next-show-when">
            {gigDateFormat.format(date)}
            {gig.data.city ? ` — ${gig.data.city}` : null}
          </p>
          {gig.data.notes ? <p>{gig.data.notes}</p> : null}
          <p className="next-show-actions">
            {isFilled.link(gig.data.tickets) ? (
              <PrismicNextLink field={gig.data.tickets} className="chaos-button">
                {slice.primary.tickets_label || gig.data.tickets.text || "Tickets / info"}
              </PrismicNextLink>
            ) : null}
            <PrismicNextLink document={gig} className="next-show-details">
              {slice.primary.details_label || "The details →"}
            </PrismicNextLink>
          </p>
        </div>
      </div>
    </aside>
  );
}
