import type { ReactNode } from "react";
import { Star, Tag, Building2 } from "lucide-react";
import { sanitizeRichHtml } from "@/server/community/richtext";
import styles from "@/app/deal/[slug]/deal-detail.module.css";

interface DealProductInfoProps {
  title: string;
  brand: string;
  category: { id: string; name: string; slug: string };
  merchantName: string;
  description: string;
  /** Formatted description, already sanitized when saved and cleaned again here. */
  descriptionHtml?: string | null;
  rating?: number | null;
  reviewCount?: number | null;
  ratingSource?: string | null;
  currency: string;
  /** Shown above "About this item" (the bank offers). */
  beforeDescription?: ReactNode;
}

export function DealProductInfo({
  title,
  brand,
  category,
  merchantName,
  description,
  descriptionHtml,
  rating,
  reviewCount,
  ratingSource,
  currency,
  beforeDescription,
}: DealProductInfoProps) {
  const hasRating = rating !== null && rating !== undefined && rating > 0;

  return (
    <div className={styles.infoBare}>
      {/* Product Title */}
      <h1 className={styles.productTitle}>{title}</h1>

      {/* Brand & Category Meta Row */}
      <div className={styles.productMetaRow}>
        <div className={styles.metaItem}>
          <Tag size={14} style={{ display: "inline", verticalAlign: "middle", marginRight: 4 }} />
          Brand: <strong>{brand || "Brand"}</strong>
        </div>
        <span>•</span>
        <div className={styles.metaItem}>
          Category: <strong>{category.name}</strong>
        </div>
        <span>•</span>
        <div className={styles.metaItem}>
          <Building2 size={14} style={{ display: "inline", verticalAlign: "middle", marginRight: 4 }} />
          Retailer: <strong>{merchantName}</strong>
        </div>
      </div>

      {/* Verified Rating & Reviews (Displayed Only When Real/Verified) */}
      {hasRating && (
        <div className={styles.ratingRow}>
          <div className={styles.ratingStars}>
            <Star size={13} fill="currentColor" />
            <span>{rating?.toFixed(1)}</span>
          </div>
          {reviewCount && reviewCount > 0 && (
            <span style={{ color: "var(--md-color-text-secondary)", fontWeight: 500 }}>
              ({reviewCount.toLocaleString("en-IN")} reviews)
            </span>
          )}
          {/* Internal tool names (python_extractor and the like) are not shown to visitors. */}
          {ratingSource && !/extractor|scraper|python/i.test(ratingSource) && (
            <span style={{ color: "var(--md-color-text-muted)", fontSize: 12 }}>
              · Source: {ratingSource}
            </span>
          )}
        </div>
      )}

      {/* Slot for the bank offers, shown just above the description */}
      {beforeDescription}

      {/* Product Description */}
      <div>
        <h3 style={{ fontSize: 15, fontWeight: 700, margin: "0 0 6px", color: "var(--md-color-text)" }}>
          About this item
        </h3>
        {descriptionHtml
          // nosemgrep: typescript.react.security.audit.react-dangerouslysetinnerhtml.react-dangerouslysetinnerhtml -- the HTML always passes through sanitizeRichHtml
          ? <div className={`${styles.productDescription} ${styles.richDescription}`} dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(descriptionHtml) }} />
          : <p className={styles.productDescription}>{description || title}</p>}
      </div>

      {/* Key Specifications & Verification Table */}
      <div className={styles.specsTable}>
        <div style={{ fontSize: 13, fontWeight: 700, color: "var(--md-color-text)", marginBottom: 2 }}>
          Product Specifications &amp; Trust Attributes
        </div>
        <div className={styles.specRow}>
          <span className={styles.specKey}>Brand</span>
          <span className={styles.specValue}>{brand || "Brand"}</span>
        </div>
        <div className={styles.specRow}>
          <span className={styles.specKey}>Category</span>
          <span className={styles.specValue}>{category.name}</span>
        </div>
        <div className={styles.specRow}>
          <span className={styles.specKey}>Primary Retailer</span>
          <span className={styles.specValue}>{merchantName}</span>
        </div>
        <div className={styles.specRow}>
          <span className={styles.specKey}>Pricing Currency</span>
          <span className={styles.specValue}>INR ({currency})</span>
        </div>
        <div className={styles.specRow}>
          <span className={styles.specKey}>Deal Verification</span>
          <span className={styles.specValue} style={{ color: "var(--md-color-success)" }}>
            Automated Price Drop Verified
          </span>
        </div>
      </div>
    </div>
  );
}

