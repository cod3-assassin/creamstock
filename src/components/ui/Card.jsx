export default function Card({
  children,
  className = '',
  padding = 'p-4 sm:p-5',
  hover = false,
  ...props
}) {
  return (
    <div
      className={`glass-surface rounded-xl ${hover ? 'glass-hover' : ''} ${padding} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
