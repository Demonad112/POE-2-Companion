# PoE2 1.0 reference build

The repository owner supplied this level 13 Shadow build in an Upgraded Disco Companion share on 2026-12-14. The fixture contains the share’s PoB export and its 1.0 tree. The optional account and ladder payload from the share is excluded.

PoB2 0.27.0 at `fe64d19f40608af7595d4a737441c7651aa33e2f` reproduces all 116 PlayerStats in the code; its stat rows were re-written from that run, since 0.27.0 dropped the Config-tab quest rewards the 0.26.0 export carried (Spirit 1 to 0). Its group oracle has 17 rows across 13 exported groups. PoB folds the duplicate Shrapnel Trap groups into its group 3.

Run `npm run pob2:oracle` with the pinned data and LuaJIT to refresh these two oracle files. The separate 0.5 fixtures still cover their original PoB2 version and offence calibration.
