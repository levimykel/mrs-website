import { isFilled, type Content } from "@prismicio/client";
import { PrismicNextLink, getPreviewRef } from "@prismicio/next";
import { PrismicRichText, type SliceComponentProps } from "@prismicio/react";
import { getSettings } from "@/lib/data";
import { wobble } from "@/lib/wobble";
import { InstagramEmbeds } from "./InstagramEmbeds";

export type InstagramPostsProps = SliceComponentProps<Content.InstagramPostsSlice>;

export default async function InstagramPosts({ slice }: InstagramPostsProps) {
  const posts = slice.primary.posts.flatMap(({ post }) =>
    isFilled.link(post) && "url" in post && post.url ? [post.url] : [],
  );
  if (posts.length === 0) return null;
  const settings = await getSettings(await getPreviewRef());
  const instagram = settings?.data.instagram;

  return (
    <section data-slice-type={slice.slice_type} data-slice-variation={slice.variation} className="instagram-posts">
      <div className="slice-heading">
        <PrismicRichText field={slice.primary.heading} fallback={<h2>Fresh From the Gram</h2>} />
      </div>
      <div className="insta-pile">
        {posts.map((url, i) => (
          <div key={url} className="insta-card" style={{ "--rot": `${wobble(i + 83, 4)}deg` }}>
            <blockquote className="instagram-media" data-instgrm-permalink={url} data-instgrm-version="14">
              <a href={url} target="_blank" rel="noreferrer">
                {url}
              </a>
            </blockquote>
          </div>
        ))}
      </div>
      {instagram && isFilled.link(instagram) && slice.primary.follow_label ? (
        <PrismicNextLink field={instagram} className="chaos-button insta-follow">
          {slice.primary.follow_label}
        </PrismicNextLink>
      ) : null}
      <InstagramEmbeds />
    </section>
  );
}
