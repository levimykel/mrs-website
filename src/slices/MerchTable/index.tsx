import { isFilled, type Content } from "@prismicio/client";
import { PrismicNextLink } from "@prismicio/next";
import { SlopImage } from "@/components/SlopImage";
import { PrismicRichText, type SliceComponentProps } from "@prismicio/react";
import { HiddenCookie } from "@/components/chaos/HiddenCookie";
import { wobble } from "@/lib/wobble";
import { CartButton } from "./CartButton";

export type MerchTableProps = SliceComponentProps<Content.MerchTableSlice>;

export default function MerchTable({ slice }: MerchTableProps) {
  return (
    <section data-slice-type={slice.slice_type} data-slice-variation={slice.variation} className="merch-table">
      <div className="slice-heading">
        <PrismicRichText field={slice.primary.heading} fallback={<h2>The Merch Table</h2>} />
      </div>
      {isFilled.richText(slice.primary.intro) ? (
        <div className="merch-intro">
          <PrismicRichText field={slice.primary.intro} />
        </div>
      ) : null}
      <ul className="merch-grid">
        {slice.primary.items.map((item, i) => {
          const messages = item.real ? slice.primary.real_cart_messages : slice.primary.cart_messages;
          return (
            <li key={i} className="merch-item" style={{ "--rot": `${wobble(i + 47, 5)}deg` }}>
              <div className="merch-photo">
                <SlopImage field={item.image} slop={item.image_slop} className="shaky-img" fallbackAlt="" />
                {item.price !== null ? (
                  <span className="price-tag" style={{ "--chars": `${item.price}€`.length }}>
                    {item.price}€
                  </span>
                ) : null}
              </div>
              <h3>{item.name || "Mystery item"}</h3>
              {item.description ? <p>{item.description}</p> : null}
              {item.sizes ? (
                <p className="merch-sizes">
                  {slice.primary.sizes_label} {item.sizes}
                </p>
              ) : null}
              <CartButton
                labels={{ add: slice.primary.add_to_cart_label ?? "", inCart: slice.primary.in_cart_label ?? "" }}
                messages={messages.map((m) => m.text ?? "").filter(Boolean)}
              />
            </li>
          );
        })}
      </ul>
      {isFilled.link(slice.primary.buy_link) ? (
        <PrismicNextLink field={slice.primary.buy_link} className="chaos-button merch-buy">
          {slice.primary.buy_link_label || slice.primary.buy_link.text}
        </PrismicNextLink>
      ) : null}
      <HiddenCookie />
    </section>
  );
}
