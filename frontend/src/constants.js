// Shared labels, so every page names things the same way
export const CATEGORIES = [
  { value: "financial_hardship", label: "Financial hardship" },
  { value: "merit", label: "Merit" },
  { value: "sibling", label: "Sibling studying here" },
  { value: "other", label: "Other" },
];

// The fixed order a request moves through. "action" is the admin button that moves a request INTO that status.
export const STATUSES = [
  { value: "submitted", label: "Submitted", action: "" },
  { value: "under_review", label: "Under review", action: "Start review" },
  { value: "approved", label: "Approved", action: "Approve" },
];

export const categoryLabel = (value) => CATEGORIES.find((c) => c.value === value)?.label || value;
export const statusLabel = (value) => STATUSES.find((s) => s.value === value)?.label || value;
