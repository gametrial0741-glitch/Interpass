export function ToolIcon({ d, name }: { d: string; name?: string }) {
  return <svg className="ticon" style={name ? { viewTransitionName: name } : undefined} viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
}
