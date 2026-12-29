local S="/tmp/silent-offence"
local L=dofile(S.."/repo/tools/pob2/export/lib.lua"); local pob=L.pob; pob.init()
local json=require("dkjson"); local f=io.open(S.."/pats.json"); local P=json.decode(f:read("*a")); f:close()
local STRIP={Condition=1,ActorCondition=1,ItemCondition=1,MultiplierThreshold=1,StatThreshold=1,SocketedIn=1,Multiplier=1,Limit=1}
local function force(m)
  local o={} ; for k,v in pairs(m) do if type(k)~="number" then o[k]=v end end
  for _,t in ipairs(m) do if not STRIP[t.type] then o[#o+1]=copyTable(t) end end
  if type(o.value)=="table" and o.value.mod then o.value=copyTable(o.value,true); o.value.mod=force(o.value.mod) end
  return o
end
local OUT={"TotalDPS","Speed","CritChance","CritMultiplier","AverageHit","AverageDamage","HitChance","ReloadTime","CombinedDPS","TotalDotDPS","WithDotDPS"}
local res=L.array()
for ji=1,#JOBS,2 do
  local n,grp=JOBS[ji],JOBS[ji+1]
  local x=io.open(S.."/xml/"..n..".xml"):read("*a"); assert(not pob.load(x))
  local list=build.skillsTab.socketGroupList; local gi
  for i,sg in ipairs(list) do for ai,g in ipairs(sg.gemList) do if not gi and g.nameSpec==grp then gi=i end end end
  assert(gi,"no group "..grp); build.mainSocketGroup=gi; build.modFlag=true; build.buildFlag=true; runCallback("OnFrame")
  local calc,base=build.calcsTab:GetMiscCalculator()
  local b=L.object(); for _,k in ipairs(OUT) do if type(base[k])=="number" then b[k]=base[k] end end
  io.stderr:write("@@ ",n," ",build.calcsTab.mainEnv.player.mainSkill.activeEffect.grantedEffect.name," ",tostring(base.TotalDPS),"\n")
  local function run(mods)
    local ml=new("ModList"):ModList(); for _,m in ipairs(mods) do ml:AddMod(modLib.setSource(m,"Test")) end
    local node={id=999999,modList=ml,finalModList=ml,mods={},sd={},type="Normal",dn="t",alloc=false,path={}}
    local ok,o=pcall(calc,{addNodes={[node]=true}}); if not ok then return {err=tostring(o):sub(1,120)} end
    local d,any=L.object(),false
    for _,k in ipairs(OUT) do local v,w=o[k],base[k]; if type(v)=="number" and type(w)=="number" and math.abs(v-w)>1e-6*math.max(1,math.abs(w)) and v==v and math.abs(v)<1e300 then d[k]=w~=0 and (v/w-1)*100 or "new"; any=true end end
    return any and d or nil
  end
  local hits=L.object()
  for pi,p in ipairs(P) do if not SH or pi%SH==SI then
    local mods=modLib.parseMod(p[2]) or {}
    local fm={}; for i,m in ipairs(mods) do fm[i]=force(m) end
    local r=run(fm); local r2=#mods>0 and (r or nil) and run(mods)
    if r then hits[p[1]]={forced=r,asis=r2 or nil} end
  end end
  res[#res+1]={build=n,skill=grp,base=b,hits=hits}
end
local o=io.open(S.."/sweep."..NAME..".json","w"); o:write(json.encode(res)); o:close()
