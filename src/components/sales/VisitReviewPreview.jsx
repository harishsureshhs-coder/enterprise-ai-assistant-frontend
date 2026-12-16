import { useEffect, useState } from "react";
import { Alert, Box, Button, Dialog, DialogTitle, DialogContent, DialogActions, Tab, Tabs, FormControlLabel, Radio, RadioGroup, TextField, Typography } from "@mui/material";
import { getVisitReview, saveVisitReview } from "../../services/salesVisitApi";
export default function VisitReviewPreview({insights, formatInsight, visitId}) {
 const [review,setReview]=useState(null);
 const [saved,setSaved]=useState(false);
 const [viewOpen,setViewOpen]=useState(false);
 const [viewData,setViewData]=useState(null);
 const [viewError,setViewError]=useState("");
 const [notice,setNotice]=useState("");
 useEffect(()=>{
   let cancelled=false;
   if(!viewOpen || !visitId)return;
   setViewData(null);setViewError("");
   getVisitReview(visitId).then(data=>{
     if(cancelled)return;
     if(!(data.review_version>0) || !data.reviewed_insights)throw new Error("No saved review available.");
     setViewData(data);
   }).catch(()=>{if(!cancelled)setViewError("Saved insights unavailable. Close and reopen to retry.");});
   return ()=>{cancelled=true;};
 },[viewOpen,visitId]);
 const [error,setError]=useState("");
 const [saving,setSaving]=useState(false);
 const [reload,setReload]=useState(0);
 const [removed,setRemoved]=useState([]);
 const sections=[["visit_summary","Summary"],["customer_needs","Customer Needs"],["opportunities","Opportunities"],["product_interests","Product Interests"],["commercial_terms","Commercial Terms"],["commitments","Commitments"],["next_actions","Next Actions"],["service_issues","Service Issues"],["competitors","Competitors"],["risks","Risks"]];
 const items=sections.flatMap(([key,label])=>{const value=(review?.reviewed_insights ?? review?.original_insights ?? insights)?.[key];return (Array.isArray(value)?value:value?[value]:[]).map((item,index)=>({id:key+":"+index,label,item}));});
 const [open,setOpen]=useState(true);
 const [tab,setTab]=useState(0);
 const [feedback,setFeedback]=useState("");
 const [mode,setMode]=useState("PRIVATE");
 useEffect(()=>{
   if (!open || !visitId) return;
   let cancelled=false;
   setReview(null); setError("");
   getVisitReview(visitId).then(data=>{
     if(cancelled)return;
     setReview(data);setSaved(data.review_version>0 && !!data.reviewed_insights);setRemoved([]);setMode(data.sharing_mode || "PRIVATE");
   }).catch(()=>{if(!cancelled)setError("Saved review unavailable. Changes cannot be saved until access is verified.");});
   return ()=>{cancelled=true;};
 },[open,visitId,reload]);
 async function save(){
   if(!review || saving)return;
   setSaving(true);setError("");
   const reviewed_insights=Object.fromEntries(sections.map(([key])=>{
     const retained=items.filter(x=>x.id.startsWith(key+":")&&!removed.includes(x.id)).map(x=>x.item);
     return [key,key==="visit_summary"?(retained[0]||""):retained];
   }));
   try{
     const result=await saveVisitReview(visitId,{reviewed_insights,expected_version:review.review_version,feedback,sharing_mode:mode,recipients:mode==="SPECIFIC"?review.recipients:[]});
     if(!(result.review_version>0) || !result.reviewed_insights)throw new Error("Save not confirmed.");
     setReview(result);setSaved(true);setRemoved([]);setFeedback("");setNotice("Visit insights saved successfully.");setOpen(false);
   }catch(e){setError(e.status===409?"Review changed. Reload before saving again.":"Save failed. Review has not been confirmed saved.");setReview(null);}
   finally{setSaving(false);}
 }
 return <Box sx={{p:2,border:"1px solid",borderColor:"divider",borderRadius:1}}>
 <Typography variant="subtitle1" fontWeight={700}>Visit insights ready</Typography>
 {notice && <Alert severity="success" onClose={()=>setNotice("")}>{notice}</Alert>}
 <Button fullWidth variant="contained" onClick={()=>{if(saved)setViewOpen(true);else setOpen(true);}}>{saved?"View Insights":"Review visit insights"}</Button>
 {saved && <Button fullWidth onClick={()=>{setTab(0);setOpen(true);}}>Review saved insights</Button>}
 <Dialog open={viewOpen} onClose={()=>setViewOpen(false)} fullWidth maxWidth="md">
 <DialogTitle>Customer Visit Insights</DialogTitle>
 <DialogContent dividers>
 {viewError?<Alert severity="error">{viewError}</Alert>:!viewData?<Typography>Loading saved insights…</Typography>:<Box sx={{display:"grid",gap:2}}>
 {sections.map(([key,label])=>{
   const value=viewData.reviewed_insights[key];
   const entries=(Array.isArray(value)?value:value?[value]:[]).filter(x=>x!=null && x!=="");
   if(!entries.length)return null;
   return <Box key={key}><Typography variant="subtitle1" fontWeight={700} color="primary">{key==="visit_summary"?"Visit overview":label}</Typography>
   {key==="visit_summary"?<Typography variant="body2" sx={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{formatInsight(entries[0])}</Typography>:<Box component="ul" sx={{pl:2.5,my:0.5}}>{entries.map((entry,i)=><Typography component="li" variant="body2" key={i} sx={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{formatInsight(entry)}</Typography>)}</Box>}</Box>;
 })}
 {Array.isArray(viewData.feedback)&&viewData.feedback.some(x=>typeof x==="string"&&x.trim())&&<Box><Typography variant="subtitle1" fontWeight={700} color="primary">Remarks</Typography>{viewData.feedback.filter(x=>typeof x==="string"&&x.trim()).map((remark,i)=><Typography key={i} variant="body2" sx={{whiteSpace:"pre-wrap",overflowWrap:"anywhere",mb:1}}>{remark}</Typography>)}</Box>}
 <Typography variant="caption">Sharing preference: {({PRIVATE:"Don't share",EVERYONE:"Everyone",SPECIFIC:"Specific people"})[viewData.sharing_mode]||"Unknown"}. Cross-user access is not enabled.</Typography>
 </Box>}
 </DialogContent><DialogActions><Button onClick={()=>setViewOpen(false)}>Close</Button></DialogActions>
 </Dialog>
 <Dialog open={open} onClose={()=>{if(!saving)setOpen(false);}} fullWidth maxWidth="md" keepMounted>
 <DialogTitle>Customer Visit Review</DialogTitle>
 <Tabs value={tab} onChange={(_,v)=>setTab(v)} variant="fullWidth" aria-label="Visit review"><Tab label="Insights"/><Tab label="Feedback"/><Tab label="Sharing"/></Tabs>
 <DialogContent dividers>
 {error && <Alert severity="warning" action={<Button onClick={()=>setReload(n=>n+1)}>Reload</Button>}>{error}</Alert>}
 {review && <Alert severity="info">Saved review version: {review.review_version}</Alert>}
 {tab===0 && <Box sx={{display:"grid",gap:1.5}}>
 <Alert severity="warning">Remove incorrect details and save the review. Original generated insights remain stored separately.</Alert>
 {items.filter(item=>!removed.includes(item.id)).map(({id,label,item})=><Box key={id} sx={{border:"1px solid",borderColor:"divider",borderRadius:2,p:1.5}}>
 <Box sx={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:1}}><Typography variant="subtitle2" color="primary">{label}</Typography><Button size="small" disabled={saving} color="error" onClick={()=>setRemoved(old=>[...old,id])}>Remove</Button></Box>
 <Typography variant="body2" sx={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{formatInsight(item)}</Typography></Box>)}
 <Box sx={{display:"flex",justifyContent:"space-between",alignItems:"center"}}><Typography variant="caption">{items.length-removed.length} retained · {removed.length} removed in draft</Typography><Button disabled={saving||!removed.length} onClick={()=>setRemoved([])}>Undo removals</Button></Box>
 </Box>}
 {tab===1 && <><Typography variant="body2" sx={{mb:2}}>Additional business information not captured in the recording.</Typography><TextField fullWidth multiline minRows={6} label="Additional business feedback" disabled={saving} value={feedback} onChange={e=>setFeedback(e.target.value)} inputProps={{maxLength:10000}}/></>}
 {tab===2 && <><Alert severity="info">Sharing preferences are stored with the review. Cross-user access is not enabled.</Alert><RadioGroup value={mode} onChange={e=>setMode(e.target.value)}><FormControlLabel value="PRIVATE" control={<Radio disabled={saving}/>} label="Don't share"/><FormControlLabel value="EVERYONE" control={<Radio/>} label="Share with everyone"/><FormControlLabel value="SPECIFIC" control={<Radio/>} label="Share with specific people"/></RadioGroup>{mode==="SPECIFIC" && <TextField fullWidth disabled label="Recipient selection pending authorization"/>}</>}
 </DialogContent>
 <DialogActions><Button disabled={saving} onClick={()=>setOpen(false)}>Return to chat</Button>{tab>0&&<Button onClick={()=>setTab(tab-1)}>Back</Button>}{tab<2?<Button variant="contained" onClick={()=>setTab(tab+1)}>Continue</Button>:<Button variant="contained" disabled={!review || saving || (mode==="SPECIFIC"&&!review.recipients?.length)} onClick={save}>{saving?"Saving…":"Save Review"}</Button>}</DialogActions>
 <Typography variant="caption" sx={{px:3,pb:2}}>Saved reviews require verified visit ownership.</Typography>
 </Dialog></Box>;
}
