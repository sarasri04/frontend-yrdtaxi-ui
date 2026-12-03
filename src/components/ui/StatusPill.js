import React from "react";
import { statusInfo } from "../../utils/booking";

// Coloured label for a booking status, or any { label, tone } passed in.
function StatusPill({ status, label, tone }) {
  const info = status ? statusInfo(status) : { label, tone };
  return <span className={`pill pill-${info.tone || "grey"}`}>{info.label}</span>;
}

export default StatusPill;
