import { useLocation } from "react-router-dom";
import { useEffect } from "react";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error(
      "404 Error: User attempted to access non-existent route:",
      location.pathname
    );
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen items-center justify-center px-6">
      <div className="text-center">
        <p className="eyebrow">404</p>
        <h1 className="mt-2 font-serif text-5xl">No chart at this address</h1>
        <a href={import.meta.env.BASE_URL} className="mt-6 inline-block border-b border-ink pb-0.5 font-medium">
          Back to Flux
        </a>
      </div>
    </div>
  );
};

export default NotFound;
