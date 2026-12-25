/** The top of every page: what it is, and what can be done here. */
export function PageHead({ children }: { children: React.ReactNode }) {
  return (
    <header className="pagehead">
      <div className="pagehead-inner">{children}</div>
    </header>
  );
}
