// Every wish page: generic title, never indexed, nothing from the wish itself.
export const metadata = {
  title: "Something is waiting for you",
  description: "Open it when you are ready.",
  robots: { index: false, follow: false },
};

export default function WishLayout({ children }) {
  return children;
}
