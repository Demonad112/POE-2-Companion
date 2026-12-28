# Worker setup check

- **Done:** Worker setup check, branch `claude/nifty-volta-drqk6h`: a build site that drops partway through its answer reads as busy and is retried, a database error on share links answers 503 JSON (link-preview crawlers get the plain redirect), and traces are off by name for production and previews.
- **My steps:** step 1, Production half done: on 2026-12-28 the Workers Builds variables for Production were `NODE_VERSION`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SHARE_API_BASE` and `NEXT_PUBLIC_NINJA_PROXY_BASE`, with none of the three patch-day switches. Previews are still not checked.
