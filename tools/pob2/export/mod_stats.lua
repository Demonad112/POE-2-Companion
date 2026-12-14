-- Stat ids and stored ranges of an item mod, worked out from the pinned PoB2 files alone (no RePoE, no guessing).
--
-- PoB's mod data carries `tradeHashes = { [hash] = { lines } }`. Its exporter builds each hash with HashStats() over the
-- full `stats` list of one entry in Data/StatDescriptions/stat_descriptions.lua (radius jewel mods add one extra stat,
-- `local_jewel_mod_stats_added_to_notable_passives` / `..._small_passives`). Hashing every entry the same way and
-- reversing the map gives, per hash, the description entry the mod's text came from. Then for each line:
--   1. pick the entry variant whose text template matches the line, and read each placeholder's number or range;
--   2. undo the variant's value handler (negate, per_minute_to_per_second, ...) to get stored units;
--   3. a stat the variant does not print is on the mod only if the variant's limit fixes it to one non-zero value;
--      a limit of 0 or "#" means the stat is absent (e.g. `local_weapon_no_physical_damage` on local phys % mods).
-- The result is checked by rendering it forward with PoB's own Modules/StatDescriber (data.describeStats): the output
-- must equal the mod's text. Where the display rounds (per_minute_to_per_second floors to 0.1 per second), the stored
-- value is the exact inverse of the shown number, and a number with no whole inverse is not resolved. Anything that
-- fails returns nil and a reason; the caller lists it as unresolved.
local M = {}

local EXTRA_STATS = {
	"local_jewel_mod_stats_added_to_notable_passives",
	"local_jewel_mod_stats_added_to_small_passives",
}

-- display = a * stored + b, for the handlers whose inverse is linear. StatDescriber's rounding variants are covered by
-- the forward check and the +-1 ambiguity test, so they share the scale of their exact counterpart.
local LINEAR = {
	negate = { -1, 0 },
	double = { 2, 0 },
	negate_and_double = { -2, 0 },
	invert_chance = { -1, 100 },
	divide_by_two_0dp = { 1 / 2, 0 },
	divide_by_three = { 1 / 3, 0 },
	divide_by_four = { 1 / 4, 0 },
	divide_by_five = { 1 / 5, 0 },
	divide_by_six = { 1 / 6, 0 },
	divide_by_ten_0dp = { 1 / 10, 0 },
	divide_by_ten_1dp = { 1 / 10, 0 },
	divide_by_ten_1dp_if_required = { 1 / 10, 0 },
	divide_by_twelve = { 1 / 12, 0 },
	divide_by_fifteen_0dp = { 1 / 15, 0 },
	divide_by_twenty = { 1 / 20, 0 },
	divide_by_twenty_then_double_0dp = { 1 / 10, 0 },
	divide_by_fifty = { 1 / 50, 0 },
	divide_by_one_hundred = { 1 / 100, 0 },
	divide_by_one_hundred_0dp = { 1 / 100, 0 },
	divide_by_one_hundred_1dp = { 1 / 100, 0 },
	divide_by_one_hundred_2dp = { 1 / 100, 0 },
	divide_by_one_hundred_2dp_if_required = { 1 / 100, 0 },
	divide_by_one_hundred_and_negate = { -1 / 100, 0 },
	divide_by_one_thousand = { 1 / 1000, 0 },
	divide_by_ten_thousand_1dp = { 1 / 10000, 0 },
	per_minute_to_per_second = { 1 / 60, 0 },
	per_minute_to_per_second_0dp = { 1 / 60, 0 },
	per_minute_to_per_second_1dp = { 1 / 60, 0 },
	per_minute_to_per_second_2dp = { 1 / 60, 0 },
	per_minute_to_per_second_2dp_if_required = { 1 / 60, 0 },
	milliseconds_to_seconds = { 1 / 1000, 0 },
	milliseconds_to_seconds_halved = { 1 / 2000, 0 },
	milliseconds_to_seconds_0dp = { 1 / 1000, 0 },
	milliseconds_to_seconds_1dp = { 1 / 1000, 0 },
	milliseconds_to_seconds_2dp = { 1 / 1000, 0 },
	milliseconds_to_seconds_2dp_if_required = { 1 / 1000, 0 },
	deciseconds_to_seconds = { 1 / 10, 0 },
	["30%_of_value"] = { 0.3, 0 },
	["60%_of_value"] = { 0.6, 0 },
	times_one_point_five = { 1.5, 0 },
	multiply_by_four = { 4, 0 },
	multiply_by_four_and_negate = { -4, 0 },
	multiply_by_ten = { 10, 0 },
	times_twenty = { 20, 0 },
	multiply_by_one_hundred = { 100, 0 },
	plus_two_hundred = { 1, 200 },
	subtract_one = { 1, -1 },
}
-- The rounding StatDescriber applies after the scale (Modules/StatDescriber.lua applySpecial); unlisted ones are exact.
local function r0(v) return round(v) end
local function r1(v) return round(v, 1) end
local function r2(v) return round(v, 2) end
local ROUNDING = {
	divide_by_two_0dp = r0, divide_by_ten_0dp = r0, divide_by_fifteen_0dp = r0, divide_by_one_hundred_0dp = r0,
	per_minute_to_per_second_0dp = r0, milliseconds_to_seconds_0dp = r0,
	divide_by_ten_1dp = r1, divide_by_ten_1dp_if_required = r1, divide_by_one_hundred_1dp = r1,
	divide_by_ten_thousand_1dp = r1, per_minute_to_per_second_1dp = r1, milliseconds_to_seconds_1dp = r1,
	divide_by_one_hundred_2dp = r2, divide_by_one_hundred_2dp_if_required = r2, per_minute_to_per_second_2dp = r2,
	per_minute_to_per_second_2dp_if_required = r2, milliseconds_to_seconds_2dp = r2,
	milliseconds_to_seconds_2dp_if_required = r2,
	per_minute_to_per_second = function(v) return floor(v, 1) end,
	divide_by_twenty_then_double_0dp = function(v) return round(v / 2) * 2 end, -- applied to x/10
}
local NO_OP = { reminderstring = true, canonical_line = true, canonical_stat = true }

local byHash -- hash -> { description entry, ... }

local function index()
	if byHash then
		return byHash
	end
	byHash = {}
	local desc = LoadModule("Data/StatDescriptions/stat_descriptions")
	-- One hash can come from more than one entry (the same stat list described twice); resolve() tries each and
	-- accepts the hash only if exactly one distinct answer comes out.
	local function add(h, e)
		local list = byHash[h]
		if not list then
			list = {}
			byHash[h] = list
		end
		for _, x in ipairs(list) do
			if x == e then
				return
			end
		end
		list[#list + 1] = e
	end
	for _, e in ipairs(desc) do
		if type(e) == "table" and e.stats and e[1] then
			add(HashStats(e.stats), e)
			for _, extra in ipairs(EXTRA_STATS) do
				add(HashStats(e.stats, extra), e)
			end
		end
	end
	return byHash
end
M.index = index

local function escape(s)
	return (s:gsub("[%^%$%(%)%%%.%[%]%*%+%-%?]", "%%%0"))
end

-- A Lua pattern for a variant's text: placeholders become captures and remember which value (1-based) they show.
local NUM = "([%+%-]?%(?%-?[%d%.]+%-?%-?[%d%.]*%)?)"
local function template(text)
	local slots = {}
	local pat = ""
	local pos = 1
	while true do
		local s, e, inner = text:find("{([^}]*)}", pos)
		if not s then
			pat = pat .. escape(text:sub(pos))
			break
		end
		pat = pat .. escape(text:sub(pos, s - 1)) .. NUM
		local n = inner:match("^(%d+)")
		slots[#slots + 1] = n and (tonumber(n) + 1) or 1
		pos = e + 1
	end
	return "^" .. pat:gsub("%%%%%%%%", "%%%%") .. "$", slots
end

-- "5", "+5", "-5", "1.5", "(5-8)", "+(5-8)", "-(5-8)", "(-8--5)" -> min, max as displayed
local function parseValue(s)
	local sign, a, b = s:match("^([%+%-]?)%((%-?[%d%.]+)%-(%-?[%d%.]+)%)$")
	if a then
		a, b = tonumber(a), tonumber(b)
		if not a or not b then
			return nil
		end
		if sign == "-" then
			a, b = -a, -b
		end
		return a, b
	end
	local v = tonumber(s)
	return v, v
end

local function sameNumber(a, b)
	return math.abs(a - b) < 1e-9
end

-- Display value of a stored value through a handler chain, as StatDescriber computes it.
local function display(chain, x)
	for _, k in ipairs(chain) do
		local a, b = LINEAR[k][1], LINEAR[k][2]
		x = a * x + b
		if ROUNDING[k] then
			x = ROUNDING[k](x)
		end
	end
	return x
end

-- The one whole stored value that displays as y, or nil + reason. Never picks between several.
local function storedValue(chain, y)
	local x = y
	for i = #chain, 1, -1 do
		local a, b = LINEAR[chain[i]][1], LINEAR[chain[i]][2]
		x = (x - b) / a
	end
	local spread = 2
	for _, k in ipairs(chain) do
		spread = spread * math.max(1, math.abs(1 / LINEAR[k][1]))
	end
	local fits = {}
	for c = math.floor(x - spread), math.ceil(x + spread) do
		if math.abs(display(chain, c) - y) < 1e-9 then
			fits[#fits + 1] = c
		end
	end
	if #fits == 1 then
		return fits[1]
	elseif #fits == 0 then
		return nil, "no whole stored value displays as " .. y
	end
	return nil, #fits .. " stored values display as " .. y .. " (the text rounds)"
end

local function storedRange(chain, y1, y2)
	local a, w1 = storedValue(chain, y1)
	if not a then
		return nil, nil, w1
	end
	local b, w2 = storedValue(chain, y2)
	if not b then
		return nil, nil, w2
	end
	return math.min(a, b), math.max(a, b)
end

-- PoB's matchLimit, on both ends of each range: does this variant describe these stored values?
local function withinLimits(variant, entry, stats)
	for i, stat in ipairs(entry.stats) do
		local limit = variant.limit[i] or { "#", "#" }
		local v = stats[stat] or { 0, 0 }
		for _, x in ipairs(v) do
			if limit[1] == "!" then
				if x == limit[2] then
					return false
				end
			elseif (limit[2] ~= "#" and x > limit[2]) or (limit[1] ~= "#" and x < limit[1]) then
				return false
			end
		end
	end
	return true
end

local function key(stats)
	local ks = {}
	for k, v in pairs(stats) do
		ks[#ks + 1] = k .. "=" .. v[1] .. "," .. v[2]
	end
	table.sort(ks)
	return table.concat(ks, ";")
end

-- Stored { [stat] = { min, max } } for one tradeHash line set, or nil + reason.
local function solveLine(entry, line)
	local answers, why = {}, "no variant of " .. entry.stats[1] .. " matches"
	-- Set when a variant with this wording needs a stat the text doesn't show: then a value fixed by another
	-- variant's limit is not the only reading, so nothing is taken from limits.
	local hidden = false
	for _, variant in ipairs(entry[1]) do
		local pat, slots = template(variant.text)
		local caps = { line:match(pat) }
		if (#slots > 0 and #caps == #slots) or (#slots == 0 and line == variant.text) then
			local shown = {}
			local ok = true
			for i, idx in ipairs(slots) do
				local lo, hi = parseValue(caps[i])
				if not lo or (shown[idx] and not (sameNumber(shown[idx][1], lo) and sameNumber(shown[idx][2], hi))) then
					ok = false
					break
				end
				shown[idx] = { lo, hi }
			end
			local chain = {} -- stat index -> handler names, in order
			for _, spec in ipairs(variant) do
				if ok and spec.k and not NO_OP[spec.k] then
					if not LINEAR[spec.k] then
						ok, why = false, "value handler " .. spec.k .. " has no inverse"
					else
						chain[spec.v] = chain[spec.v] or {}
						table.insert(chain[spec.v], spec.k)
					end
				end
			end
			local stats = {}
			for i, stat in ipairs(entry.stats) do
				if not ok then
					break
				end
				local limit = variant.limit[i] or { "#", "#" }
				if shown[i] then
					local lo, hi, w = storedRange(chain[i] or {}, shown[i][1], shown[i][2])
					if not lo then
						ok, why = false, stat .. " shown as " .. caps[1] .. ": " .. w
					else
						stats[stat] = { lo, hi }
					end
				elseif type(limit[1]) == "number" and limit[1] == limit[2] then
					if limit[1] ~= 0 then
						stats[stat] = { limit[1], limit[1], fromLimit = true } -- fixed by the limit, e.g. a flag "1|1"
					end
				elseif limit[1] == "#" and limit[2] == "#" then
					-- "#|#": not printed and not required, so not on the mod
				else
					ok, why = false, stat .. " is required by the limit but not shown"
					hidden = true
				end
			end
			if ok and withinLimits(variant, entry, stats) then
				answers[key(stats)] = stats
			end
		end
	end
	local found, n = nil, 0
	if hidden then
		for _, a in pairs(answers) do
			for _, stat in ipairs(entry.stats) do
				if a[stat] and a[stat].fromLimit then
					return nil, stat .. " is not shown and the wordings disagree on its value"
				end
			end
		end
	end
	for _, a in pairs(answers) do
		found, n = a, n + 1
	end
	if n > 1 then
		return nil, "variants of " .. entry.stats[1] .. " give different stats"
	end
	return found, found == nil and why or nil
end

local function render(stats)
	local input = {}
	for _, s in ipairs(stats) do
		input[s[1]] = { min = s[2], max = s[3] }
	end
	return table.concat(data.describeStats(input, "stat_descriptions"), "\n")
end

local RADIUS_PREFIX = { "^Small Passive Skills in Radius also grant ", "^Notable Passive Skills in Radius also grant " }

-- mod: a PoB mod table (text lines in its array part, tradeHashes). Returns { {stat, min, max}, ... } or nil, reason.
function M.resolve(mod)
	local idx = index()
	if type(mod.tradeHashes) ~= "table" or next(mod.tradeHashes) == nil then
		return nil, "no tradeHashes"
	end
	local hashes = {}
	for h in pairs(mod.tradeHashes) do
		hashes[#hashes + 1] = h
	end
	table.sort(hashes)
	local out, seen, groups = {}, {}, {}
	for _, h in ipairs(hashes) do
		local list = idx[h]
		if not list then
			return nil, "tradeHash " .. h .. " matches no stat description"
		end
		local line = table.concat(mod.tradeHashes[h], "\\n")
		for _, p in ipairs(RADIUS_PREFIX) do
			line = line:gsub(p, "")
		end
		local answers, n, why = {}, 0, nil
		for _, entry in ipairs(list) do
			local stats, w = solveLine(entry, line)
			if stats then
				local k = key(stats)
				if not answers[k] then
					answers[k] = { entry = entry, stats = stats }
					n = n + 1
				end
			else
				why = why or w
			end
		end
		if n ~= 1 then
			return nil, n > 1 and ("tradeHash " .. h .. " gives different stats from two descriptions") or why
		end
		local _, a = next(answers)
		local group = { line = line, stats = {} }
		groups[#groups + 1] = group
		for _, stat in ipairs(a.entry.stats) do
			local v = a.stats[stat]
			if v then
				local row = { stat, v[1], v[2] }
				group.stats[#group.stats + 1] = row
				local previous = seen[stat]
				if not previous then
					seen[stat] = row
					out[#out + 1] = row
				elseif previous[2] ~= row[2] or previous[3] ~= row[3] then
					return nil, "trade hashes disagree on " .. stat
				end
			end
		end
	end
	if #out == 0 then
		return nil, "no stat is set"
	end
	-- Forward check through PoB's own describer, against the mod's own text.
	local want = {}
	for _, l in ipairs(mod) do
		want[#want + 1] = l
	end
	local got, wanted = render(out), table.concat(want, "\n")
	-- StatDescriber formats a signed range with %d ("+(%d-%d)"), so a decimal range like +(0.5-0.8) renders as +(0-0).
	-- The values were already checked against the text above; there, the describer only has to pick the same wording.
	local function shape(t)
		return (t:gsub("%-?[%d%.]+", "N"))
	end
	if got ~= wanted and not (wanted:find("[%+%-]%(%-?%d+%.%d") and shape(got) == shape(wanted)) then
		return nil, "render differs: " .. got
	end
	if #groups == 1 then
		return out
	end
	-- The matcher uses the stat array's order to recognize hybrids whose later lines look like standalone mods.
	local text = "\\n" .. table.concat(want, "\\n") .. "\\n"
	local occupied = {}
	for _, group in ipairs(groups) do
		local needle = "\\n" .. group.line .. "\\n"
		local pos = text:find(needle, 1, true)
		if not pos or occupied[pos] or text:find(needle, pos + 1, true) then
			return nil, "trade hashes do not determine displayed stat order"
		end
		occupied[pos] = true
		group.position = pos
	end
	table.sort(groups, function(a, b) return a.position < b.position end)
	local ordered = {}
	seen = {}
	for _, group in ipairs(groups) do
		for _, row in ipairs(group.stats) do
			if not seen[row[1]] then
				seen[row[1]] = true
				ordered[#ordered + 1] = row
			end
		end
	end
	return ordered
end

return M
