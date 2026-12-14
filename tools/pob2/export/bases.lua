-- luajit tools/pob2/export/bases.lua > bases.json
-- Every item base from PoB's loaded data: type, subType, hidden flag, spawn tags, implicit text, defence / weapon stats
-- and requirements, keyed by display name. Feeds packages/data/scripts/build-mod-tiers-pob.mjs.
--
-- PoB2 0.26 keys data.itemBases by GGG metadata id, and several bases share a display name (data.itemBasesByName holds
-- them, PoB's default first). Each name is written once, as the base PoB itself resolves that name to
-- (data.getItemBase); `ids` lists every metadata id sharing the name, default first. `renamed` is
-- data.renamedBases (pre-1.0 name -> 1.0 name), so an old code's item still resolves. Older PoB (name-keyed
-- data.itemBases, no itemBasesByName) is read as before.
local dir = debug.getinfo(1, "S").source:sub(2):match("^(.*)[/\\]") or "."
local L = dofile(dir .. "/lib.lua")
local out = L.header()

local function row(b, ids)
	return {
		type = b.type,
		subType = b.subType,
		hidden = b.hidden and true or false,
		tags = L.set(b.tags) or L.array(),
		implicit = b.implicit,
		armour = L.numbers(b.armour),
		weapon = L.numbers(b.weapon),
		req = L.numbers(b.req) or L.object(),
		ids = ids,
	}
end

local bases = L.object()
local renamed = L.object()
if data.itemBasesByName then
	local aliases = data.renamedBases or {}
	for _, name in ipairs(L.sortedKeys(data.itemBasesByName)) do
		local list = data.itemBasesByName[name]
		-- Pre-1.0 names point at the new name's list; they are written to `renamed`, not as bases of their own.
		if aliases[name] == nil and list[1] and list[1].name == name then
			local ids = L.array()
			for _, b in ipairs(list) do
				ids[#ids + 1] = b.id
			end
			bases[name] = row(list[1], ids)
		end
	end
	for _, old in ipairs(L.sortedKeys(aliases)) do
		renamed[old] = aliases[old]
	end
else
	for _, name in ipairs(L.sortedKeys(data.itemBases)) do
		bases[name] = row(data.itemBases[name], nil)
	end
end
out.bases = bases
out.renamed = renamed
L.emit(out)
