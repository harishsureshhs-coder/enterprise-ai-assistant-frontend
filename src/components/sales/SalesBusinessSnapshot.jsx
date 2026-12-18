import { useEffect, useState } from "react";
import { getPreviousCustomerVisits, getVisitIntelligenceById } from "../../services/visitIntelligenceApi";
import {
  Box,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Tabs,
  Tab,
  Divider,
  Paper,
  Typography,
} from "@mui/material";


// =========================================================
// FORMAT HELPERS
// =========================================================

function formatInrCompact(value) {
  const n = Number(value || 0);

  if (!Number.isFinite(n)) {
    return "₹0";
  }

  if (Math.abs(n) >= 10000000) {
    return `₹${(n / 10000000).toFixed(2)}Cr`;
  }

  if (Math.abs(n) >= 100000) {
    return `₹${(n / 100000).toFixed(2)}L`;
  }

  if (Math.abs(n) >= 1000) {
    return `₹${(n / 1000).toFixed(1)}K`;
  }

  return new Intl.NumberFormat(
    "en-IN",
    {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }
  ).format(n);
}


function formatMillionCurrency(value) {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return "—";
  }

  const n = Number(value);

  if (!Number.isFinite(n)) {
    return "—";
  }

  return `₹${new Intl.NumberFormat(
    "en-IN",
    {
      minimumFractionDigits: 2,
      maximumFractionDigits: 3,
    }
  ).format(n)} Mn`;
}


function formatPercentage(value) {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return "—";
  }

  const n = Number(value);

  if (!Number.isFinite(n)) {
    return "—";
  }

  return `${new Intl.NumberFormat(
    "en-IN",
    {
      minimumFractionDigits: 1,
      maximumFractionDigits: 2,
    }
  ).format(n)}%`;
}


function formatIncentive(value) {
  const n = Number(value || 0);

  if (!Number.isFinite(n)) {
    return "₹0.00";
  }

  return `₹${new Intl.NumberFormat(
    "en-IN",
    {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }
  ).format(n)}`;
}


function formatNumber(value) {
  return new Intl.NumberFormat(
    "en-IN",
    {
      maximumFractionDigits: 0,
    }
  ).format(
    Number(value || 0)
  );
}


function formatPeriod(period) {
  const year =
    Number(
      period?.year || 0
    );

  const month =
    Number(
      period?.month || 0
    );

  if (!year || !month) {
    return "";
  }

  const d =
    new Date(
      year,
      month - 1,
      1
    );

  return `${d.toLocaleString(
    "en-IN",
    {
      month: "short",
    }
  )} ${year} MTD`;
}


// =========================================================
// KPI
// =========================================================

function Kpi({
  label,
  value,
}) {
  return (
    <Box
      sx={{
        minWidth: 0,
      }}
    >
      <Typography
        sx={{
          fontSize: 12,
          color: "text.secondary",
          lineHeight: 1.4,
          mb: 0.15,
        }}
      >
        {label}
      </Typography>

      <Typography
        title={String(value ?? "")}
        sx={{
          fontSize: 22,
          fontWeight: 800,
          lineHeight: 1.35,
          overflowWrap: "anywhere",
        }}
      >
        {value}
      </Typography>
    </Box>
  );
}


// =========================================================
// TOP PRODUCT / MATERIAL ROW
// =========================================================

function CompactRow({
  index,
  title,
  subtitle,
  tgs,
  qty,
}) {
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: "20px minmax(0,1fr) auto",
        gap: 0.8,
        py: 1,
        borderBottom: "1px solid",
        borderColor: "divider",
        "&:last-child": { borderBottom: 0 },
        alignItems: "start",
      }}
    >
      <Typography
        sx={{
          fontSize: 13,
          fontWeight: 700,
          lineHeight: 1.35,
        }}
      >
        {index}.
      </Typography>

      <Box sx={{ minWidth: 0 }}>
        <Typography
          title={title}
          sx={{
            fontSize: 13,
            fontWeight: 700,
            lineHeight: 1.35,
            overflowWrap: "anywhere",
          }}
        >
          {title}
        </Typography>

        {subtitle ? (
          <Typography
            title={subtitle}
            sx={{
              fontSize: 12,
              color: "text.secondary",
              lineHeight: 1.4,
              overflowWrap: "anywhere",
            }}
          >
            {subtitle}
          </Typography>
        ) : null}
      </Box>

      <Box sx={{ textAlign: "right" }}>
        <Typography
          sx={{
            fontSize: 13,
            fontWeight: 700,
            lineHeight: 1.4,
            whiteSpace: "nowrap",
          }}
        >
          {formatInrCompact(tgs)}
        </Typography>

        <Typography
          sx={{
            fontSize: 12,
            color: "text.secondary",
            lineHeight: 1.4,
            whiteSpace: "nowrap",
          }}
        >
          Qty {formatNumber(qty)}
        </Typography>
      </Box>
    </Box>
  );
}


// =========================================================
// BUSINESS SNAPSHOT
// =========================================================


function PreviousVisits({ customerCode, onCount }) {
  const [history, setHistory] = useState(null);
  const open = true;
  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    getPreviousCustomerVisits({ customerCode, includeCount: true, limit: 5, signal: controller.signal })
      .then(result => { if (!controller.signal.aborted) { setHistory(result); onCount?.(result.total); } })
      .catch(() => { if (!controller.signal.aborted) setError("Unable to load previous visits."); });
    return () => controller.abort();
  }, [customerCode]);

  useEffect(() => {
    if (!selected || !open) return;
    const controller = new AbortController();
    setDetail(null);
    setError("");
    setLoading(true);
    getVisitIntelligenceById({ visitId: selected, customerCode, signal: controller.signal })
      .then(result => { if (!controller.signal.aborted) setDetail(result); })
      .catch(() => { if (!controller.signal.aborted) setError("Visit summary unavailable."); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [selected, customerCode, open]);

  if (!history?.total) return <Typography role={error ? 'alert' : 'status'} variant="caption">{error || (history ? 'No previous visits.' : 'Loading visits…')}</Typography>;
  const sections = [
    ["Customer needs", "customer_needs"], ["Opportunities", "opportunities"],
    ["Product interests", "product_interests"], ["Commercial terms", "commercial_terms"],
    ["Commitments", "commitments"], ["Next actions", "next_actions"],
    ["Service issues", "service_issues"], ["Competitors", "competitors"], ["Risks", "risks"]
  ];
  const record = history.visits.find(v => v.visit_id === selected);
  const close = () => { setSelected(null); setDetail(null); setError(""); setLoading(false); };
  const label = v => v.is_owner === true ? "You" : (v.visitor_name || "Visitor name unavailable");
  const sharing = v => v.sharing_mode === "PRIVATE" ? "Private" :
    ["EVERYONE", "SPECIFIC"].includes(v.sharing_mode) ? (v.is_owner === false ? "Shared with you" : "Shared") : "Sharing status unavailable";
  const dateLabel = v => {
    const raw = v.visit_started_at || v.visit_date || v.visit_completed_at;
    if (!raw) return "Completed visit";
    const date = new Date(raw);
    return Number.isNaN(date.getTime()) ? String(raw) : date.toLocaleString("en-IN", {day:"2-digit",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"});
  };
  return (
    <Box sx={{ mt: 1, pt: 1 }}>
      {history.visits.map(v => (
        <Button key={v.visit_id} fullWidth onClick={() => {setDetail(null);setError("");setLoading(true);setSelected(v.visit_id);}}
          sx={{justifyContent:"space-between",textAlign:"left",textTransform:"none",borderBottom:"1px solid",borderColor:"divider",py:1}}>
          <Box>
            <Typography fontSize={12} fontWeight={700}>{dateLabel(v)}</Typography>
            <Typography variant="caption" color="text.secondary">{label(v)} · {sharing(v)}</Typography>
          </Box>
          <span aria-hidden="true">›</span>
        </Button>
      ))}
      <Typography variant="caption" color="text.secondary">Showing {history.visits.length} of {history.total} visits.</Typography>
      <Dialog open={Boolean(selected)} onClose={close} fullWidth maxWidth="md" scroll="paper" aria-labelledby="visit-summary-title">
        <DialogTitle id="visit-summary-title">Visit Summary</DialogTitle>
        <DialogContent dividers>
          {record && <Box sx={{mb:2}}>
            <Typography fontWeight={700}>{record.customer_name || customerCode}</Typography>
            <Typography variant="body2">{dateLabel(record)}</Typography>
            <Typography variant="body2" color="text.secondary">Visited by: {label(record)} · {sharing(record)}</Typography>
          </Box>}
          {loading && <Typography role="status">Loading summary…</Typography>}
          {error && <Typography role="alert">{error}</Typography>}
          {!loading && !error && !detail && <Typography>No summary available.</Typography>}
          {detail && <Box sx={{overflowWrap:"anywhere"}}>
            <Typography fontWeight={700}>Executive summary</Typography>
            <Typography variant="body2" sx={{whiteSpace:"pre-wrap",mb:2}}>{detail.visit_summary || "No summary available."}</Typography>
            {sections.map(([heading,key]) => Array.isArray(detail[key]) && detail[key].length > 0 && (
              <Box key={key} sx={{mb:2}}>
                <Typography fontWeight={700} sx={{mb:0.5}}>{heading}</Typography>
                <Box component="ul" sx={{pl:2.5,my:0}}>
                  {detail[key].map((item,index) => <Typography component="li" key={index} variant="body2">{typeof item === "string" ? item : JSON.stringify(item)}</Typography>)}
                </Box>
              </Box>
            ))}
          </Box>}
        </DialogContent>
        <DialogActions><Button onClick={close}>Close</Button></DialogActions>
      </Dialog>
    </Box>
  );
}


function BusinessSnapshot({
  snapshot,
}) {
  const [tab, setTab] = useState('overview');
  const [visitCount, setVisitCount] = useState(null);
  const customerKey = snapshot?.customer?.customer_code || snapshot?.customer?.bmd_code || snapshot?.customer_context?.customer_code || snapshot?.customer_context?.bmd_code;
  useEffect(() => { setTab('overview'); setVisitCount(null); }, [customerKey]);
  if (!snapshot) {
    return null;
  }

  const customer =
    snapshot.customer ||
    snapshot.customer_context ||
    {};

  const period =
    snapshot.period ||
    {};

  const kpis =
    snapshot.business_snapshot ||
    {};

  const productGroups =
    Array.isArray(
      snapshot.top_product_groups
    )
      ? snapshot.top_product_groups.slice(0, 3)
      : [];

  const materials =
    Array.isArray(
      snapshot.top_materials
    )
      ? snapshot.top_materials.slice(0, 3)
      : [];

  const customerName =
    customer.customer_name ||
    customer.bmd_name ||
    "";

  const customerCode =
    customer.customer_code ||
    customer.bmd_code ||
    "";

  const salesOffice =
    customer.sales_office_name ||
    customer.sales_office_code ||
    "";

  const region =
    customer.region_name ||
    customer.region_code ||
    "";

  const locationLine = [
    salesOffice,
    region,
  ]
    .filter(Boolean)
    .join(" • ");

  return (
    <Paper
      variant="outlined"
      sx={{
        p: 1.75,
        containerType: "inline-size",
        borderRadius: 2.5,
        overflow: "hidden",
        mb: 1.25,
      }}
    >
      {/* HEADER */}
      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
          gap: 0.6,
          minWidth: 0,
        }}
      >
        <Typography
          sx={{
            fontSize: 16,
            color: "primary.main",
            fontWeight: 800,
            lineHeight: 1.35,
            flexShrink: 0,
          }}
        >
          Business Snapshot
        </Typography>

        <Typography
          title={`${customerName} • ${customerCode}`}
          sx={{
            fontSize: 14,
            fontWeight: 700,
            lineHeight: 1.35,
            minWidth: 0,
            overflowWrap: "anywhere",
          }}
        >
          {customerName}
          {customerCode
            ? ` • ${customerCode}`
            : ""}
        </Typography>
      </Box>

      {/* SALES OFFICE + REGION ONLY */}
      {locationLine ? (
        <Typography
          title={locationLine}
          sx={{
            mt: 0.2,
            fontSize: 12,
            color: "text.secondary",
            lineHeight: 1.4,
            overflowWrap: "anywhere",
          }}
        >
          {locationLine}
        </Typography>
      ) : null}

      {/* MONTH MTD ONLY - NO UPDATED DATE */}
      <Typography
        sx={{
          mt: 0.15,
          fontSize: 12,
          color: "text.secondary",
          lineHeight: 1.4,
        }}
      >
        {formatPeriod(period)}
      </Typography>

      <Tabs value={tab} onChange={(_, value) => setTab(value)} variant="fullWidth" sx={{minHeight:36, mt:1, '& .MuiTab-root':{minWidth:0,minHeight:36,fontSize:12,textTransform:'none',px:0.5}}}>
        <Tab value="overview" label="Overview" />
        <Tab value="visits" label={visitCount === null ? "Visits" : `Visits (${visitCount})`} />
        <Tab value="products" label="Products" />
      </Tabs>
      <Box hidden={tab !== 'overview'}>
      {/* KPI GRID */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: "repeat(2,minmax(0,1fr))",
          "@container (min-width: 440px)": { gridTemplateColumns: "repeat(3,minmax(0,1fr))" },
          gap: 1.5,
          p: 1.5,
          my: 1.5,
          border: "1px solid",
          borderColor: "divider",
          borderRadius: 1.5,
        }}
      >
        <Kpi
          label="TGS"
          value={
            formatMillionCurrency(
              kpis.total_tgs_mn
            )
          }
        />

        <Kpi
          label="Monthly Target"
          value={
            formatMillionCurrency(
              kpis.monthly_target_mn
            )
          }
        />

        <Kpi
          label="Achievement"
          value={
            formatPercentage(
              kpis.achievement_percentage
            )
          }
        />

        <Kpi
          label="Incentive"
          value={
            formatIncentive(
              kpis.total_incentive
            )
          }
        />

        <Kpi
          label="Qty"
          value={
            formatNumber(
              kpis.quantity_billed
            )
          }
        />

        <Kpi
          label="Materials"
          value={
            formatNumber(
              kpis.unique_materials_purchased
              ??
              kpis.material_count
            )
          }
        />
      </Box>

      </Box>
      <Box hidden={tab !== 'products'}>
      <Divider />

      {/* TOP LISTS */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: "minmax(0,1fr)",
          "@container (min-width: 720px)": { gridTemplateColumns: "repeat(2,minmax(0,1fr))" },
          gap: 2,
          pt: 1.5,
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography
            sx={{
              fontSize: 14,
              color: "primary.main",
              fontWeight: 800,
              mb: 0.15,
              lineHeight: 1.4,
            }}
          >
            Top Product Groups
          </Typography>

          {productGroups.length
            ? productGroups.map(
                (item, index) => (
                  <CompactRow
                    key={`${item.product_group}-${index}`}
                    index={index + 1}
                    title={
                      item.product_group ||
                      "Unknown"
                    }
                    tgs={item.tgs}
                    qty={
                      item.quantity_billed
                    }
                  />
                )
              )
            : (
              <Typography
                sx={{
                  fontSize: 12,
                  color: "text.secondary",
                }}
              >
                No product-group data.
              </Typography>
            )}
        </Box>

        <Box sx={{ minWidth: 0 }}>
          <Typography
            sx={{
              fontSize: 14,
              color: "primary.main",
              fontWeight: 800,
              mb: 0.15,
              lineHeight: 1.4,
            }}
          >
            Top Materials
          </Typography>

          {materials.length
            ? materials.map(
                (item, index) => (
                  <CompactRow
                    key={`${item.material_number}-${index}`}
                    index={index + 1}
                    title={
                      item.material_number ||
                      "Unknown"
                    }
                    subtitle={
                      item.material_description ||
                      item.product_group ||
                      ""
                    }
                    tgs={item.tgs}
                    qty={
                      item.quantity_billed
                    }
                  />
                )
              )
            : (
              <Typography
                sx={{
                  fontSize: 12,
                  color: "text.secondary",
                }}
              >
                No material data.
              </Typography>
            )}
        </Box>
      </Box>
      </Box>
      <Box hidden={tab !== 'visits'}>
        {customerCode && <PreviousVisits key={customerCode} customerCode={customerCode} onCount={setVisitCount} />}
      </Box>
    </Paper>
  );
}


export default BusinessSnapshot;
