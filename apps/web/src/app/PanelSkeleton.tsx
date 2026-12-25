/** Placeholder shaped like the content that is loading. The label is what screen
 *  readers hear. `cards` is stat tiles over cards, `rows` a list, `lines` a few
 *  lines inside an existing card. */
export function PanelSkeleton({ label, shape = 'rows' }: { label: string; shape?: 'cards' | 'rows' | 'lines' }) {
  const bars = (n: number, className: string) =>
    Array.from({ length: n }, (_, i) => <span key={i} className={`skeleton ${className}`} />)
  return (
    <div className={`ab-skel ab-skel-${shape}`} role="status">
      <span className="sr-only">{label}</span>
      {shape === 'cards' && (
        <>
          <div className="ab-skel-grid">{bars(4, 'ab-skel-tile')}</div>
          <div className="ab-skel-grid ab-skel-grid-wide">{bars(2, 'ab-skel-card')}</div>
        </>
      )}
      {shape === 'rows' && <>{bars(1, 'ab-skel-head')}{bars(5, 'ab-skel-row')}</>}
      {shape === 'lines' && bars(3, 'skeleton-text')}
    </div>
  )
}
