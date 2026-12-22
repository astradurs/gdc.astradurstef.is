import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"

export default async function NotSignedIn({
  signInUrl,
}: {
  signInUrl: string
}) {
  return (
    <Card className="mx-auto grid gap-4 max-w-md">
      <CardHeader>
        <h2>Þú ert ekki skráð/ur inn</h2>
      </CardHeader>
      <CardContent>
        <Button asChild className="w-full">
          {/* Plain <a>, not <Link>: sign-in must be a real navigation, not a prefetch. */}
          <a href={signInUrl}>Skrá inn</a>
        </Button>
      </CardContent>
    </Card>
  )
}
