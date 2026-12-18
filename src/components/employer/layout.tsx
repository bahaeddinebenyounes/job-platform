import type { ReactNode } from "react";
import { EmployerShell } from "@/components/employer/EmployerShell";

export default function EmployerLayout({ children }: { children: ReactNode }) {
  return <EmployerShell>{children}</EmployerShell>;
}