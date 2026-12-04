import { RouteSkeleton } from "@/components/RouteSkeleton";

// The site's ordinary skeleton, on purpose. Next ships this fallback with the
// response before the members-only check in the layout finishes, so anything
// premium-specific here (a class name, a label) would reach non-members and
// reveal that the page exists. This one looks like every other route.
export default function Loading() {
  return <RouteSkeleton />;
}
