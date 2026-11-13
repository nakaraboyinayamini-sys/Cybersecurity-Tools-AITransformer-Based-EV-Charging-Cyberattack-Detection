/**
 * NEXUS GUARD v2.0 — Premium Skeletons
 * Shimmering placeholders for light-themed UI.
 */


interface SkeletonProps {
  variant?: "text" | "title" | "card" | "chart" | "row";
  className?: string;
}

const variantClass: Record<string, string> = {
  text: "skeleton-text",
  title: "skeleton-title",
  card: "skeleton-card",
  chart: "skeleton-chart",
  row: "skeleton-row",
};

export function Skeleton({ variant = "text", className }: SkeletonProps) {
  return (
    <div className={`skeleton ${variantClass[variant]} ${className || ""}`}></div>
  );
}

interface SkeletonGridProps {
  count?: number;
  variant?: SkeletonProps["variant"];
}

export function SkeletonGrid({ count = 5, variant = "card" }: SkeletonGridProps) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-4 stagger">
      {Array.from({ length: count }).map((_, i) => (
        <Skeleton key={i} variant={variant} />
      ))}
    </div>
  );
}
