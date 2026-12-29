local S="/tmp/silent-offence"
local L=dofile(S.."/repo/tools/pob2/export/lib.lua"); local pob=L.pob; pob.init()
for _,b in ipairs{"poe2db-smith-of-kitava-shield-wall-99","poe2db-lich-despair-96"} do
 local x=io.open(S.."/xml/"..b..".xml"):read("*a"); assert(not pob.load(x)); local m=build.calcsTab.mainEnv.itemModDB.multipliers
 for k,v in pairs(m) do if tostring(k):match("^AffinityItem") then io.stderr:write("@@ ",b," ",k," ",v,"\n") end end end
for _,n in ipairs{"lesser impact affinity","moderate berserk affinity","greater resilience affinity"} do local a=data.affinities[n]; io.stderr:write("@@ ",n," tag ",tostring(a and a.tag)); for i,l in ipairs(a or {}) do io.stderr:write(" | ",i,": ",l) end io.stderr:write("\n") end
local n,o=0,0; for k,a in pairs(data.affinities) do n=n+1; for i,l in ipairs(a) do local m=modLib.parseMod(l); if l:lower():match("damage") or l:lower():match("critical") or l:lower():match("speed") then o=o+1 break end end end io.stderr:write("@@ affinities ",n," with offence words ",o,"\n")
