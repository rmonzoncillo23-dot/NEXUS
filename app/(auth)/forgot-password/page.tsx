import Link from "next/link";
import { resetPasswordAction } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type ForgotPasswordPageProps = {
  searchParams: Promise<{
    error?: string;
    success?: string;
  }>;
};

export default async function ForgotPasswordPage({
  searchParams,
}: ForgotPasswordPageProps) {
  const params = await searchParams;

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>Recuperar contraseña</CardTitle>
        <CardDescription>Enviaremos un enlace seguro a tu correo.</CardDescription>
      </CardHeader>
      <CardContent>
        <form action={resetPasswordAction} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" required />
          </div>
          {params.error ? (
            <p className="text-sm text-destructive">{params.error}</p>
          ) : null}
          {params.success ? (
            <p className="text-sm text-primary">{params.success}</p>
          ) : null}
          <Button className="w-full" type="submit">
            Enviar enlace
          </Button>
        </form>
        <div className="mt-4 text-center text-sm">
          <Link
            className="font-medium text-primary underline-offset-4 hover:underline"
            href="/login"
          >
            Volver al login
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
