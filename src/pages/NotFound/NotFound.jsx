import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <h1 className="font-display text-6xl font-bold text-berry-500">404</h1>
      <p className="mt-3 text-cocoa-600">This page melted away.</p>
      <Link
        to="/"
        className="mt-6 px-4 py-2 rounded-md bg-berry-500 text-white text-sm font-medium hover:bg-berry-600"
      >
        Back to Dashboard
      </Link>
    </div>
  );
}