import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { NewFirmForm } from "./firm-form";

export default function NewFirmPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-bold sm:text-[28px]">Studio e re kontabël</h1>
      <Card>
        <CardHeader>
          <CardTitle>Krijo studion dhe kontabilistin e parë</CardTitle>
        </CardHeader>
        <CardContent>
          <NewFirmForm />
        </CardContent>
      </Card>
    </div>
  );
}
