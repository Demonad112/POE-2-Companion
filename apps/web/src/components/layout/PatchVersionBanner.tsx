import Link from "@/components/shared/Link";
import { CURRENT_PATCH, DATA_MAY_BE_OUTDATED, LEAGUE_LABEL } from "@/lib/constants";
import { BannerDismiss } from "./BannerDismiss";
import { BannerInfo } from "./BannerInfo";

/**
 * The patch notice. From `sm` up it carries the full note; on phones it is a short line whose ⓘ opens
 * the Patch menu, which repeats the full note (NavMenu). Closing it is
 * remembered for this patch only (see lib/bannerDismiss).
 */
export function PatchVersionBanner() {
  return (
    <div className="patch-banner border-b border-line bg-surface/70 text-[length:var(--fs-12)] leading-relaxed text-ink-mute">
      <div className="shell flex items-center gap-2 py-1.5">
        <p className="min-w-0 flex-1 text-center">
          {DATA_MAY_BE_OUTDATED ? (
            <>
              <strong className="font-semibold text-warn">New patch:</strong> some data may be outdated.{" "}
              <Link href="/methodology/#latest-changes" className="text-accent underline underline-offset-2 hover:text-ink">
                What changed
              </Link>
            </>
          ) : null}
          <span className={DATA_MAY_BE_OUTDATED ? "hidden" : "sm:hidden"}>
            Patch <strong className="font-semibold text-ink">{CURRENT_PATCH}</strong> · community data{" "}
            <BannerInfo />
          </span>
          <span className={DATA_MAY_BE_OUTDATED ? "hidden" : "hidden sm:inline"}>
            Data current as of patch{" "}
            <strong className="font-semibold text-ink">{CURRENT_PATCH}</strong>{" "}
            ({LEAGUE_LABEL}), from the community.
          </span>
        </p>
        <BannerDismiss patch={CURRENT_PATCH} />
      </div>
    </div>
  );
}
