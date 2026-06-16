import { Card, CardContent } from '@/components/ui/card';

interface PlaceholderPageProps {
  title: string;
  description: string;
}

export function PlaceholderPage({ title, description }: PlaceholderPageProps) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{title}</h1>
        <p className="text-zinc-500">{description}</p>
      </div>
      <Card>
        <CardContent className="flex h-64 items-center justify-center text-zinc-500">
          Module scaffold ready — connect to API endpoints
        </CardContent>
      </Card>
    </div>
  );
}
