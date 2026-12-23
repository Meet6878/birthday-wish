import "./admin.css";

// The admin side: never indexed. Each page checks the session itself.
export const metadata = {
  title: { default: "Admin · Midnight to Sunrise", template: "%s · Midnight to Sunrise" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }) {
  return children;
}
