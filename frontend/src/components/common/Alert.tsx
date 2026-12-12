interface AlertProps {
  variant: 'error' | 'success' | 'info';
  message: string;
}

export function Alert({ variant, message }: AlertProps) {
  const styles =
    variant === 'error'
      ? 'bg-red-50 border-red-200 text-red-800'
      : variant === 'success'
        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
        : 'bg-sky-50 border-sky-200 text-sky-800';

  return (
    <div
      role="alert"
      className={`rounded-lg border px-4 py-3 text-sm font-medium ${styles}`}
    >
      {message}
    </div>
  );
}
