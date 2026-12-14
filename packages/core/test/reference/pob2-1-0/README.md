# PoE2 1.0 reference build

The repository owner supplied this level 13 Shadow build in an Upgraded Disco Companion share on 2026-12-14. The fixture contains the share’s PoB export and its 1.0 tree. The optional account and ladder payload from the share is excluded.

PoB2 0.26.0 at `3d6df1a6600976d50131baa5698e606f31e51db5` reproduced all 117 exported PlayerStats. Its group oracle has 17 rows across 13 exported groups. PoB folds the duplicate Shrapnel Trap groups into its group 3.

Run `npm run pob2:oracle` with the pinned data and LuaJIT to refresh these two oracle files. The separate 0.5 fixtures still cover their original PoB2 version and offence calibration.
