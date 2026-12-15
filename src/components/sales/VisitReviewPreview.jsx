import { useState } from "react";
import { Alert, Box, Button, Dialog, DialogTitle, DialogContent, DialogActions, Tab, Tabs, FormControlLabel, Radio, RadioGroup, TextField, Typography } from "@mui/material";
export default function VisitReviewPreview({insights, formatInsight}) {
 const [removed,setRemoved]=useState([]);
 const sections=[["visit_summary","Summary"],["customer_needs","Customer Needs"],["opportunities","Opportunities"],["product_interests","Product Interests"],["commercial_terms","Commercial Terms"],["commitments","Commitments"],["next_actions","Next Actions"],["service_issues","Service Issues"],["competitors","Competitors"],["risks","Risks"]];
 const items=sections.flatMap(([key,label])=>{const value=insights?.[key];return (Array.isArray(value)?value:value?[value]:[]).map((item,index)=>({id:key+":"+index,label,item}));});
 const [open,setOpen]=useState(true);
 const [tab,setTab]=useState(0);
 const [feedback,setFeedback]=useState("");
 const [mode,setMode]=useState("PRIVATE");
 return <Box sx={{p:2,border:"1px solid",borderColor:"divider",borderRadius:1}}>
 <Typography variant="subtitle1" fontWeight={700}>Visit insights ready</Typography>
 <Button fullWidth variant="contained" onClick={()=>setOpen(true)}>Review visit insights</Button>
 <Dialog open={open} onClose={()=>setOpen(false)} fullWidth maxWidth="md" keepMounted>
 <DialogTitle>Customer Visit Review</DialogTitle>
 <Tabs value={tab} onChange={(_,v)=>setTab(v)} variant="fullWidth" aria-label="Visit review"><Tab label="Insights"/><Tab label="Feedback"/><Tab label="Sharing"/></Tabs>
 <DialogContent dividers>
 {tab===0 && <Box sx={{display:"grid",gap:1.5}}>
 <Alert severity="warning">Review draft only. Removed details remain in saved visit history until secure persistence is implemented. Do not use this preview to redact shared data.</Alert>
 {items.filter(item=>!removed.includes(item.id)).map(({id,label,item})=><Box key={id} sx={{border:"1px solid",borderColor:"divider",borderRadius:2,p:1.5}}>
 <Box sx={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:1}}><Typography variant="subtitle2" color="primary">{label}</Typography><Button size="small" color="error" onClick={()=>setRemoved(old=>[...old,id])}>Remove</Button></Box>
 <Typography variant="body2" sx={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{formatInsight(item)}</Typography></Box>)}
 <Box sx={{display:"flex",justifyContent:"space-between",alignItems:"center"}}><Typography variant="caption">{items.length-removed.length} retained · {removed.length} removed in draft</Typography><Button disabled={!removed.length} onClick={()=>setRemoved([])}>Undo removals</Button></Box>
 </Box>}
 {tab===1 && <><Typography variant="body2" sx={{mb:2}}>Additional business information not captured in the recording.</Typography><TextField fullWidth multiline minRows={6} label="Additional business feedback" value={feedback} onChange={e=>setFeedback(e.target.value)} inputProps={{maxLength:10000}}/></>}
 {tab===2 && <><Alert severity="info">Preview only. Sharing selections are not saved and existing access is unchanged.</Alert><RadioGroup value={mode} onChange={e=>setMode(e.target.value)}><FormControlLabel value="PRIVATE" control={<Radio/>} label="Don't share"/><FormControlLabel value="EVERYONE" control={<Radio/>} label="Share with authorized users"/><FormControlLabel value="SPECIFIC" control={<Radio/>} label="Share with specific people"/></RadioGroup>{mode==="SPECIFIC" && <TextField fullWidth disabled label="Recipient selection pending authorization"/>}</>}
 </DialogContent>
 <DialogActions><Button onClick={()=>setOpen(false)}>Return to chat</Button>{tab>0&&<Button onClick={()=>setTab(tab-1)}>Back</Button>}{tab<2?<Button variant="contained" onClick={()=>setTab(tab+1)}>Continue</Button>:<Button variant="contained" disabled>Save Review</Button>}</DialogActions>
 <Typography variant="caption" sx={{px:3,pb:2}}>Feedback and sharing persistence are pending secure API integration.</Typography>
 </Dialog></Box>;
}
