import type { CurrencyMilestone } from "@/lib/types";
import { strategySource } from "./sourceMeta";

export const currencyMilestones: CurrencyMilestone[] = [
  {
    id: "functional-mapper",
    label: "Functional mapper",
    description:
      "Resist-capped, a few Divines of gear — targeted by early T11.",
    source: strategySource({ verified: "unverified", note: "Hidden: no 1.0 source found when the guide rows were re-checked on 2026-12-27." }),
  },
  {
    id: "smooth-red-mapper",
    label: "Smooth red-map mapper",
    description:
      "Lightning Arrow/Ice Shot with a several-Divine weapon — targeted by T15.",
    source: strategySource({ verified: "unverified", note: "Hidden: no 1.0 source found when the guide rows were re-checked on 2026-12-27." }),
  },
  {
    id: "pinnacle-ready-bosser",
    label: "Pinnacle-ready bosser",
    description:
      "Whirling Assault or a geared Deadeye at roughly 10+ Divines of gear.",
    source: strategySource({ verified: "unverified", note: "Hidden: no 1.0 source found when the guide rows were re-checked on 2026-12-27." }),
  },
  {
    id: "mirror-tier-tank",
    label: "Mirror-tier / CI tank",
    description: "Uncapped investment.",
    source: strategySource({ verified: "unverified", note: "Hidden: no 1.0 source found when the guide rows were re-checked on 2026-12-27." }),
  },
  {
    id: "juicing-audit-threshold",
    label: "Juicing audit thresholds",
    description:
      "If a farm keeps paying less than the same setup did for others, audit your tablets first. The missing layer is usually sub-tree depth or Master pairing (0.5.x advice).",
    source: strategySource({ verified: "unverified", note: "Hidden: no 1.0 source found when the guide rows were re-checked on 2026-12-27." }),
  },
];
