import { dataColors } from "../../theme/boschTokens";
import { useState } from "react";
import { Box, Button, Paper, Stack, Typography, TextField, MenuItem } from "@mui/material";

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";

export default function TurnoverExplorer({ rows, category, generatedQuery, executionTime }) {
  const [unit, setUnit] = useState("Mn");
  const [view, setView] = useState("chart");
  const [ascending, setAscending] = useState(false);
  const [selected, setSelected] = useState(null);
  const sorted = [...rows].sort((a,b)=>b.turnover-a.turnover);
  const leader = sorted[0];
  const total = rows.reduce((s,r)=>s+r.turnover,0);
  const scale = {Actual:1,K:1000,Mn:1e6,Cr:1e7}[unit];
  const format = n=>"₹"+(n/scale).toLocaleString("en-IN",{minimumFractionDigits:2,maximumFractionDigits:2})+(unit==="Actual"?"":" "+unit);
  const share = n=>total>0 && rows.every(r=>r.turnover>=0)?(n/total*100).toFixed(2)+"%":"—";
  const visible = [...sorted];
  if(ascending) visible.reverse();
  const max = Math.max(1,...visible.map(r=>Math.abs(r.turnover)));
  const detail = visible.find(r=>String(r[category])===selected);
  const exportCsv = ()=>{
    const cell = v=>{let s=String(v??"");if(typeof v!=="number"&&/^\s*[=+@-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';};
    const csv=[[category,"Turnover (INR)","Share of returned total"],...visible.map(r=>[r[category],r.turnover,share(r.turnover)])].map(r=>r.map(cell).join(",")).join("\r\n");
    const url=URL.createObjectURL(new Blob(["\uFEFF",csv],{type:"text/csv;charset=utf-8"}));
    const a=document.createElement("a");a.href=url;a.download="turnover.csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  const canShare = rows.every(r=>r.turnover>=0) && visible.some(r=>r.turnover>0);
  const palette = dataColors;
  const pieData = visible.filter(r=>r.turnover>0).map(r=>({name:String(r[category]??"Unknown"),value:r.turnover,key:String(r[category])}));
  const visibleTotal = visible.reduce((sum,row)=>sum+row.turnover,0);
  const displayCategory = category.toLowerCase()==="region desc"?"Region":category;
  const content = <Box className="analytics-result" sx={{maxWidth:1100,mx:"auto",display:"flex",flexDirection:"column",gap:2}}>
    <Stack direction="row" justifyContent="space-between" alignItems="center"><Typography variant="h6" fontWeight={700}>Turnover by {displayCategory}</Typography></Stack>
    <Box sx={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(145px,1fr))",gap:1}}>
      {[["Returned turnover",format(total)],["Leading "+displayCategory,String(leader[category]??"Unknown")+" · "+format(leader.turnover)],["Leading share",share(leader.turnover)]].map(([label,value])=><Paper key={label} elevation={0} sx={{p:1.5,borderRadius:2,minWidth:0,bgcolor:"action.hover"}}><Typography variant="caption" color="text.secondary">{label}</Typography><Typography fontWeight={700} sx={{overflowWrap:"anywhere",fontSize:{xs:"1.15rem",md:"1.45rem"},mt:0.5}}>{value}</Typography></Paper>)}
    </Box>
    <Typography variant="caption">Totals and shares refer to returned groups, not necessarily all sales.</Typography>
    <Stack direction="row" flexWrap="wrap" gap={1}>
      <Button variant={view==="chart"?"contained":"outlined"} onClick={()=>setView("chart")}>Chart</Button>
      <Button disabled={!canShare} variant={view==="share"?"contained":"outlined"} onClick={()=>setView("share")}>Contribution</Button>
      <Button variant={view==="table"?"contained":"outlined"} onClick={()=>setView("table")}>Table</Button>
    </Stack>
    <Stack direction="row" flexWrap="wrap" gap={1} alignItems="center">
      <TextField select size="small" label="Unit" value={unit} onChange={e=>setUnit(e.target.value)} sx={{minWidth:110}}>{[["Actual","Actuals"],["K","Thousands"],["Mn","Millions"],["Cr","Crores"]].map(([v,l])=><MenuItem key={v} value={v}>{l}</MenuItem>)}</TextField>
      <TextField select size="small" label="Sort" value={ascending?"asc":"desc"} onChange={e=>setAscending(e.target.value==="asc")} sx={{minWidth:135}}><MenuItem value="desc">Highest first</MenuItem><MenuItem value="asc">Lowest first</MenuItem></TextField>
      <Button size="small" variant="outlined" onClick={exportCsv}>Export CSV</Button>
    </Stack>
    <Typography variant="caption">{visible.length} of {rows.length} groups</Typography>
    {!visible.length?<Typography>No matching groups.</Typography>:view==="share" && canShare ? <Stack gap={1}><Typography variant="caption">Donut shows visible groups; legend shares use all returned groups.</Typography><Box sx={{display:"grid",gridTemplateColumns:{xs:"1fr",md:"minmax(0,1fr) minmax(0,1fr)"},gap:2,alignItems:"center"}}><Box sx={{height:260,minWidth:0,position:"relative"}}><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={pieData} dataKey="value" nameKey="name" innerRadius="55%" outerRadius="85%" onClick={entry=>setSelected(entry.key ?? entry.payload?.key)}>{pieData.map((r,i)=><Cell key={i} fill={palette[i%palette.length]} stroke={selected===r.key?"#111827":"none"} strokeWidth={2}/>)}</Pie><Tooltip contentStyle={{backgroundColor:"#004975",color:"#FFFFFF"}} itemStyle={{color:"#FFFFFF"}} labelStyle={{color:"#FFFFFF"}} formatter={v=>format(Number(v))}/></PieChart></ResponsiveContainer><Box sx={{position:"absolute",top:"50%",left:"50%",transform:"translate(-50%,-50%)",pointerEvents:"none",textAlign:"center"}}><Typography variant="caption">Visible turnover</Typography><Typography fontWeight={700}>{format(visibleTotal)}</Typography></Box></Box><Stack sx={{maxHeight:260,overflowY:"auto"}}>{pieData.map((r,i)=><Button key={i} onClick={()=>setSelected(r.key)} sx={{justifyContent:"space-between",textTransform:"none"}}><Box sx={{display:"flex",alignItems:"center",gap:1,minWidth:0}}><Box sx={{width:10,height:10,borderRadius:1,bgcolor:palette[i%palette.length],flexShrink:0}}/><span>{r.name}</span></Box><span>{share(r.value)}</span></Button>)}</Stack></Box></Stack>:view!=="table"?<Stack gap={1} sx={{maxHeight:480,overflowY:"auto"}}>
      {visible.map((r,i)=><Box component="button" type="button" key={i} aria-pressed={selected===String(r[category])} onClick={()=>setSelected(String(r[category]))} sx={{textAlign:"left",font:"inherit",color:"text.primary",backgroundColor:"background.paper",border:"1px solid",borderColor:selected===String(r[category])?"primary.main":"divider",borderRadius:2,p:1.5,cursor:"pointer"}}>
        <Stack direction="row" justifyContent="space-between" gap={1}><Typography variant="body2" sx={{overflowWrap:"anywhere"}}>{String(r[category]??"Unknown")}</Typography><Typography variant="body2" fontWeight={600}>{format(r.turnover)}</Typography></Stack>
        <Box sx={{height:12,mt:1,bgcolor:"action.hover",borderRadius:1}}><Box sx={{height:"100%",width:(Math.abs(r.turnover)/max*100)+"%",bgcolor:r.turnover<0?"error.main":"primary.main",borderRadius:1}}/></Box>
      </Box>)}
    </Stack>:<div className="result-table-container"><table className="result-table"><thead><tr><th>{category}</th><th>Turnover</th><th>Share of returned total</th></tr></thead><tbody>{visible.map((r,i)=><tr key={i}><td><Button size="small" onClick={()=>setSelected(String(r[category]))}>{String(r[category]??"Unknown")}</Button></td><td>{format(r.turnover)}</td><td>{share(r.turnover)}</td></tr>)}</tbody></table></div>}
    {detail&&<Paper variant="outlined" sx={{p:2,borderRadius:2}}><Stack direction="row" justifyContent="space-between"><Typography fontWeight={700}>{String(detail[category]??"Unknown")}</Typography><Button onClick={()=>setSelected(null)}>Clear</Button></Stack><Typography variant="h6">{format(detail.turnover)}</Typography><Typography variant="body2">Share of returned total: {share(detail.turnover)}</Typography></Paper>}
    <Box sx={{borderTop:"1px solid",borderColor:"divider",pt:2}}>
      <Typography variant="subtitle2">Key insight</Typography>
      <Typography variant="body2" color="text.secondary">{String(leader[category]??"Unknown")} leads with {format(leader.turnover)} ({share(leader.turnover)} of returned turnover).</Typography>
    </Box>
    {generatedQuery&&<details className="query-details"><summary>View generated SQL</summary><pre className="generated-query">{generatedQuery}</pre></details>}
    {executionTime!=null&&<div className="analytics-execution-time">Execution time: {(executionTime/1000).toFixed(2)} seconds</div>}
  </Box>;
  return content;
}
