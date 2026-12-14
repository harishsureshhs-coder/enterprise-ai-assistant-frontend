import { dataColors } from "../../theme/boschTokens";
import { useState } from "react";
import { Box, Button, Paper, Stack, Typography, TextField, MenuItem, Dialog, DialogTitle, DialogContent, Menu } from "@mui/material";

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";

export default function TurnoverExplorer({ rows, category, generatedQuery, executionTime, onSuggestionClick }) {
  const [filters, setFilters] = useState(false);
  const [menu, setMenu] = useState(null);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [period, setPeriod] = useState("YTD");
  const [asOf, setAsOf] = useState("");
  const [breakdown, setBreakdown] = useState("region");
  const [expanded, setExpanded] = useState(false);
  const [unit, setUnit] = useState("Mn");
  const [view, setView] = useState("chart");
  const [ascending, setAscending] = useState(false);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [exclude, setExclude] = useState(false);
  const sorted = [...rows].sort((a,b)=>b.turnover-a.turnover);
  const leader = sorted[0];
  const total = rows.reduce((s,r)=>s+r.turnover,0);
  const scale = unit==="Cr"?1e7:1e6;
  const format = n=>"₹"+(n/scale).toLocaleString("en-IN",{minimumFractionDigits:2,maximumFractionDigits:2})+" "+unit;
  const share = n=>total>0 && rows.every(r=>r.turnover>=0)?(n/total*100).toFixed(2)+"%":"—";
  const visible = sorted.filter(r=>(!exclude||r!==leader)&&String(r[category]??"").toLowerCase().includes(search.toLowerCase()));
  if(ascending) visible.reverse();
  const max = Math.max(1,...visible.map(r=>Math.abs(r.turnover)));
  const detail = visible.find(r=>String(r[category])===selected);
  const exportCsv = ()=>{
    const cell = v=>{let s=String(v??"");if(typeof v!=="number"&&/^\s*[=+@-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';};
    const csv=[[category,"Turnover (INR)"],...visible.map(r=>[r[category],r.turnover])].map(r=>r.map(cell).join(",")).join("\r\n");
    const url=URL.createObjectURL(new Blob(["\uFEFF",csv],{type:"text/csv;charset=utf-8"}));
    const a=document.createElement("a");a.href=url;a.download="turnover.csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  const canShare = rows.every(r=>r.turnover>=0) && visible.some(r=>r.turnover>0);
  const palette = dataColors;
  const pieData = visible.filter(r=>r.turnover>0).map(r=>({name:String(r[category]??"Unknown"),value:r.turnover,key:String(r[category])}));
  const visibleTotal = visible.reduce((sum,row)=>sum+row.turnover,0);
  const isDate = v => /^20\d{2}-\d{2}-\d{2}$/.test(v) && Number.isFinite(Date.parse(v)) && new Date(v).toISOString().slice(0,10)===v;
  const validRange = isDate(fromDate) && isDate(toDate) && fromDate<=toDate;
  const displayCategory = category.toLowerCase()==="region desc"?"Region":category;
  const validDate = /^20\d{2}-\d{2}-\d{2}$/.test(asOf) && Number.isFinite(Date.parse(asOf)) && new Date(asOf).toISOString().slice(0,10)===asOf;
  const submit = q=>{setExpanded(false);onSuggestionClick(q);};
  const content = <Box className="analytics-result" sx={{maxWidth:1100,mx:"auto",display:"flex",flexDirection:"column",gap:2}}>
    <Stack direction="row" justifyContent="space-between" alignItems="center"><Typography variant="h6" fontWeight={700}>Turnover by {displayCategory}</Typography><Stack direction="row" gap={1}><Button size="small" variant="outlined" onClick={()=>setFilters(!filters)} aria-expanded={filters}>Filters</Button><Button size="small" onClick={()=>setExpanded(!expanded)}>{expanded?"Collapse":"Expand"}</Button><Button size="small" aria-label="More options" onClick={e=>setMenu(e.currentTarget)}>⋯</Button></Stack></Stack>
    <Box sx={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(145px,1fr))",gap:1}}>
      {[["Returned turnover",format(total)],["Leading "+displayCategory,String(leader[category]??"Unknown")+" · "+format(leader.turnover)],["Leading share",share(leader.turnover)]].map(([label,value])=><Paper key={label} elevation={0} sx={{p:1.5,borderRadius:2,minWidth:0,bgcolor:"action.hover"}}><Typography variant="caption" color="text.secondary">{label}</Typography><Typography fontWeight={700} sx={{overflowWrap:"anywhere",fontSize:{xs:"1.15rem",md:"1.45rem"},mt:0.5}}>{value}</Typography></Paper>)}
    </Box>
    <Typography variant="caption">Totals and shares refer to returned groups, not necessarily all sales.</Typography>
    <Stack direction="row" flexWrap="wrap" gap={1}>
      <Button variant={view==="chart"?"contained":"outlined"} onClick={()=>setView("chart")}>Chart</Button>
      <Button disabled={!canShare} variant={view==="share"?"contained":"outlined"} onClick={()=>setView("share")}>Contribution</Button>
      <Button variant={view==="table"?"contained":"outlined"} onClick={()=>setView("table")}>Table</Button>
    </Stack>
    <Menu anchorEl={menu} open={Boolean(menu)} onClose={()=>setMenu(null)}>
      <MenuItem onClick={()=>{setUnit(unit==="Mn"?"Cr":"Mn");setMenu(null);}}>Switch to {unit==="Mn"?"crores":"millions"}</MenuItem>
      <MenuItem onClick={()=>{setAscending(!ascending);setMenu(null);}}>{ascending?"Highest first":"Lowest first"}</MenuItem>
      <MenuItem onClick={()=>{setExclude(!exclude);setMenu(null);}}>{exclude?"Include leader":"Exclude leader"}</MenuItem>
      <MenuItem onClick={()=>{exportCsv();setMenu(null);}}>Export CSV</MenuItem>
    </Menu>
    {filters && <Box sx={{p:2,bgcolor:"action.hover",borderRadius:2,display:"flex",flexDirection:"column",gap:2}}>
      <TextField size="small" fullWidth label={"Search "+displayCategory} value={search} onChange={e=>setSearch(e.target.value)}/>
      {typeof onSuggestionClick==="function" && <>
        <Typography variant="subtitle2">IAM time period</Typography>
        <Box sx={{display:"grid",gridTemplateColumns:{xs:"1fr",sm:"repeat(2,minmax(0,1fr))"},gap:2}}>
          <TextField select size="small" label="Period" value={period} onChange={e=>setPeriod(e.target.value)}>{["MTD","QTD","YTD","LTM","previous month","previous year","rolling 3 months","rolling 6 months","custom"].map(v=><MenuItem key={v} value={v}>{v==="custom"?"Custom date range":v}</MenuItem>)}</TextField>
          {period==="custom"?<><TextField type="date" size="small" label="From Date" InputLabelProps={{shrink:true}} value={fromDate} onChange={e=>setFromDate(e.target.value)}/><TextField type="date" size="small" label="To Date" InputLabelProps={{shrink:true}} value={toDate} onChange={e=>setToDate(e.target.value)} error={Boolean(fromDate&&toDate&&!validRange)} helperText={fromDate&&toDate&&!validRange?"Choose valid dates in chronological order":""}/></>:<TextField type="date" size="small" label="As of" InputLabelProps={{shrink:true}} value={asOf} onChange={e=>setAsOf(e.target.value)}/>}
          <Button variant="contained" disabled={period==="custom"?!validRange:!validDate} onClick={()=>{setFilters(false);submit(period==="custom"?"Show IAM TGS from "+fromDate+" to "+toDate:"Show IAM TGS "+period+" as of "+asOf);}}>Apply period</Button>
        </Box>
        <Typography variant="caption" color="text.secondary">Period requests retrieve a new IAM total. Breakdown uses the active conversation.</Typography>
        <Stack direction="row" gap={2} alignItems="center"><TextField select fullWidth size="small" label="Breakdown" value={breakdown} onChange={e=>setBreakdown(e.target.value)}>{["region","zone","customer","product","CBF","customer category"].map(v=><MenuItem key={v} value={v}>{v}</MenuItem>)}</TextField><Button variant="outlined" onClick={()=>{setFilters(false);submit("Breakdown by "+breakdown);}}>Apply</Button></Stack>
      </>}
    </Box>}
    <Typography variant="caption">{visible.length} of {rows.length} groups</Typography>
    {!visible.length?<Typography>No matching groups.</Typography>:view==="share" && canShare ? <Stack gap={1}><Typography variant="caption">Donut shows visible groups; legend shares use all returned groups.</Typography><Box sx={{display:"grid",gridTemplateColumns:{xs:"1fr",md:"minmax(0,1fr) minmax(0,1fr)"},gap:2,alignItems:"center"}}><Box sx={{height:expanded?320:260,minWidth:0,position:"relative"}}><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={pieData} dataKey="value" nameKey="name" innerRadius="55%" outerRadius="85%" onClick={entry=>setSelected(entry.key ?? entry.payload?.key)}>{pieData.map((r,i)=><Cell key={i} fill={palette[i%palette.length]} stroke={selected===r.key?"#111827":"none"} strokeWidth={2}/>)}</Pie><Tooltip contentStyle={{backgroundColor:"#004975",color:"#FFFFFF"}} itemStyle={{color:"#FFFFFF"}} labelStyle={{color:"#FFFFFF"}} formatter={v=>format(Number(v))}/></PieChart></ResponsiveContainer><Box sx={{position:"absolute",top:"50%",left:"50%",transform:"translate(-50%,-50%)",pointerEvents:"none",textAlign:"center"}}><Typography variant="caption">Visible turnover</Typography><Typography fontWeight={700}>{format(visibleTotal)}</Typography></Box></Box><Stack sx={{maxHeight:expanded?360:260,overflowY:"auto"}}>{pieData.map((r,i)=><Button key={i} onClick={()=>setSelected(r.key)} sx={{justifyContent:"space-between",textTransform:"none"}}><Box sx={{display:"flex",alignItems:"center",gap:1,minWidth:0}}><Box sx={{width:10,height:10,borderRadius:1,bgcolor:palette[i%palette.length],flexShrink:0}}/><span>{r.name}</span></Box><span>{share(r.value)}</span></Button>)}</Stack></Box></Stack>:view!=="table"?<Stack gap={1} sx={{maxHeight:480,overflowY:"auto"}}>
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
    {typeof onSuggestionClick==="function" && <Stack direction="row" flexWrap="wrap" gap={1} alignItems="center"><Typography variant="caption" color="text.secondary">Explore · current chat</Typography>{[["Customers","Show top 5 customers"],["Products","Show top 10 products"],["Zones","Breakdown by zone"]].map(([label,q])=><Button key={q} size="small" variant="text" onClick={()=>submit(q)}>{label} ›</Button>)}</Stack>}
    {generatedQuery&&<details className="query-details"><summary>View generated SQL</summary><pre className="generated-query">{generatedQuery}</pre></details>}
    {executionTime!=null&&<div className="analytics-execution-time">Execution time: {(executionTime/1000).toFixed(2)} seconds</div>}
  </Box>;
  return expanded ? <Dialog open fullScreen onClose={()=>setExpanded(false)}><DialogTitle>Sales analytics</DialogTitle><DialogContent dividers>{content}</DialogContent></Dialog> : content;
}
