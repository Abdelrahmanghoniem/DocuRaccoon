import { SignUp } from "@clerk/nextjs";
import { Brand } from "@/components/Brand";

export default function SignUpPage() {
  return (
    <main className="centered" id="main">
      <Brand />
      <SignUp />
    </main>
  );
}
