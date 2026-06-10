import Link from "next/link";
import { signInAction } from "@/app/actions/auth";
import { LoginSubmitButton } from "@/components/auth/login-submit-button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type LoginPageProps = {
  searchParams: Promise<{
    error?: string;
    success?: string;
    next?: string;
  }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;

  return (
    <Card className="w-full max-w-md">
      <CardHeader className="space-y-2 pb-7">
        <CardTitle className="text-2xl">Ingresar</CardTitle>
        <CardDescription className="text-base">
          Accede con tu cuenta corporativa.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form action={signInAction} className="space-y-5">
          <input type="hidden" name="next" value={params.next ?? "/dashboard"} />
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Contrasena</Label>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
          </div>
          {params.error ? (
            <div
              className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
              role="alert"
            >
              {params.error}
            </div>
          ) : null}
          {params.success ? (
            <div
              className="rounded-md border border-primary/30 bg-primary/10 px-3 py-2 text-sm text-primary"
              role="status"
            >
              {params.success}
            </div>
          ) : null}
          <LoginSubmitButton />
        </form>
        <div className="mt-6 text-center text-sm">
          <Link
            className="font-medium text-primary underline-offset-4 hover:underline"
            href="/forgot-password"
          >
            Recuperar contrasena
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
