local S="/tmp/silent-offence"
local L=dofile(S.."/repo/tools/pob2/export/lib.lua"); local pob=L.pob; pob.init()
local json=require("dkjson"); local f=io.open(S.."/rm.json"); local R=json.decode(f:read("*a"))[B]; f:close()
local x=io.open(S.."/xml/"..B..".xml"):read("*a"); local res=L.array()
local cache=modLib.parseModCache
local function reproc(line) for _,t in pairs(main.tree) do for _,n in pairs(t.nodes) do for _,s in ipairs(n.sd or {}) do if s==line then t:ProcessStats(n) break end end end end end
local function dps()
  assert(not pob.load(x)); local o={}
  local list=build.skillsTab.socketGroupList
  for _,g in ipairs(R.groups) do
    local pi; for i,sg in ipairs(list) do for ai,gm in ipairs(sg.gemList) do if not pi and gm.nameSpec==g[2] then pi=i end end end
    if pi then build.mainSocketGroup=pi; build.modFlag=true; build.buildFlag=true; runCallback("OnFrame"); local m=build.calcsTab.mainOutput; o[g[2]]={m.TotalDPS or 0,m.Speed or 0} end
  end
  return o
end
local base=dps(); for k,v in pairs(base) do io.stderr:write("@@ ",B," ",k," ",v[1],"\n") end
for i,l in ipairs(R.lines) do if (i-1)%M==K then
  modLib.parseMod(l); local keep=cache[l]; cache[l]={{}}; reproc(l)
  local d=dps(); cache[l]=keep; reproc(l)
  local s={}; for k,v in pairs(base) do if v[1]>0 and math.abs(d[k][1]/v[1]-1)>1e-5 then s[#s+1]=string.format("%s %+.2f%%",k,(d[k][1]/v[1]-1)*100) end end
  table.sort(s); io.stderr:write("@@   ",B:sub(1,24)," -[",l,"] ",table.concat(s,"; "),"\n")
end end
