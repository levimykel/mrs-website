import { asDate, isFilled, type Content } from "@prismicio/client";
import { PrismicNextLink, getPreviewRef } from "@prismicio/next";
import { SlopImage } from "@/components/SlopImage";
import { PrismicRichText, type SliceComponentProps } from "@prismicio/react";
import { getGigs } from "@/lib/data";
import { gigDateFormat } from "@/lib/dates";

export type GigListProps = SliceComponentProps<Content.GigListSlice>;

export default async function GigList({ slice }: GigListProps) {
  const gigs = await getGigs(await getPreviewRef());

  return (
    <section data-slice-type={slice.slice_type} data-slice-variation={slice.variation} className="gig-list">
      <div className="slice-heading">
        <PrismicRichText field={slice.primary.heading} fallback={<h2>Gigs</h2>} />
      </div>
      {gigs.length === 0 ? (
        <div className="gig-empty">
          <PrismicRichText
            field={slice.primary.empty_message}
            fallback={<p>No gigs right now. We&rsquo;re at the bar. Check back after practice.</p>}
          />
        </div>
      ) : (
        <ol className="gigs">
          {gigs.map((gig) => {
            const date = asDate(gig.data.date);
            const clipCount = gig.data.clips.length;
            const evidence =
              (clipCount === 0 && slice.primary.evidence_label_no_clips) ||
              (clipCount === 1 && slice.primary.evidence_label_one_clip) ||
              slice.primary.evidence_label;
            return (
              <li key={gig.id} className={`gig gig-${(gig.data.status ?? "upcoming").split(" ")[0]}`}>
                {isFilled.image(gig.data.poster) ? (
                  <SlopImage
                    field={gig.data.poster}
                    slop={gig.data.poster_slop}
                    className="gig-poster shaky-img"
                    fallbackAlt=""
                  />
                ) : isFilled.image(gig.data.photos[0]?.image) ? (
                  <SlopImage
                    field={gig.data.photos[0].image}
                    slop={gig.data.photos[0].image_slop}
                    className="gig-poster shaky-img"
                    fallbackAlt=""
                  />
                ) : (
                  <div className="gig-poster gig-poster-missing">{slice.primary.missing_poster_text}</div>
                )}
                <div>
                  <p className="gig-date">{date ? gigDateFormat.format(date) : slice.primary.missing_date_text}</p>
                  <h3>
                    <PrismicNextLink document={gig}>{gig.data.venue}</PrismicNextLink>
                    {gig.data.city ? <span className="gig-city"> — {gig.data.city}</span> : null}
                  </h3>
                  {gig.data.notes ? <p>{gig.data.notes}</p> : null}
                  <p className="gig-status">{gig.data.status}</p>
                  {evidence && (gig.data.photos.length > 0 || clipCount > 0) ? (
                    <PrismicNextLink document={gig} className="gig-evidence">
                      {evidence
                        .replaceAll("{photos}", String(gig.data.photos.length))
                        .replaceAll("{clips}", String(clipCount))}
                    </PrismicNextLink>
                  ) : null}
                  {isFilled.link(gig.data.tickets) ? (
                    <PrismicNextLink field={gig.data.tickets} className="chaos-button">
                      {slice.primary.tickets_label || gig.data.tickets.text}
                    </PrismicNextLink>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
