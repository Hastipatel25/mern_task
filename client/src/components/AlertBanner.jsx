export function AlertBanner({ message, onRetry, onDismiss }) {
  if (!message) return null;

  return (
    <div className="alert-banner" role="alert">
      <div className="alert-banner__content">
        <span className="alert-banner__icon" aria-hidden="true">
          !
        </span>
        <p className="alert-banner__text">{message}</p>
      </div>
      <div className="alert-banner__actions">
        {onRetry && (
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={onRetry}
          >
            Retry
          </button>
        )}
        {onDismiss && (
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={onDismiss}
            aria-label="Dismiss error"
          >
            Dismiss
          </button>
        )}
      </div>
    </div>
  );
}
