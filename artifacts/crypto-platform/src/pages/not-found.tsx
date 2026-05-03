import { useLocation } from "wouter";

export default function NotFound() {
  const [, setLocation] = useLocation();
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#080d18] text-center px-6">
      <p className="text-[#f59e0b] text-6xl font-extrabold mb-4">404</p>
      <h1 className="text-white text-2xl font-bold mb-2">Page Not Found</h1>
      <p className="text-[#9ca3af] mb-8">The page you're looking for doesn't exist.</p>
      <button onClick={() => setLocation("/")}
        className="gold-gradient text-[#0a0f1e] font-bold px-8 py-3 rounded-2xl hover:opacity-90 transition-opacity">
        Go Home
      </button>
    </div>
  );
}
