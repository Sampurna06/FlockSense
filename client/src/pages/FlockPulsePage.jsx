import { useState } from "react";
import toast from "react-hot-toast";
import {
  Activity,
  AlertOctagon,
  CheckCircle2,
  Eye,
  RefreshCw,
  ShieldAlert,
  SlidersHorizontal,
} from "lucide-react";

import { alertApi } from "../api/alertApi";
import { shedApi } from "../api/shedApi";
import { batchApi } from "../api/batchApi";
import { useApiQuery } from "../hooks/useApiQuery";
import KpiCard from "../components/ui/KpiCard";
import EmptyState from "../components/ui/EmptyState";
import ErrorState from "../components/ui/ErrorState";
import { SkeletonKpiGrid, SkeletonTable } from "../components/ui/Skeleton";
import PulseAlertCard from "../components/flockPulse/PulseAlertCard";
import PulseThresholdPanel from "../components/flockPulse/PulseThresholdPanel";
import { formatNumber } from "../utils/formatters";

export default function FlockPulsePage() {
  const [activeTab, setActiveTab] = useState("feed");
  const [statusFilter, setStatusFilter] = useState("active");
  const [severityFilter, setSeverityFilter] = useState("all");
  const [shedFilter, setShedFilter] = useState("all");
  const [batchFilter, setBatchFilter] = useState("all");

  const [updatingId, setUpdatingId] = useState(null);
  const [evaluating, setEvaluating] = useState(false);

  const shedsQuery = useApiQuery(() => shedApi.getAll(), []);
  const batchesQuery = useApiQuery(() => batchApi.getAll(), []);
  const configQuery = useApiQuery(() => alertApi.getConfig(), []);
  const alertsQuery = useApiQuery(
    () =>
      alertApi.getAll({
        ...(statusFilter !== "all" ? { status: statusFilter } : {}),
        ...(severityFilter !== "all" ? { severity: severityFilter } : {}),
        ...(batchFilter !== "all" ? { batchId: batchFilter } : {}),
        ...(batchFilter === "all" && shedFilter !== "all"
          ? { shedId: shedFilter }
          : {}),
      }),
    [statusFilter, severityFilter, shedFilter, batchFilter]
  );

  const sheds = shedsQuery.data || [];
  const batches = batchesQuery.data || [];
  const alerts = alertsQuery.data?.alerts || [];
  const counts = alertsQuery.data?.counts || {
    active: 0,
    acknowledged: 0,
    resolved: 0,
    criticalActive: 0,
  };

  async function handleRefreshAll() {
    await Promise.all([alertsQuery.refetch(), configQuery.refetch()]);
    window.dispatchEvent(new Event("flocksense:alerts-updated"));
  }

  async function handleUpdateStatus(alertId, nextStatus) {
    setUpdatingId(alertId);
    try {
      await alertApi.updateStatus(alertId, nextStatus);
      toast.success(`Alert marked as ${nextStatus}`);
      await handleRefreshAll();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleRunEvaluation() {
    setEvaluating(true);
    try {
      const res = await alertApi.evaluateNow();
      toast.success(
        `Evaluated ${res.data?.evaluatedRecords ?? 0} daily record(s) across ${
          res.data?.evaluatedBatches ?? 0
        } active batch(es)`
      );
      await handleRefreshAll();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setEvaluating(false);
    }
  }

  const error = alertsQuery.error || configQuery.error;

  return (
    <div className="space-y-6">
      {/* Top Signature Header */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#BBF7D0] bg-[#ECFDF5] p-5 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#14532D]">
            <Activity className="h-4 w-4" />
            <span>Flock Pulse — Explainable Operational Intelligence</span>
          </div>
          <p className="text-xs leading-relaxed text-[#166534]">
            Automatically evaluates your recorded mortality, feed, water, and
            weight logs against configurable operational thresholds. Flock Pulse
            surfaces farm check prompts — it never diagnoses poultry diseases.
          </p>
        </div>

        <button
          type="button"
          disabled={evaluating}
          onClick={handleRunEvaluation}
          className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-[#14532D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F3F22] disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${evaluating ? "animate-spin" : ""}`} />
          {evaluating ? "Evaluating..." : "Re-evaluate Active Batches"}
        </button>
      </div>

      {error && <ErrorState message={error.message} onRetry={handleRefreshAll} />}

      {/* KPI Strip */}
      {alertsQuery.loading ? (
        <SkeletonKpiGrid count={4} />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            label="Active Alerts"
            value={formatNumber(counts.active)}
            subtext="Needs farm attention"
            icon={ShieldAlert}
            tone={counts.active > 0 ? "warning" : "brand"}
          />
          <KpiCard
            label="Critical Priority"
            value={formatNumber(counts.criticalActive)}
            subtext="Immediate shed check suggested"
            icon={AlertOctagon}
            tone={counts.criticalActive > 0 ? "critical" : "neutral"}
          />
          <KpiCard
            label="Acknowledged"
            value={formatNumber(counts.acknowledged)}
            subtext="Under observation"
            icon={Eye}
          />
          <KpiCard
            label="Resolved"
            value={formatNumber(counts.resolved)}
            subtext="Cleared or handled"
            icon={CheckCircle2}
            tone="brand"
          />
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E7E2] pb-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("feed")}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === "feed"
                ? "bg-[#14532D] text-white"
                : "border border-[#E4E7E2] bg-white text-[#48564C] hover:bg-[#F6F7F4]"
            }`}
          >
            <Activity className="h-4 w-4" />
            Operational Alert Feed
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("config")}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === "config"
                ? "bg-[#14532D] text-white"
                : "border border-[#E4E7E2] bg-white text-[#48564C] hover:bg-[#F6F7F4]"
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            Configure Rule Thresholds
          </button>
        </div>

        {activeTab === "feed" && (
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-[#E4E7E2] bg-white px-3 py-1.5 text-xs font-medium text-[#48564C] focus:border-[#14532D] focus:outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="acknowledged">Acknowledged</option>
              <option value="resolved">Resolved</option>
            </select>

            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="rounded-lg border border-[#E4E7E2] bg-white px-3 py-1.5 text-xs font-medium text-[#48564C] focus:border-[#14532D] focus:outline-none"
            >
              <option value="all">All Severities</option>
              <option value="critical">Critical</option>
              <option value="warning">Warning</option>
            </select>

            <select
              value={shedFilter}
              onChange={(e) => {
                setShedFilter(e.target.value);
                setBatchFilter("all");
              }}
              className="rounded-lg border border-[#E4E7E2] bg-white px-3 py-1.5 text-xs font-medium text-[#48564C] focus:border-[#14532D] focus:outline-none"
            >
              <option value="all">All Sheds</option>
              {sheds.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.shedCode}
                </option>
              ))}
            </select>

            <select
              value={batchFilter}
              onChange={(e) => setBatchFilter(e.target.value)}
              className="rounded-lg border border-[#E4E7E2] bg-white px-3 py-1.5 text-xs font-medium text-[#48564C] focus:border-[#14532D] focus:outline-none"
            >
              <option value="all">All Batches</option>
              {batches.map((b) => (
                <option key={b._id} value={b._id}>
                  {b.batchCode}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Tab Content */}
      {activeTab === "feed" ? (
        alertsQuery.loading ? (
          <SkeletonTable rows={4} />
        ) : alerts.length === 0 ? (
          <EmptyState
            icon={CheckCircle2}
            title="No alerts match the current filter"
            description={
              statusFilter === "active"
                ? "All active flocks are currently operating within your configured Flock Pulse thresholds."
                : "Try switching status or shed filters, or log new daily records to evaluate."
            }
          />
        ) : (
          <div className="space-y-4">
            {alerts.map((alert) => (
              <PulseAlertCard
                key={alert._id}
                alert={alert}
                onUpdateStatus={handleUpdateStatus}
                updatingId={updatingId}
              />
            ))}
          </div>
        )
      ) : (
        <PulseThresholdPanel
          config={configQuery.data?.config}
          onSaved={handleRefreshAll}
        />
      )}
    </div>
  );
}
