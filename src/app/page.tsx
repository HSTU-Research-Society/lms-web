import { EditorialHero } from "@/components/EditorialHero";

// Heavily Edge-cached public landing page (ISR every 1 hour)
export const revalidate = 3600;

export default function LandingPage() {
  return <EditorialHero />;
}
