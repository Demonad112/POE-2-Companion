# PoE2 1.0 reference build

The repository owner supplied this level 13 Shadow build in an Upgraded Disco Companion share on 2026-12-14. The fixture contains the share’s PoB export and its 1.0 tree. The optional account and ladder payload from the share is excluded.

PoB2 0.28.0 at `e149e23ace8f0af29a50b385d0703c28b3b74701` reproduces all 99 PlayerStats in the code; its stat rows were re-written from that run. 0.27.0 had dropped the Config-tab quest rewards (Spirit 1 to 0), and 0.28.0 writes no cost rows for a skill with no cost. Its group oracle has 17 rows across 13 exported groups. PoB folds the duplicate Shrapnel Trap groups into its group 3.

Run `npm run pob2:oracle` with the pinned data and LuaJIT to refresh these two oracle files. The separate 0.5 fixtures still cover their original PoB2 version and offence calibration.
