export function StatusMessage({ message, onDismiss }) {
  if (!message) return null;

  return (
    <div className="success-banner" role="status">
      <div className="alert-banner__content">
        <span className="success-banner__icon" aria-hidden="true">
          &#10003;
        </span>
        <p className="alert-banner__text">{message}</p>
      </div>
      {onDismiss && (
        <button
          type="button"
          className="btn btn--ghost btn--sm"
          onClick={onDismiss}
        >
          Dismiss
        </button>
      )}
    </div>
  );
}
