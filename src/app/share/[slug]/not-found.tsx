import { Container } from "@/components/ui/container";

export default function Missing() {
  return <Container className="py-16">
    <h1 className="text-2xl font-semibold">Report unavailable</h1>
    <p>This link is invalid, expired or no longer public.</p>
  </Container>;
}
