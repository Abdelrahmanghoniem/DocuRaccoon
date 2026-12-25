import { Loading, Skeleton as Shape } from "@/vendor/affectui/skeleton";

/** Holds the place of a list that is on its way, in about its size, so nothing jumps when it arrives. */
export function Skeleton({ label, rows = 3 }: { label: string; rows?: number }) {
  return (
    <Loading label={label} className="placeholders">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="placeholder">
          <Shape width={`${[58, 44, 66][i % 3]}%`} height={16} />
          <Shape width={`${[32, 38, 26][i % 3]}%`} height={12} />
        </div>
      ))}
    </Loading>
  );
}
