-- luajit tools/pob2/export/soul-cores.lua > soul-cores.json
-- The Limit of every Soul Core (and rune) in PoB's Data/ModRunes.lua: { name = limit }. The same name appears once per
-- socket type it can go in; a limit is a property of the item, so a name whose entries disagree fails the export.
-- Entries without a limit are left out. Feeds packages/data/scripts/build-soul-cores.mjs.
local dir = debug.getinfo(1, "S").source:sub(2):match("^(.*)[/\\]") or "."
local L = dofile(dir .. "/lib.lua")
local out = L.header()

local limits = L.object()
for _, name in ipairs(L.sortedKeys(data.itemMods.Runes)) do
	local seen
	for _, slot in ipairs(L.sortedKeys(data.itemMods.Runes[name])) do
		local limit = data.itemMods.Runes[name][slot].limit
		if limit ~= nil then
			if type(limit) ~= "number" then
				error("soul-cores.lua: " .. name .. " (" .. slot .. ") has a non-numeric limit")
			end
			if seen ~= nil and seen ~= limit then
				error("soul-cores.lua: " .. name .. " has different limits per socket type")
			end
			seen = limit
		end
	end
	if seen ~= nil then
		limits[name] = seen
	end
end
out.limits = limits
L.emit(out)
