-- luajit tools/pob2/export/monster-stats.lua > monster-stats.json
-- PoB's per-level monster tables (Data/Misc.lua:6-15, "From DefaultMonsterStats.dat"), index = monster level 1..N:
-- life, damage, armour, evasion, accuracy, ailment threshold and poise threshold. Feeds
-- packages/data/scripts/build-monster-stats.mjs. Map levels (WorldAreas) are not in PoB and are not exported here.
local dir = debug.getinfo(1, "S").source:sub(2):match("^(.*)[/\\]") or "."
local L = dofile(dir .. "/lib.lua")
local out = L.header()

local tables = L.object()
for _, name in ipairs({
	"monsterLifeTable", "monsterDamageTable", "monsterArmourTable", "monsterEvasionTable", "monsterAccuracyTable",
	"monsterAilmentThresholdTable", "monsterPoiseThresholdTable",
}) do
	local t = data[name]
	if type(t) ~= "table" or #t == 0 then
		error("monster-stats.lua: data." .. name .. " is missing")
	end
	tables[name] = L.numbers(t)
end
out.tables = tables
L.emit(out)
