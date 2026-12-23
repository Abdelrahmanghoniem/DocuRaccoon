/** Same shape as the pages it stands in for, so nothing jumps when they arrive. */
export default function Loading() {
  return (
    <div className="stack stack-wide" role="status">
      <span className="visually-hidden">Fetching the file</span>
      <div className="placeholder" style={{ width: "14rem", height: "3rem" }} />
      <div className="placeholder" style={{ height: "5rem", marginTop: "1.5rem" }} />
      <div className="placeholder" style={{ height: "5rem" }} />
      <div className="placeholder" style={{ height: "5rem" }} />
    </div>
  );
}
