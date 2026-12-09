interface ProgressBarProps {
  value: number;
  tone?: "primary" | "warning" | "navy";
  label?: string;
}

const tones = {
  primary: "bg-[#5B9BD5]",
  warning: "bg-[#F5B700]",
  navy: "bg-[#a9e6f5]",
};

export function ProgressBar({
  value,
  tone = "primary",
  label,
}: ProgressBarProps) {
  return (
    <div
      className="mt-1.5 h-2 overflow-hidden rounded-full bg-[rgba(190,214,245,0.22)]"
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label ?? `Progress: ${value} percent`}
    >
      <div
        className={`h-full rounded-full transition-all ${tones[tone]}`}
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  );
}
