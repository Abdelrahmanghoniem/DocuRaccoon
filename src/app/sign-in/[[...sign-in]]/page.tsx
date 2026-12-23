import { SignIn } from "@clerk/nextjs";
import { Brand } from "@/components/Brand";

export default function SignInPage() {
  return (
    <main className="centered" id="main">
      <Brand />
      <SignIn />
    </main>
  );
}
