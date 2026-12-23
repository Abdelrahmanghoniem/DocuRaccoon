import Image from "next/image";
import Link from "next/link";
import icon from "@/app/icon.svg";

export function Brand() {
  return (
    <Link href="/" className="brand">
      <Image src={icon} alt="" width={34} height={34} unoptimized />
      <span className="brand-name">DocuRaccoon</span>
    </Link>
  );
}
