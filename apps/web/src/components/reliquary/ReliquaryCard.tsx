import { cardArt, largeArtWidth, type ReliquaryCardData } from "@/data/reliquary";
import { cardFace } from "@/lib/reliquary";
import { ReliquaryIcon } from "./ReliquaryIcon";

/** Drawn widths: hand 160 px, deck fills its column (224 px at most), peek 96 px, share 82 px, thumb 38 by 54 px. */
export type CardSize = "deck" | "hand" | "peek" | "share" | "thumb";

export interface ReliquaryCardProps {
  card: ReliquaryCardData;
  lit: boolean;
  /** This card's own saved picks: `picks[card.id]`. */
  picks?: readonly (number | null)[];
  size: CardSize;
  /** Gold ring: the card shown in the inspector. */
  selected?: boolean;
  /** With it the card is a button; without it, a plain picture. */
  onPress?: () => void;
  /** What a press does ("Mark missing"), added to the button's name. */
  pressLabel?: string;
}

/** One picture, two widths. Peek, share and thumbnails always take the small file. */
function Art({ id, sizes }: { id: string; sizes?: string }) {
  const small = cardArt(id, "sm");
  return (
    // eslint-disable-next-line @next/next/no-img-element -- pre-sized WebP from public/; next/image adds nothing in a static export
    <img
      className="rel-art"
      src={small}
      {...(sizes ? { srcSet: `${small} 240w, ${cardArt(id, "lg")} ${largeArtWidth(id)}w`, sizes } : {})}
      alt=""
      width={240}
      height={300}
      loading="lazy"
      decoding="async"
      draggable={false}
    />
  );
}

/** A reward as a stained-glass arch: gold and glowing when lit, bronze and dimmed when missing. Styles: reliquary.css. */
export function ReliquaryCard({ card, lit, picks, size, selected, onPress, pressLabel }: ReliquaryCardProps) {
  const face = cardFace(card, picks);
  const label = `${card.name}: ${face.reward}, ${lit ? "claimed" : "missing"}${pressLabel ? `. ${pressLabel}` : ""}`;
  const attrs = {
    className: "rel-card",
    "data-size": size,
    "data-lit": lit,
    "data-selected": selected || undefined,
  };
  const body = size === "thumb" ? <Art id={card.id} /> : (
    <>
      <span className="rel-arch" aria-hidden>
        <Art id={card.id} sizes={size === "hand" ? "160px" : size === "deck" ? "(width < 520px) 45vw, 224px" : undefined} />
        <span className="rel-scrim" />
      </span>
      <span className="rel-keystone" aria-hidden />
      <span className="rel-stat" aria-hidden>
        <span className="rel-stat-value">{face.stat}</span>
        <ReliquaryIcon icon={card.icon} />
        <svg className="rel-check" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4.4 8.3l2.4 2.4 4.8-5" />
        </svg>
      </span>
      {(size === "hand" || size === "deck") && (
        <span className="rel-foot" aria-hidden>
          <span className="rel-rule" />
          <span className="rel-name">{card.name}</span>
          <span className="rel-reward">{face.reward}</span>
        </span>
      )}
    </>
  );
  return onPress ? (
    <button type="button" {...attrs} aria-pressed={selected} onClick={onPress}>
      {/* The name as hidden text, not aria-label: the printed value repeats the reward, so it is hidden from the name. */}
      <span className="sr-only">{label}</span>
      {body}
    </button>
  ) : (
    <span role="img" aria-label={label} {...attrs}>
      {body}
    </span>
  );
}
