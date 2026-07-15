export function Star({ size = 18, className = "star" }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" width={size} height={size} className={className}>
      <path d="M12 1v22M1 12h22M4.9 4.9l14.2 14.2M19.1 4.9L4.9 19.1" stroke="currentColor" strokeWidth="0.75" />
      <circle cx="12" cy="12" r="2.2" fill="var(--velvet)" stroke="currentColor" strokeWidth="0.75" />
    </svg>
  );
}

export function StarPivot() {
  return (
    <div className="star-pivot" role="presentation">
      <Star size={22} />
    </div>
  );
}
