import {
  Box,
  Paper,
  Typography,
  Button,
} from "@mui/material";

import AnalyticsResult from "../analytics/AnalyticsResult";

function AIMessage({
  message,
  onSuggestionClick,
}) {
  const engine =
    message.engine ||
    message.queryType ||
    "";

  const isGeneralChat =
    engine === "CHAT";

  const answer =
    message.answer ||
    message.content ||
    message.text ||
    message.summary ||
    "";

  const executiveSummary =
    message.executiveSummary ||
    message.executive_summary ||
    null;

  const keyInsights =
    Array.isArray(message.keyInsights)
      ? message.keyInsights
      : Array.isArray(message.key_insights)
      ? message.key_insights
      : [];

  const visual =
    message.visual || null;

  const rows =
    Array.isArray(message.rows)
      ? message.rows
      : [];

  const suggestions =
    Array.isArray(message.suggestions)
      ? message.suggestions
      : [];

  const followUps = [...new Set(suggestions.map(s => typeof s === "string" ? s : s?.question || s?.text || "").map(s => s.trim()).filter(Boolean))];
  if (!followUps.length && rows.length && rows.every(r => Number.isFinite(r.turnover))) {
    const category = Object.keys(rows[0]).find(k => k !== "turnover") || "";
    followUps.push(...[
      ["region", "Breakdown by region"],
      ["zone", "Breakdown by zone"],
      ["customer", "Show top 5 customers"],
      ["product", "Show top 10 products"],
    ].filter(([key]) => !category.toLowerCase().includes(key)).map(([,question]) => question).slice(0,3));
  }

  const generatedQuery =
    message.generatedQuery ||
    message.generated_sql ||
    null;

  const executionTimeMs =
    message.executionTime ??
    message.execution_time_ms ??
    null;

  const hasAnalyticsContent =
    Boolean(executiveSummary) ||
    keyInsights.length > 0 ||
    rows.length > 0 ||
    Boolean(generatedQuery);

  if (message.source === "customer_visit_insights") {
    const lines = String(answer || executiveSummary || "").replace(/\\\\n/g, "\n").split("\n");
    return (
      <Paper elevation={0} sx={{width:{xs:"100%",md:"88%"},maxWidth:1180,p:3,mb:3,border:"1px solid",borderColor:"divider",borderRadius:3}}>
        <Typography variant="subtitle1" fontWeight={700} sx={{mb:2}}>Customer Visit Summary</Typography>
        {lines.map((line,index) => {
          const value = line.trim();
          if (!value) return null;
          if (value.startsWith("## ")) return <Typography key={index} variant="subtitle1" fontWeight={700} color="primary" sx={{mt:2,mb:1}}>{value.slice(3)}</Typography>;
          if (value.startsWith("**") && value.endsWith("**")) return <Typography key={index} variant="subtitle2" fontWeight={700} sx={{mt:2,mb:0.5}}>{value.slice(2,-2)}</Typography>;
          return <Typography key={index} variant="body2" sx={{lineHeight:1.7,overflowWrap:"anywhere",pl:value.startsWith("- ")?1:0}}>{value.startsWith("- ")?"• "+value.slice(2):value}</Typography>;
        })}
        <Typography variant="caption" color="text.secondary" sx={{display:"block",mt:2}}>Saved customer visit insights</Typography>
      </Paper>
    );
  }

  if (isGeneralChat) {
    return (
      <Box
        sx={{
          display: "flex",
          justifyContent: "flex-start",
          mb: 2.5,
        }}
      >
        <Paper
          elevation={0}
          sx={{
            width: {
              xs: "100%",
              md: "72%",
            },
            maxWidth: 960,
            px: 3,
            py: 2.25,
            border: "1px solid",
            borderColor: "divider",
            borderRadius: 3,
            backgroundColor: "background.paper",
          }}
        >
          <Typography
            component="div"
            sx={{
              whiteSpace: "pre-wrap",
              lineHeight: 1.7,
              fontSize: "0.95rem",
            }}
          >
            {answer ||
              "No response was generated."}
          </Typography>

          {executionTimeMs != null && (
            <Typography
              variant="caption"
              sx={{
                display: "block",
                mt: 1.75,
                color: "text.secondary",
              }}
            >
              Response time:{" "}
              {(
                executionTimeMs /
                1000
              ).toFixed(2)}{" "}
              sec
            </Typography>
          )}
        </Paper>
      </Box>
    );
  }

  return (
    <Box
      sx={{
        display: "flex",
        justifyContent: "flex-start",
        mb: 3,
      }}
    >
      <Paper
        elevation={0}
        sx={{
          width: {
            xs: "100%",
            md: "88%",
          },
          maxWidth: 1180,
          px: {
            xs: 2,
            sm: 3,
          },
          py: 2.5,
          border: "1px solid",
          borderColor: "divider",
          borderRadius: 3,
          backgroundColor: "background.paper",
        }}
      >
        {executiveSummary && (
          <Box
            sx={{
              mb: 2.5,
              pb: 2.25,
              borderBottom: "1px solid",
              borderColor: "divider",
            }}
          >
            <Typography
              sx={{
                fontWeight: 700,
                mb: 0.8,
                fontSize: "0.98rem",
              }}
            >
              Executive Summary
            </Typography>

            <Typography
              sx={{
                whiteSpace: "pre-wrap",
                lineHeight: 1.7,
                color: "text.primary",
              }}
            >
              {executiveSummary}
            </Typography>
          </Box>
        )}

        {keyInsights.length > 0 && (
          <Box
            sx={{
              mb: 2.5,
              pb: 2.25,
              borderBottom: "1px solid",
              borderColor: "divider",
            }}
          >
            <Typography
              sx={{
                fontWeight: 700,
                mb: 1,
                fontSize: "0.98rem",
              }}
            >
              Key Insights
            </Typography>

            <Box
              sx={{
                display: "flex",
                flexDirection: "column",
                gap: 0.9,
              }}
            >
              {keyInsights.map(
                (
                  insight,
                  index
                ) => (
                  <Typography
                    key={index}
                    sx={{
                      lineHeight: 1.6,
                      fontSize: "0.93rem",
                      color: "text.primary",
                    }}
                  >
                    •{" "}
                    {typeof insight ===
                    "string"
                      ? insight
                      : insight?.text ||
                        insight?.insight ||
                        JSON.stringify(
                          insight
                        )}
                  </Typography>
                )
              )}
            </Box>
          </Box>
        )}

        {!hasAnalyticsContent &&
          answer && (
            <Typography
              sx={{
                mb: 2,
                whiteSpace:
                  "pre-wrap",
                lineHeight: 1.7,
              }}
            >
              {answer}
            </Typography>
          )}

        <AnalyticsResult
          onSuggestionClick={onSuggestionClick}
          rows={rows}
          visual={visual}
          generatedQuery={
            generatedQuery
          }
          executionTime={
            executionTimeMs
          }
        />

        {followUps.length > 0 && typeof onSuggestionClick === "function" && (
          <Box sx={{ mt: 2, pt: 1.5, borderTop: "1px solid", borderColor: "divider" }}>
            <Typography variant="caption" color="text.secondary" fontWeight={600}>Ask a follow-up</Typography>
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75, mt: 0.75 }}>
              {followUps.map(question => (
                <Button key={question} size="small" variant="outlined"
                  onClick={() => onSuggestionClick(question)}
                  sx={{ textTransform: "none", textAlign: "left", justifyContent: "space-between", borderRadius: 2, gap: 1, whiteSpace: "normal" }}>
                  {question}<span aria-hidden="true">↗</span>
                </Button>
              ))}
            </Box>
          </Box>
        )}
      </Paper>
    </Box>
  );
}

export default AIMessage;