import { Brand } from "./Brand";

export function Topbar({ children }: { children?: React.ReactNode }) {
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <Brand />
        {children}
      </div>
    </header>
  );
}
