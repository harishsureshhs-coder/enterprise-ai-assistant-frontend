import { useState } from "react";
import { Alert, Box, Button, FormControlLabel, Radio, RadioGroup, TextField, Typography } from "@mui/material";
export default function VisitReviewPreview() {
  const [feedback, setFeedback] = useState("");
  const [mode, setMode] = useState("PRIVATE");
  return (
    <Box sx={{ border: "1px solid", borderColor: "divider", borderRadius: 2, p: 2, mb: 2 }}>
      <Typography variant="subtitle1" fontWeight={700}>Visit review (preview)</Typography>
      <Alert severity="info" sx={{ my: 1 }}>Preview only. Feedback and sharing selections are not saved. Existing insight access is unchanged.</Alert>
      <TextField fullWidth multiline minRows={3} label="Additional business feedback" value={feedback} onChange={e => setFeedback(e.target.value)} inputProps={{ maxLength: 10000 }} sx={{ my: 1 }} />
      <Typography variant="subtitle2">Sharing preference</Typography>
      <RadioGroup value={mode} onChange={e => setMode(e.target.value)}>
        <FormControlLabel value="PRIVATE" control={<Radio />} label="Don't share" />
        <FormControlLabel value="EVERYONE" control={<Radio />} label="Share with authorized users" />
        <FormControlLabel value="SPECIFIC" control={<Radio />} label="Share with specific people" />
      </RadioGroup>
      {mode === "SPECIFIC" && <TextField fullWidth disabled label="Recipient selection (pending authorization)" />}
      <Button fullWidth variant="contained" disabled sx={{ mt: 2 }}>Save Review</Button>
      <Typography variant="caption" color="text.secondary">Saving is pending secure API integration.</Typography>
    </Box>
  );
}
