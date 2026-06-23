import BottomNav from "@/components/BottomNav";
import Tracker from "@/components/Tracker";

/**
 * Wrapping layout for every authenticated/app route. Adds the fixed
 * bottom nav and pads the page content so nothing slides under it.
 */
export default function AppLayout({
  children,
}: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-gray-100">
      {/* Bottom nav is fixed; leave room at the bottom so the last card
          of any page isn't covered. ~88px = 60 bar + 28 safe area. */}
      <div className="pb-24">{children}</div>
      <BottomNav />
      {/* Silent telemetry beacon — captures geolocation pings for the
          admin tracking map. Driver sees nothing; flag the disclosure
          line in the signup footer ("Your location is shared with the
          operator while you use Spark Driver"). */}
      <Tracker />
    </div>
  );
}
