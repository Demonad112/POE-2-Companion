-- PoB's own item/rune/unique/tree lines from the shipped ModCache keys
local S="/tmp/silent-offence"
local L=dofile(S.."/repo/tools/pob2/export/lib.lua"); L.pob.init(); local json=require("dkjson")
local c=LoadModule and {} ; local keys=L.array()
local f=io.open("Data/ModCache.lua"); local t=f:read("*a"); f:close()
local o=L.array(); for k in t:gmatch('c%["(.-)"%]=') do o[#o+1]={src="x",id="cache",lines={(k:gsub('\\"','"'):gsub("\\n"," "))}} end
local w=io.open(S.."/units-cache.json","w"); w:write(json.encode(o)); w:close(); io.stderr:write("@@ ",#o,"\n")
