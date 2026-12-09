# 1.0 reference code slot

Drop a real PoE2 1.0 PoB code here as `code.txt` (export from PoB2 once 1.0 support ships). Until it exists,
`ONE_ZERO_CONFIRMED` in `src/capabilities.ts` stays empty and every check on a 1.0 character reads "not yet".

To confirm a check: add its id to `ONE_ZERO_CONFIRMED` only after `test/capabilities.test.ts` shows it reproduces the
code's stored values (resistances, life, gear slots, gem links) on this code. Never edit by hand to make it pass.
