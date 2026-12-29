interface Props {
  error: string | null;
  onRetry: () => void;
}

/** What a page shows until its data arrives, or when it cannot be loaded. */
export function Loading({ error, onRetry }: Props) {
  if (error === null) {
    return (
      <div className="skeleton" role="status">
        <span className="visually-hidden">Loading</span>
      </div>
    );
  }
  return (
    <div className="notice notice-error" role="alert">
      <p>{error}</p>
      <button type="button" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}
