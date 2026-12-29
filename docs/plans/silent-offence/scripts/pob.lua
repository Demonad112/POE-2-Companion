local S="/tmp/silent-offence"
local L=dofile(S.."/repo/tools/pob2/export/lib.lua"); L.pob.init()
local json=require("dkjson")
local f=io.open(S.."/"..(IN or "units.json")); local U=json.decode(f:read("*a")); f:close()
local function enc(m,depth)
  if type(m)~="table" or depth>5 then return tostring(m) end
  local o=L.object()
  for k,v in pairs(m) do
    if type(k)=="number" then o.tags=o.tags or L.array(); if type(v)=="table" then o.tags[#o.tags+1]=enc(v,depth+1) end
    elseif k=="flags" then if v~=0 then o.flags=L.flagNames(v,ModFlag) end
    elseif k=="keywordFlags" then if v~=0 then o.kw=L.flagNames(v,KeywordFlag) end
    elseif k=="skillType" and type(v)=="number" then o.skillType=(L.reverse(SkillType))[v]
    elseif type(v)=="table" then o[k]=enc(v,depth+1)
    elseif type(v)=="function" then o[k]="fn"
    elseif type(v)=="number" and (v~=v or v==math.huge or v==-math.huge) then o[k]=tostring(v)
    else o[k]=v end
  end
  return o
end
local cache={}
local out=L.array()
for ui,u in ipairs(U) do
  local segs=L.array(); local i=1
  local maxj = u.src=="tree" and #u.lines or nil
  while u.lines[i] do
    local list,extra=modLib.parseMod(u.lines[i]); local e=i
    if not list or extra then
      for j=i+1,(maxj or math.min(i+1,#u.lines)) do
        local l2,x2=modLib.parseMod(table.concat(u.lines," ",i,j),true)
        if l2 and not x2 then list,extra,e=l2,x2,j break end
      end
    end
    local text=table.concat(u.lines," ",i,e)
    if not cache[text] then
      local r=L.object(); r.ok=(list and not extra) or false; r.extra=extra or nil
      r.mods=L.array(); for k,m in ipairs(list or {}) do r.mods[k]=enc(m,0) end
      cache[text]=r
    end
    segs[#segs+1]=L.array({i,e,text}); i=e+1
  end
  out[ui]=segs
end
local o=io.open(S.."/"..(OUT or "pob.json"),"w"); o:write(json.encode({segs=out,parsed=cache})); o:close()
